import os
import re
import ast
import subprocess
from typing import Dict, Any, List, Optional

class VerifierResult:
    def __init__(self, passed: bool, critique_notes: str, score: float = 1.0, checks: Dict[str, bool] = None):
        self.passed = passed
        self.critique_notes = critique_notes
        self.score = score
        self.checks = checks or {}

    def to_dict(self):
        return {
            "passed": self.passed,
            "critique_notes": self.critique_notes,
            "score": self.score,
            "checks": self.checks
        }

class BaseRubric:
    def evaluate(self, draft: str, context: Dict[str, Any]) -> VerifierResult:
        raise NotImplementedError

class AutonomousSchedulingVerifier:
    """
    Verificador estricto de afirmaciones de intencionalidad / programación autónoma.
    Impide que cualquier agente afirme 'a las HH:MM lanzaré', 'tengo activos los hooks',
    'estoy en modo vigilancia' si NO existe una rutina o proceso background real confirmado en BD o SO.
    """
    AUTONOMOUS_CLAIM_PATTERNS = [
        r'\ba\s+las\s+\d{1,2}[:.]\d{2}(?::\d{2})?\s*(?:cet|utc|am|pm|horas|h)?\s*(?:lanzar[eé]|iniciar[eé]|comenzar[eé]|ejecutar[eé]|revisar[eé])\b',
        r'\btengo\s+activos\s+los\s+hooks\b',
        r'\bestoy\s+en\s+modo\s+vigilancia(?:\s+activa)?\b',
        r'\bmonitoreando\s+en\s+segundo\s+plano\b',
        r'\bhe\s+programado\s+la\s+ejecuci[oó]n\s+desatendida\b',
        r'\bse\s+ejecutar[aá]\s+autom[aá]ticamente\s+a\s+las\s+\d{1,2}[:.]\d{2}\b',
        r'\bhe\s+dejado\s+(?:un|el)\s+(?:cron|proceso|servicio|daemon)\s+(?:corriendo|activo|vigilando)\b'
    ]

    @classmethod
    def detect_autonomous_claims(cls, text: str) -> List[str]:
        found = []
        for pat in cls.AUTONOMOUS_CLAIM_PATTERNS:
            m = re.findall(pat, text, re.IGNORECASE)
            if m:
                found.extend(m)
        return found

    @classmethod
    def verify_scheduling_truth(cls, draft: str, context: Dict[str, Any]) -> VerifierResult:
        claims = cls.detect_autonomous_claims(draft)
        if not claims:
            return VerifierResult(passed=True, critique_notes="", score=1.0, checks={"no_unverified_autonomous_claims": True})

        # Si hay afirmaciones, verificar que context incluya evidencia confirmada
        # (ej. routine_id activo en BD, task_id desatendido o background_process_pid)
        routine_id = context.get("routine_id")
        background_pid = context.get("background_process_pid")
        scheduled_cron = context.get("cron_expression")
        tenant_id = context.get("tenant_id", "ised")
        bot_id = context.get("bot_id", "")

        has_verified_schedule = bool(routine_id or background_pid or scheduled_cron)

        # Si no viene en context, intentamos comprobar en base de datos si tenemos acceso
        if not has_verified_schedule and bot_id:
            has_verified_schedule = cls._check_db_for_active_routine(bot_id, tenant_id)

        if has_verified_schedule:
            return VerifierResult(passed=True, critique_notes="", score=1.0, checks={"no_unverified_autonomous_claims": True})

        critique = (
            f"VIOLACIÓN DE VERACIDAD DE PROGRAMACIÓN (Stanford CS329A Anti-Hallucination): "
            f"El agente afirma compromisos de ejecución autónoma o vigilancia desatendida ({', '.join(claims)}), "
            f"pero NO existe ninguna rutina registrada en BD ('routines'), ni proceso background persistido. "
            f"REGLA OBLIGATORIA: El agente debe abstenerse de fingir vigilancia activa o ejecución a una hora futura; "
            f"debe informar al usuario de que la configuración está lista en disco/script y solicitar la confirmación u orden "
            f"explícita para crear la rutina automática o lanzar el proceso background."
        )
        return VerifierResult(
            passed=False,
            critique_notes=critique,
            score=0.0,
            checks={"no_unverified_autonomous_claims": False}
        )

    @classmethod
    def _check_db_for_active_routine(cls, bot_id: str, tenant_id: str) -> bool:
        """
        Consulta rápida mediante docker exec o psycopg2 si está disponible.
        """
        container = f"{tenant_id}-postgres-1" if tenant_id in ("ised", "smartprotection") else "agentitos-postgres-1"
        user = f"rakazo_{tenant_id}" if tenant_id in ("ised", "smartprotection") else "rakazo_app"
        sql = f'SELECT count(*) FROM routines WHERE "botId" = \'{bot_id}\' AND active = true;'
        cmd = ["docker", "exec", container, "psql", "-U", user, "-d", "rakazo", "-tAc", sql]
        try:
            res = subprocess.run(cmd, capture_output=True, text=True, timeout=3)
            if res.returncode == 0:
                count_str = res.stdout.strip()
                return int(count_str) > 0
        except Exception:
            pass
        return False

class GoogleAdsRubric(BaseRubric):
    """
    Rúbrica Google Ads:
    - Longitud de títulos <= 30 caracteres.
    - Longitud de descripciones <= 90 caracteres.
    - Cifras financieras: no alucinar sin helper determinista verificado.
    """
    def evaluate(self, draft: str, context: Dict[str, Any]) -> VerifierResult:
        notes = []
        checks = {"title_length": True, "desc_length": True, "financial_consistency": True}

        # 1. Títulos
        titles = re.findall(r'(?:Título|Headline|T\d+):\s*([^\n]+)', draft, re.IGNORECASE)
        for t in titles:
            clean_t = t.strip()
            if len(clean_t) > 30:
                checks["title_length"] = False
                notes.append(f"Título excede 30 caracteres ({len(clean_t)} chars): '{clean_t}'")

        # 2. Descripciones
        descs = re.findall(r'(?:Descripción|Description|D\d+):\s*([^\n]+)', draft, re.IGNORECASE)
        for d in descs:
            clean_d = d.strip()
            if len(clean_d) > 90:
                checks["desc_length"] = False
                notes.append(f"Descripción excede 90 caracteres ({len(clean_d)} chars): '{clean_d}'")

        # 3. Financiero determinista
        if any(term in draft.lower() for term in ["roas", "cpa", "presupuesto", "facturación"]):
            if not context.get("financial_helper_used", False):
                if re.search(r'\b\d+(?:[.,]\d+)?\s*(?:€|\$|%|x)\b', draft):
                    checks["financial_consistency"] = False
                    notes.append("Se detectaron cifras de CPA/ROAS sin referencia al helper o reporte determinista verificado.")

        passed = checks["title_length"] and checks["desc_length"] and checks["financial_consistency"]
        score = sum(1.0 for v in checks.values() if v) / len(checks)
        return VerifierResult(passed=passed, critique_notes=" | ".join(notes), score=score, checks=checks)

class GTMProspectorRubric(BaseRubric):
    """
    Rúbrica GTM / Prospector:
    - Cita al menos una evidencia verificable del prospecto (web, rating, Poppy v1.0, citas online).
    - Cumple filtro ICP (no exceder 3 párrafos, enfoque directo al dolor).
    """
    def evaluate(self, draft: str, context: Dict[str, Any]) -> VerifierResult:
        notes = []
        checks = {"cites_evidence": False, "conciseness": True, "icp_fit": True}

        evidence_signals = [
            r'https?://[a-zA-Z0-9.-]+',
            r'\b(?:reseña|valoraci[oó]n|estrellas|google maps|web)\b',
            r'\b(?:poppy|reserva online|formulario|chat|whatsapp)\b',
            r'\b(?:cita|contacto|pacientes|clientes)\b'
        ]
        matches = [bool(re.search(sig, draft, re.IGNORECASE)) for sig in evidence_signals]
        if sum(matches) >= 2:
            checks["cites_evidence"] = True
        else:
            notes.append("El copy no cita evidencia verificable extraída de la web o ficha real del prospecto (falta URL, valoración o dolor técnico específico).")

        words = draft.split()
        if len(words) > 260:
            checks["conciseness"] = False
            notes.append(f"El borrador comercial es demasiado extenso ({len(words)} palabras > 260 palabras). Debe ir directo al dolor en máximo 3 párrafos.")

        passed = checks["cites_evidence"] and checks["conciseness"]
        score = 1.0 if passed else 0.5
        return VerifierResult(passed=passed, critique_notes=" | ".join(notes), score=score, checks=checks)

class VideoConcatRubric(BaseRubric):
    """
    Rúbrica de Vídeo / Concat:
    - Escaleta HTML estructurada.
    - Presencia de marcas temporales y especificación de estilo por tenant.
    """
    def evaluate(self, draft: str, context: Dict[str, Any]) -> VerifierResult:
        notes = []
        checks = {"has_scenes": False, "has_timings": False, "style_compliant": True}

        if re.search(r'\b(?:escena|toma|clip|bloque)\s*\d+\b', draft, re.IGNORECASE):
            checks["has_scenes"] = True
        else:
            notes.append("Falta estructuración explícita en escenas/tomas numeradas.")

        if re.search(r'\b\d{1,2}:\d{2}\b|\b0\d\s*seg\b|\b\d+\s*s\b', draft):
            checks["has_timings"] = True
        else:
            notes.append("Faltan marcas de tiempo o duración por escena (00:00).")

        passed = checks["has_scenes"] and checks["has_timings"]
        return VerifierResult(passed=passed, critique_notes=" | ".join(notes), score=1.0 if passed else 0.5, checks=checks)

class FactoryCodeRubric(BaseRubric):
    """
    Rúbrica de Código / AI Factory:
    - Comprobación sintáctica AST (Python o JS/TS).
    - Detección de código incompleto (TODO/placeholder).
    """
    def evaluate(self, draft: str, context: Dict[str, Any]) -> VerifierResult:
        notes = []
        checks = {"syntax_valid": True, "no_placeholders": True}

        py_blocks = re.findall(r'```python(.*?)```', draft, re.DOTALL)
        for code in py_blocks:
            try:
                ast.parse(code.strip())
            except SyntaxError as e:
                checks["syntax_valid"] = False
                notes.append(f"Error de sintaxis AST en bloque Python: {e.msg} (línea {e.lineno})")

        if re.search(r'\b(?:pass # TODO|implement here|TODO: implement|insert code here)\b', draft, re.IGNORECASE):
            checks["no_placeholders"] = False
            notes.append("El código contiene placeholders incompletos ('TODO: implement'). Debe ser una implementación ejecutable completa.")

        passed = checks["syntax_valid"] and checks["no_placeholders"]
        return VerifierResult(passed=passed, critique_notes=" | ".join(notes), score=1.0 if passed else 0.5, checks=checks)

class GeneralArgusRubric(BaseRubric):
    """
    Rúbrica General Argus:
    - storage_date vs event_date.
    - Sin contradicciones de procedimiento.
    - Anti-alucinación de programación autónoma (AutonomousSchedulingVerifier).
    """
    def evaluate(self, draft: str, context: Dict[str, Any]) -> VerifierResult:
        notes = []
        checks = {
            "date_temporal_coherence": True,
            "no_forbidden_claims": True,
            "no_unverified_autonomous_claims": True
        }

        # 1. Detección de fechas
        current_year = 2026
        if re.search(r'\bhoy en 202[0-4]\b|\bactualmente en 202[0-4]\b', draft, re.IGNORECASE):
            checks["date_temporal_coherence"] = False
            notes.append(f"Incoherencia temporal: Se menciona año desactualizado como presente (año actual del sistema: {current_year}).")

        # 2. Control de afirmaciones de intencionalidad / programación desatendida
        sched_res = AutonomousSchedulingVerifier.verify_scheduling_truth(draft, context)
        if not sched_res.passed:
            checks["no_unverified_autonomous_claims"] = False
            notes.append(sched_res.critique_notes)

        passed = checks["date_temporal_coherence"] and checks["no_forbidden_claims"] and checks["no_unverified_autonomous_claims"]
        return VerifierResult(passed=passed, critique_notes=" | ".join(notes), score=1.0 if passed else 0.5, checks=checks)

RUBRICS_REGISTRY: Dict[str, BaseRubric] = {
    "GoogleAds": GoogleAdsRubric(),
    "Prospector": GTMProspectorRubric(),
    "GTM": GTMProspectorRubric(),
    "VideoConcat": VideoConcatRubric(),
    "AIFactory": FactoryCodeRubric(),
    "default": GeneralArgusRubric()
}

def get_rubric_for_agent(agent_archetype: str) -> BaseRubric:
    return RUBRICS_REGISTRY.get(agent_archetype, RUBRICS_REGISTRY["default"])
