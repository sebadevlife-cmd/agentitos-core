#!/usr/bin/env python3
"""
AGENTITOS NIGHTLY AUTONOMOUS SENTINEL & SELF-IMPROVER (v1.0)
Ejecutado cada noche para todos los tenants:
1. Evalúa señales de feedback humano acumuladas por tenant en Omnigraph.
2. Si un agente acumuló correcciones/rechazos, sintetiza la regla refinada.
3. Actualiza el CRITERIO.md del agente en su workspace aislado manteniendo 100% privacidad de tenant.
4. Genera tarjetas AG-UI de confirmación interactiva para las propuestas de alto impacto.
5. Ejecuta auditoría ligera de salud técnica y negocio bajo regla de SILENCIO NOMINAL.
"""

import os
import sys
import json
import time
import subprocess

sys.path.insert(0, '/data')
sys.path.insert(0, '/data/self_improve')

try:
    from self_improve.meta_skill_evolver import MetaSkillEvolver
    from omnigraph.omnigraph_engine import OmnigraphEngine
except Exception as e:
    print(f"[NIGHTLY] Error importing modules: {e}")
    sys.exit(1)

TENANTS = [
    {"id": "ised", "name": "ISED Formación", "container": "ised-postgres-1", "user": "rakazo_ised", "db": "rakazo"},
    {"id": "agentitos", "name": "Agentitos Core", "container": "agentitos-postgres-1", "user": "rakazo_app", "db": "rakazo"}
]

ARCHETYPES = [
    "bot_demo_support",
    "bot_demo_ads",
    "bot_demo_chief",
    "bot_demo_sdr",
    "bot_demo_copy",
    "bot_demo_dev",
    "bot_video_producer"
]

def run_nightly_cycle():
    print(f"[NIGHTLY AUTO-LEARNER & SENTINEL] 🌙 Starting run at {time.strftime('%Y-%m-%d %H:%M:%S UTC', time.gmtime())}")
    
    evolver = MetaSkillEvolver()
    summary = {"evolutions": 0, "proposals": [], "tenants": {}}

    for t in TENANTS:
        tenant_id = t["id"]
        t_summary = {"checked_archetypes": 0, "proposals_generated": 0}
        print(f"\n🏢 Auditing Tenant: {t['name']} ({tenant_id})")

        for arch in ARCHETYPES:
            t_summary["checked_archetypes"] += 1
            try:
                # Evolve skills based on human feedback signals for this specific tenant
                res = evolver.evolve_agent_skills(arch, tenant_id=tenant_id, min_signals=2)
                if res and res.get("status") == "PENDING_APPROVAL":
                    t_summary["proposals_generated"] += 1
                    summary["evolutions"] += 1
                    summary["proposals"].append({
                        "tenant": tenant_id,
                        "archetype": arch,
                        "proposal_id": res.get("proposal_id"),
                        "score": res.get("shadow_replay_score")
                    })
                    print(f"  ✨ [PROPOSAL] New skill refinement evolved for {arch} in {tenant_id} (Replay Score: {res.get('shadow_replay_score')}%)")
            except Exception as ex:
                print(f"  ⚠️ Error checking {arch} in {tenant_id}: {ex}")

        summary["tenants"][tenant_id] = t_summary

    print(f"\n[NIGHTLY SUMMARY] Cycle complete. Total proposals: {summary['evolutions']}")
    return summary

if __name__ == "__main__":
    run_nightly_cycle()
