# Agentitos AI Enterprise Platform - Core Repository

Repositorio oficial del núcleo de personalización, suites de frontend, orquestación multi-tenant, enrutador inteligente de modelos (Proxy LLM) y módulos de evolución autónoma para **Agentitos AI**.

---

## 🏛️ Arquitectura del Sistema

```mermaid
graph TD
    Client[Navegadores Desktop / Móvil] -->|HTTPS| Traefik[Coolify Traefik Ingress]
    Traefik -->|app.agentitosai.com| Web[Vite Web SPA + Brand Overlay + Task Suite]
    Web -->|API Proxy| API[Rakazo Core API & Engine]
    API -->|PostgreSQL| DB[(PostgreSQL 16 DB)]
    API -->|Worker / Sandboxes| Worker[Rakazo Worker / Docker Sandboxes]
    API -->|Inferencia LLM| Proxy[LLM Proxy Router :4000]
    Proxy -->|Model Gateway| ExternalLLM[Gemini / FreeLLMAPI / Local Models]
    Cron[Nightly Cron Sentinel] -->|Evolución / Auto-Learner| SelfImprove[Self Improve & Skill Evolver]
```

---

## 📁 Estructura del Repositorio

* **`/web/dist/`**:
  * `brand_overlay.js`: Suite completa de personalización de marca, navegación multi-tenant (Agentitos, ISED, Smart Protection), guías de agentes y adaptabilidad responsive para dispositivos móviles.
  * `roma_task_suite.js`: Centro de comando de tareas, gestión de entregables e hitos operativos.
  * `master_premium.css`: Reglas de diseño visual, glassmorphism, temas oscuros y optimización táctil móvil.
  * `ag_ui_engine.js`: Motor generativo de componentes dinámicos e interactivos en chat.
  * `team-chat-client.js`: Cliente de chat en tiempo real inter-agentes.
  * `index.html`: Plantilla inyectada del cliente frontend.

* **`/proxy/`**:
  * Enrutador y middleware de modelos LLM (`server.js`).
  * Integraciones MCP: `chrome_relay_mcp.js`, `concat_mcp.js`, `gtm_prospector_mcp.js`, `openai_ads_mcp.js`, `slimllm_mcp.js`, `poppy_server.js`.
  * `docker-compose.yml` para levantar la infraestructura de proxy.

* **`/docker/`**:
  * `agentitos/docker-compose.yml`: Stack productivo para el tenant principal (`app.agentitosai.com`).
  * `ised/docker-compose.yml`: Stack productivo para el tenant ISED Formación (`ised.agentitosai.com`).

* **`/services/`**:
  * `self_improve/`: Módulos de aprendizaje continuo (`nightly_sentinel_learner.py`, `meta_skill_evolver.py`, `verifier_rubrics.py`).
  * `team-chat/`: Servidor de comunicación de agentes (`team-chat-server.js`).

* **`/scripts/provisioning/`**:
  * Scripts deterministas para inyección de directivas, conexión a vaults y sincronización de herramientas externas.

* **`/cron/`**:
  * Tareas programadas del sistema (`agentitos-nightly`).

---

## 🚀 Despliegue y Control de Versiones

### Gestión de Ramas:
* `main`: Código probado y estable en sincronización con el servidor de producción.
* `develop`: Entorno de staging para validación de nuevas características y parches.
* `feature/*`: Desarrollo de nuevos bots, herramientas o capacidades frontend.

### Despliegue a Producción:
Los cambios en `/web/dist` se reflejan en los contenedores web montados vía volumen o copia directa con rotación de versión en `index.html` (`?v=TIMESTAMP`) para invalidación instantánea de caché.
