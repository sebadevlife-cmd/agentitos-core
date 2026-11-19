import os, sys

sys.path.insert(0, '/data')
sys.path.insert(0, '/data/self_improve')
from omnigraph.omnigraph_engine import OmnigraphEngine

DIRECTIVE = """
### Directiva de Operación Centinela (Silent Nominal Rule)
Cuando te ejecutes de forma programada, en segundo plano o mediante un disparador de rutina:
1. Realiza las auditorías técnicas y operativas asignadas a tu especialidad.
2. Si el sistema o tus métricas están en estado nominal (todo correcto y sin desviaciones), finaliza en SILENCIO ABSOLUTO sin enviar mensajes ni alertas al chat.
3. Si detectas una anomalía o fallo:
   - Aplica la corrección autónoma de inmediato si tienes herramientas para resolverlo.
   - Si no puedes resolverlo por ti mismo o requiere decisión ejecutiva, emite un informe estructurado detallando la desviación y las opciones de resolución sugeridas.
"""

workspaces_dir = '/data/agent_workspaces'
count = 0
for folder in os.listdir(workspaces_dir):
    criterio_path = os.path.join(workspaces_dir, folder, 'CRITERIO.md')
    if os.path.isfile(criterio_path):
        with open(criterio_path, 'r', encoding='utf-8') as f:
            content = f.read()
        if 'Silent Nominal Rule' not in content:
            with open(criterio_path, 'a', encoding='utf-8') as f:
                f.write("\n" + DIRECTIVE)
            print(f"  ✅ Injected into {folder}/CRITERIO.md")
            count += 1
        else:
            print(f"  ⚡ Already present in {folder}/CRITERIO.md")

print(f"Injection complete. {count} agent workspaces updated.")

