import json
import os
import time
from typing import Dict, Any, Optional
from omnigraph.omnigraph_engine import OmnigraphEngine

ARGUS_MEMORY_DIR = os.getenv("ARGUS_MEMORY_DIR", "/data/agent_workspaces")

class FeedbackTelemetryService:
    """
    Captures human feedback signals from AG-UI widgets and records preference pairs.
    Synchronously updates Argus procedural_memory upon rejection to prevent recurrence.
    """

    def __init__(self, omnigraph: Optional[OmnigraphEngine] = None):
        self.omnigraph = omnigraph or OmnigraphEngine()

    def process_feedback(
        self,
        trajectory_id: str,
        ag_ui_widget_type: str,
        outcome: str,
        human_edited_output: Optional[str] = None,
        rejection_reason: Optional[str] = None,
        agent_archetype: Optional[str] = None,
        tenant_id: str = "agentitos"
    ) -> Dict[str, Any]:
        valid_outcomes = ["APPROVED_AS_IS", "EDITED_AND_APPROVED", "REJECTED"]
        if outcome not in valid_outcomes:
            raise ValueError(f"Invalid outcome '{outcome}'. Expected one of {valid_outcomes}")

        # 1. Save HumanFeedbackSignal in Omnigraph
        feedback_data = {
            "trajectory_id": trajectory_id,
            "ag_ui_widget_type": ag_ui_widget_type,
            "outcome": outcome,
            "human_edited_output": human_edited_output,
            "rejection_reason": rejection_reason,
            "captured_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        }
        signal_id = self.omnigraph.save_node("HumanFeedbackSignal", feedback_data)
        self.omnigraph.create_edge("RECEIVED_FEEDBACK", trajectory_id, signal_id)

        # 2. If rejected or edited, retrieve trajectory details
        trajectory = self.omnigraph.get_node("ExecutionTrajectory", trajectory_id)
        archetype = agent_archetype or (trajectory.get("agent_archetype") if trajectory else "general")
        tenant = tenant_id or (trajectory.get("tenant_id") if trajectory else "agentitos")

        # 3. If REJECTED -> update Argus procedural_memory immediately
        argus_updated = False
        if outcome == "REJECTED" and rejection_reason:
            argus_updated = self._update_argus_procedural_memory(
                archetype=archetype,
                tenant=tenant,
                reason=rejection_reason,
                rejected_sample=trajectory.get("refined_output", "") if trajectory else ""
            )

        print(f"[FeedbackTelemetry] Processed {outcome} for trajectory '{trajectory_id}' (Agent: {archetype}, Signal: {signal_id})")

        return {
            "ok": True,
            "signal_id": signal_id,
            "trajectory_id": trajectory_id,
            "outcome": outcome,
            "argus_procedural_updated": argus_updated
        }

    def _update_argus_procedural_memory(self, archetype: str, tenant: str, reason: str, rejected_sample: str) -> bool:
        """
        Appends procedural exclusion / rule to the active workspace of the agent in Argus.
        """
        target_dir = os.path.join(ARGUS_MEMORY_DIR, f"bot_demo_{archetype.lower()}")
        if not os.path.exists(target_dir):
            target_dir = os.path.join(ARGUS_MEMORY_DIR, "bot_demo_chief")

        rule_path = os.path.join(target_dir, "CRITERIO.md")
        timestamp = time.strftime("%Y-%m-%d %H:%M:%S", time.gmtime())
        new_rule_entry = (
            f"\n\n### ⚠️ Regla Aprendida por Feedback Humano ({timestamp})\n"
            f"- **Motivo de Rechazo:** {reason}\n"
            f"- **Directiva Inviolable:** Evitar el patrón rechazado. En futuras ejecuciones, aplicar corrección inmediata antes de emitir borrador."
        )

        try:
            os.makedirs(target_dir, exist_ok=True)
            with open(rule_path, "a", encoding="utf-8") as f:
                f.write(new_rule_entry)
            print(f"[Argus Memory] Procedural rule successfully appended to {rule_path}")
            return True
        except Exception as e:
            print(f"[Argus Memory] Warning: could not write procedural rule: {e}")
            return False
