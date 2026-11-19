import json
import os
import argparse
from typing import Dict, List, Any
from omnigraph.omnigraph_engine import OmnigraphEngine

DEFAULT_OUTPUT_DIR = os.getenv("DISTILLATION_DATASET_DIR", "/var/lib/agentitos/datasets")

class DistillationDatasetExporter:
    """
    Lance / Omnigraph Distillation Dataset Exporter.
    Reads ExecutionTrajectory and HumanFeedbackSignal from Omnigraph to export:
    1. SFT Trajectories: Pairs of (input_subgraph + context -> human_approved_output)
    2. DPO Preferences: Triples of (prompt, chosen=human_edited_output, rejected=agent_initial_draft)
    """

    def __init__(self, omnigraph: OmnigraphEngine = None, output_dir: str = DEFAULT_OUTPUT_DIR):
        self.omnigraph = omnigraph or OmnigraphEngine()
        self.output_dir = output_dir
        os.makedirs(self.output_dir, exist_ok=True)

    def export_all(self, target_archetypes: List[str] = None) -> Dict[str, Any]:
        trajectories = self.omnigraph.query_trajectories(limit=1000)
        feedback_signals = self.omnigraph.query_feedback_signals()
        
        # Map feedback by trajectory_id
        feedback_by_traj: Dict[str, List[Dict[str, Any]]] = {}
        for fb in feedback_signals:
            tid = fb.get("trajectory_id")
            if tid:
                feedback_by_traj.setdefault(tid, []).append(fb)

        # Group trajectories by agent archetype
        by_agent: Dict[str, List[Dict[str, Any]]] = {}
        for traj in trajectories:
            archetype = traj.get("agent_archetype", "Unknown")
            if target_archetypes and archetype not in target_archetypes:
                continue
            by_agent.setdefault(archetype, []).append(traj)

        stats = {}

        for agent, agent_trajs in by_agent.items():
            sft_records = []
            dpo_records = []

            for traj in agent_trajs:
                tid = traj.get("id")
                signals = feedback_by_traj.get(tid, [])
                
                # Check for human edits / approvals
                has_approved = any(s.get("outcome") == "APPROVED_AS_IS" for s in signals)
                edited_signals = [s for s in signals if s.get("outcome") == "EDITED_AND_APPROVED"]
                rejected_signals = [s for s in signals if s.get("outcome") == "REJECTED"]

                prompt = traj.get("input_summary", "")
                context = {
                    "tool_calls": traj.get("tool_calls_json", []),
                    "verifier_passes": traj.get("verifier_passes", 1),
                    "tenant_id": traj.get("tenant_id", "agentitos")
                }
                initial_draft = traj.get("initial_draft", "")
                refined_output = traj.get("refined_output", "")

                # 1. SFT dataset entry
                if edited_signals:
                    final_approved = edited_signals[0].get("human_edited_output") or refined_output
                    sft_records.append({
                        "prompt": prompt,
                        "context": context,
                        "completion": final_approved,
                        "agent_archetype": agent,
                        "provenance": "human_edited_and_approved",
                        "trajectory_id": tid
                    })
                elif has_approved:
                    sft_records.append({
                        "prompt": prompt,
                        "context": context,
                        "completion": refined_output,
                        "agent_archetype": agent,
                        "provenance": "approved_as_is",
                        "trajectory_id": tid
                    })

                # 2. DPO preference entry
                if edited_signals:
                    chosen = edited_signals[0].get("human_edited_output")
                    rejected = initial_draft
                    if chosen and rejected and chosen != rejected:
                        dpo_records.append({
                            "prompt": prompt,
                            "context": context,
                            "chosen": chosen,
                            "rejected": rejected,
                            "agent_archetype": agent,
                            "feedback_type": "EDITED_AND_APPROVED",
                            "trajectory_id": tid
                        })
                elif rejected_signals:
                    reason = rejected_signals[0].get("rejection_reason", "Rejected by human reviewer")
                    # If we have a refined output that fixed it, chosen is refined, rejected is initial
                    if traj.get("critique_notes") and refined_output != initial_draft:
                        dpo_records.append({
                            "prompt": prompt,
                            "context": context,
                            "chosen": refined_output,
                            "rejected": initial_draft,
                            "agent_archetype": agent,
                            "rejection_reason": reason,
                            "feedback_type": "REJECTED_INITIAL_CORRECTED",
                            "trajectory_id": tid
                        })

            # Write SFT jsonl
            clean_name = agent.replace("-", "_").lower()
            sft_filename = os.path.join(self.output_dir, f"sft_trajectories_{clean_name}.jsonl")
            with open(sft_filename, "w", encoding="utf-8") as f:
                for rec in sft_records:
                    f.write(json.dumps(rec, ensure_ascii=False) + "\n")

            # Write DPO jsonl
            dpo_filename = os.path.join(self.output_dir, f"dpo_preferences_{clean_name}.jsonl")
            with open(dpo_filename, "w", encoding="utf-8") as f:
                for rec in dpo_records:
                    f.write(json.dumps(rec, ensure_ascii=False) + "\n")

            stats[agent] = {
                "sft_count": len(sft_records),
                "dpo_count": len(dpo_records),
                "sft_file": sft_filename,
                "dpo_file": dpo_filename
            }
            print(f"[DatasetExporter] Exported {agent}: {len(sft_records)} SFT items -> {sft_filename}, {len(dpo_records)} DPO items -> {dpo_filename}")

        return stats

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Export Lance/Omnigraph Distillation Datasets (SFT & DPO)")
    parser.add_argument("--output-dir", default=DEFAULT_OUTPUT_DIR, help="Destination directory for jsonl files")
    parser.add_argument("--agent", default=None, help="Specific archetype to export (optional)")
    args = parser.parse_args()

    archetypes = [args.agent] if args.agent else None
    exporter = DistillationDatasetExporter(output_dir=args.output_dir)
    res = exporter.export_all(target_archetypes=archetypes)
    print("\n=== Export Summary ===")
    print(json.dumps(res, indent=2))
