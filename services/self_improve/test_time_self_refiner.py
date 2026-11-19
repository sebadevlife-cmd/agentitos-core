import time
import json
import os
import urllib.request
import urllib.error
from typing import Dict, Any, Optional

from omnigraph.omnigraph_engine import OmnigraphEngine
from self_improve.verifier_rubrics import get_rubric_for_agent, VerifierResult

LLM_PROXY_URL = os.getenv("LLM_PROXY_URL", "http://127.0.0.1:4000/v1/chat/completions")

class TestTimeSelfRefiner:
    """
    Universal Test-Time Self-Refiner Middleware (Stanford CS329A pattern).
    Intercepts outputs for all Agentitos archetypes, applies deterministic & factual
    rubrics, runs at most 2 critique-and-refine loops using low-cost / fast LLM tiers,
    and logs trajectories to Omnigraph.
    """

    def __init__(self, omnigraph: Optional[OmnigraphEngine] = None):
        self.omnigraph = omnigraph or OmnigraphEngine()

    def refine(
        self,
        agent_archetype: str,
        tenant_id: str,
        user_id: str,
        input_summary: str,
        initial_draft: str,
        context: Optional[Dict[str, Any]] = None,
        tool_calls: Optional[list] = None
    ) -> Dict[str, Any]:
        start_time = time.time()
        ctx = context or {}
        rubric = get_rubric_for_agent(agent_archetype)
        general_rubric = get_rubric_for_agent("default")

        # 1. First verification pass on initial draft (Archetype rubric + General Argus anti-hallucination)
        res_arch: VerifierResult = rubric.evaluate(initial_draft, ctx)
        res_gen: VerifierResult = general_rubric.evaluate(initial_draft, ctx)
        
        passed_initial = res_arch.passed and res_gen.passed
        critique_notes = " | ".join(filter(None, [res_arch.critique_notes, res_gen.critique_notes]))
        res = VerifierResult(
            passed=passed_initial,
            critique_notes=critique_notes,
            score=min(res_arch.score, res_gen.score),
            checks={**res_arch.checks, **res_gen.checks}
        )

        passes = 1
        current_draft = initial_draft

        # 2. If rubric failed, execute fast self-correction loop (max 2 passes)
        while not res.passed and passes <= 2:
            print(f"[TestTimeSelfRefiner] Archetype '{agent_archetype}' failed rubric on pass {passes}: {res.critique_notes}")
            refined = self._call_fast_refiner(
                agent_archetype=agent_archetype,
                current_draft=current_draft,
                critique=res.critique_notes,
                input_summary=input_summary
            )
            passes += 1
            if refined and refined != current_draft:
                current_draft = refined
                res_arch = rubric.evaluate(current_draft, ctx)
                res_gen = general_rubric.evaluate(current_draft, ctx)
                passed_now = res_arch.passed and res_gen.passed
                critique_notes = " | ".join(filter(None, [res_arch.critique_notes, res_gen.critique_notes]))
                res = VerifierResult(
                    passed=passed_now,
                    critique_notes=critique_notes if not passed_now else "Corregido satisfactoriamente tras verificación",
                    score=min(res_arch.score, res_gen.score),
                    checks={**res_arch.checks, **res_gen.checks}
                )
            else:
                break

        latency_ms = int((time.time() - start_time) * 1000)

        # 3. Retrieve or create Active Skill Version in Omnigraph
        active_skill = self.omnigraph.get_active_skill_version(agent_archetype, tenant_id)
        if not active_skill:
            skill_id = self.omnigraph.save_node("AgentSkillVersion", {
                "agent_archetype": agent_archetype,
                "tenant_id": tenant_id,
                "version_tag": "v1.0.0-initial",
                "skill_markdown": f"# Standard Operational Directives for {agent_archetype}",
                "verifier_rubric_json": res.checks,
                "approval_rate": 1.0,
                "status": "ACTIVE"
            })
        else:
            skill_id = active_skill["id"]

        # 4. Asynchronously record ExecutionTrajectory in Omnigraph
        trajectory_data = {
            "agent_archetype": agent_archetype,
            "skill_version_id": skill_id,
            "tenant_id": tenant_id,
            "user_id": user_id,
            "input_summary": input_summary[:250],
            "tool_calls_json": tool_calls or [],
            "initial_draft": initial_draft,
            "critique_notes": critique_notes,
            "refined_output": current_draft,
            "verifier_passes": passes,
            "latency_ms": latency_ms,
            "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        }
        trajectory_id = self.omnigraph.save_node("ExecutionTrajectory", trajectory_data)
        self.omnigraph.create_edge("EXECUTED_WITH_SKILL", trajectory_id, skill_id)

        return {
            "trajectory_id": trajectory_id,
            "skill_version_id": skill_id,
            "refined_output": current_draft,
            "initial_draft": initial_draft,
            "verifier_passes": passes,
            "critique_notes": critique_notes,
            "score": res.score,
            "latency_ms": latency_ms
        }

    def _call_fast_refiner(self, agent_archetype: str, current_draft: str, critique: str, input_summary: str) -> Optional[str]:
        """
        Uses Fast Fallback Router (Z.AI GLM Coding Lite / FreeLLMAPI / Ollama)
        to surgically repair the draft with zero delay and deterministic focus.
        """
        prompt = (
            f"Eres el Auditor y Optimizador Determinista del arquetipo '{agent_archetype}'.\n\n"
            f"OBJETIVO: Corregir de forma quirúrgica el siguiente borrador para subsanar estrictamente los fallos detectados por la rúbrica de verificación.\n\n"
            f"PETICIÓN DEL USUARIO:\n{input_summary}\n\n"
            f"ERRORES ESPECÍFICOS A CORREGIR:\n{critique}\n\n"
            f"BORRADOR ACTUAL CON FALLOS:\n{current_draft}\n\n"
            f"INSTRUCCIONES DE SALIDA:\n"
            f"- Devuelve ÚNICAMENTE el texto final corregido, sin explicaciones ni saludos previos.\n"
            f"- Respeta los límites exactos de caracteres y la evidencia verificada."
        )

        payload = {
            "model": "glm-coding-lite",
            "messages": [
                {"role": "system", "content": "Corrige quirúrgicamente el borrador según las directivas."},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.2,
            "max_tokens": 1200
        }

        try:
            req = urllib.request.Request(
                LLM_PROXY_URL,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"}
            )
            with urllib.request.urlopen(req, timeout=12) as response:
                res_data = json.loads(response.read().decode("utf-8"))
                choice = res_data.get("choices", [{}])[0].get("message", {}).get("content", "")
                if choice.strip():
                    return choice.strip()
        except Exception as e:
            # Fallback simple en caso de desconexión: corrección heurística por regex
            print(f"[TestTimeSelfRefiner] Fast refiner network call error ({e}), applying heuristic fallback.")
            return self._heuristic_fallback_repair(agent_archetype, current_draft, critique)
        return None

    def _heuristic_fallback_repair(self, archetype: str, draft: str, critique: str) -> str:
        corrected = draft
        if "30 caracteres" in critique:
            # Recortar titulares que excedan 30
            def trim_title(match):
                prefix = match.group(1)
                text = match.group(2).strip()
                if len(text) > 30:
                    text = text[:30].rstrip()
                return f"{prefix}{text}"
            corrected = re.sub(r'((?:Título|Titular|Headline)\s*\d*:\s*["\']?)([^"\n\r]+)', trim_title, corrected, flags=re.IGNORECASE)
        
        if "260 palabras" in critique or "extenso" in critique:
            paragraphs = [p for p in corrected.split("\n\n") if p.strip()]
            if len(paragraphs) > 3:
                corrected = "\n\n".join(paragraphs[:3])
        return corrected
