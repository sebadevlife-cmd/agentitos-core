# 📘 Manual de Integraciones: WhatsApp Cloud API, Zadarma VoIP & Telefonía IA (Agentitos Enterprise)

Este manual documenta el **know-how técnico y operativo oficial** de integración de canales de comunicación omnicanal (WhatsApp y Telefonía Inteligente) en la plataforma **Agentitos Enterprise**. 

Ha sido diseñado para capacitar a los agentes autónomos de Agentitos (**Consultor & Coordinador**, **Gestor CRM**, **Soporte IT** y **Tech Lead**) y para que cualquier cliente u operador pueda desplegar y configurar estas integraciones de manera autónoma, segura y sin fricciones.

---

## 📑 Índice de Contenidos
1. [Arquitectura de Integración de WhatsApp Cloud API](#1-arquitectura-de-integración-de-whatsapp-cloud-api)
2. [Ecosistema Meta for Developers: Lo que se Puede y NO se Puede hacer](#2-ecosistema-meta-for-developers-lo-que-se-puede-y-no-se-puede-hacer)
3. [Guía Paso a Paso para Nuevas Empresas (De Cero a Producción)](#3-guía-paso-a-paso-para-nuevas-empresas-de-cero-a-producción)
4. [Diferencias Críticas: Número de Prueba vs Número Comercial](#4-diferencias-críticas-número-de-prueba-vs-número-comercial)
5. [Políticas y Restricciones de Meta (Cómo evitar Inhabilitaciones)](#5-políticas-y-restricciones-de-meta-cómo-evitar-inhabilitaciones)
6. [Telefonía VoIP (Zadarma) & Retell AI: Diagnóstico y Entrega](#6-telefonía-voip-zadarma--retell-ai-diagnóstico-y-entrega)
7. [Protocolo MCP de WhatsApp Business](#7-protocolo-mcp-de-whatsapp-business)
8. [Diccionario de Errores Comunes de Meta y Soluciones Inmediatas](#8-diccionario-de-errores-comunes-de-meta-y-soluciones-inmediatas)

---

## 1. Arquitectura de Integración de WhatsApp Cloud API

Agentitos gestiona el tráfico de WhatsApp a través del microservicio nativo `whatsapp-gateway` (Node.js/Express en puerto 4100), orquestado con Traefik con terminación TLS automática y balanceo de carga.

```text
  [ Alumno / Lead ] <--(WhatsApp)--> [ Meta WhatsApp Cloud API ]
                                                |
                                                v Webhook HTTPS (/api/v1/whatsapp)
                                    [ Microservicio whatsapp-gateway ]
                                                |
                   +----------------------------+----------------------------+
                   |                                                         |
                   v                                                         v
    [ Router LLM Inferencia (p.4000) ]                        [ Base de Datos Leads & Inbox ]
                   |                                                         |
                   v                                                         v
      Respuesta IA Contextual                                   Modal Asesor Humano en Vivo
```

### Componentes de la Arquitectura:
1. **Entrante (Inbound):** Meta dispara un evento POST a `https://<dominio>/api/v1/whatsapp` ante cada mensaje recibido o cambio de estado.
2. **Cerebro Autónomo (IA):** El gateway evalúa si el lead tiene el flag `botActive: true`. Si es así, consulta el Router LLM y genera una respuesta contextualizada en menos de 3.5 segundos con formato markdown apto para WhatsApp (sin encabezados `#`, usando negritas `*` e iconos).
3. **Control Humano (Co-Pilot):** Desde la interfaz web de Agentitos, el asesor humano puede pausar el bot instantáneamente (`botActive: false`) y responder directamente.

---

## 2. Ecosistema Meta for Developers: Lo que se Puede y NO se Puede hacer

### ✅ Lo que SÍ se puede hacer:
* **Token Permanente:** Generar un token que nunca caduca creando un *Usuario del Sistema* de tipo Administrador en el Business Manager.
* **Envío Directo y Automatizado:** Enviar mensajes de plantilla aprobados en cualquier momento y mensajes de texto libre dentro de la ventana de atención de 24 horas tras la última respuesta del cliente.
* **Gestión Multicanal:** Conectar números de teléfono comerciales para recibir cientos de leads en paralelo sin colapso de red.
* **Diagnóstico por MCP:** Gestionar webhooks, números y plantillas desde el protocolo Model Context Protocol de Meta.

### ❌ Lo que NO se puede hacer:
* **Uso simultáneo en App Móvil y Cloud API:** Un número de teléfono **NO puede** estar registrado al mismo tiempo en la aplicación WhatsApp / WhatsApp Business de un smartphone y en la Cloud API de Meta. Si se intenta, Meta reporta: `Register endpoint is not available for SMB businesses`.
* **Mensajes proactivos sin plantilla:** No se pueden iniciar conversaciones con clientes que no hayan escrito en las últimas 24 horas usando texto libre; es obligatorio usar una plantilla aprobada (*Utility* o *Marketing*).
* **Usar tokens de prueba en producción:** El token de la consola de desarrollo (*API Setup*) caduca a las 24 horas y cortará el servicio.
* **Operar sin método de pago:** Aunque Meta ofrece 1.000 conversaciones de servicio gratuitas al mes, exige un método de pago verificado en la cuenta WABA para emitir mensajes.

---

## 3. Guía Paso a Paso para Nuevas Empresas (De Cero a Producción)

### Fase 1: Creación de la Aplicación en Meta
1. Entrar en **developers.facebook.com** con la cuenta administradora de la empresa.
2. Ir a **Mis apps** -> **Crear aplicación**:
   * Tipo: Seleccionar **Otro** o **Negocio** (*Business*).
   * Nombre: `[NombreEmpresa] WhatsApp Assistant` (máx. 30 caracteres; evitar palabras reservadas como "Meta" o "WhatsApp").
   * Correo: Dirección oficial corporativa.
   * Cuenta comercial: Seleccionar el Business Portfolio de la empresa.
3. En el catálogo de productos, añadir **WhatsApp** haciendo clic en **Configurar**.

### Fase 2: Configuración del Webhook
1. En el menú de la App: **WhatsApp** -> **Configuración** -> **Webhook** -> **Editar**:
   * **URL de devolución de llamada:** `https://<dominio>/api/v1/whatsapp`
   * **Identificador de verificación:** `tu_verify_token`
2. Hacer clic en **Verificar y guardar**.
3. En **Campos del Webhook**, hacer clic en **Administrar** y suscribir la casilla:
   * ✅ **`messages`**

### Fase 3: Generación del Token Permanente
1. Ir a **business.facebook.com/settings** (Configuración del negocio).
2. Menú izquierda: **Usuarios** -> **Usuarios del sistema**.
3. Seleccionar o crear un usuario con rol de **Administrador**.
4. **Asignar Activos:**
   * Aplicaciones -> Seleccionar la App creada -> Activar **Control total**.
   * Cuentas de WhatsApp -> Seleccionar la cuenta de la empresa -> Activar **Control total**.
5. Clic en **Generar identificador**:
   * Caducidad: **Nunca** (*Never*).
   * Scopes requeridos:
     * ✅ `whatsapp_business_messaging`
     * ✅ `whatsapp_business_management`
     * ✅ `business_management`
6. Copiar el token permanente (`EA...`).

### Fase 4: Configuración en Agentitos (`whatsapp-gateway`)
Actualizar el archivo `.env` del microservicio en el servidor:
```bash
PORT=4100
META_PHONE_NUMBER_ID=<ID_DEL_NUMERO>
META_WABA_ID=<ID_DE_LA_CUENTA_WABA>
META_WA_TOKEN=<TOKEN_PERMANENTE_EA...>
META_VERIFY_TOKEN=your-verify-token
META_DEFAULT_TEMPLATE=ised_primer_contacto_orientacion
PROXY_URL=http://proxy-llm-proxy-1:4000/v1/chat/completions
BOT_MODEL=gemini-flash-lite-latest
```
Reiniciar el contenedor: `docker restart whatsapp-gateway`.

---

## 4. Diferencias Críticas: Número de Prueba vs Número Comercial

| Parámetro | Número de Prueba (+1 555...) | Número Comercial Definitivo |
| :--- | :--- | :--- |
| **Objetivo** | Verificación técnica de webhooks y flujos | Operación comercial real con clientes |
| **Restricción de Envío** | Solo puede escribir a números verificados en lista blanca | Puede escribir a cualquier lead de cualquier país |
| **Instalación Física** | No requiere SIM ni teléfono físico | Requiere una línea telefónica real (SIM o VoIP) |
| **App Móvil de WhatsApp** | No existe en app móvil | Debe ser eliminado de la app móvil antes de pasar a la API |
| **Coste por Conversación** | Gratuito | Aplica tarifas oficiales de Meta (tras las 1.000 gratis/mes) |

> [!CAUTION]
> **REGLA DE ORO:** Nunca elimines la cuenta de WhatsApp móvil de un número en producción comercial hasta haber validado el flujo con un número de prueba o una línea secundaria. De lo contrario, los clientes que escriban antes del despliegue no podrán ser atendidos.

---

## 5. Políticas y Restricciones de Meta (Cómo evitar Inhabilitaciones)

Para que Meta no marque una cuenta como `REJECTED`:
1. **Verificación de Empresa:** Completar la verificación legal del portfolio empresarial subiendo escrituras, CIF o factura de suministros.
2. **Plantillas de Tipo Utilidad vs Marketing:**
   * Las plantillas de **Utilidad** (confirmación de solicitud de información solicitada por el usuario) tienen coste menor y aprobación inmediata.
   * No incluir promociones agresivas ni palabras prohibidas en mensajes de primer contacto.
3. **Mecanismo de Baja (*Opt-out*):** En flujos recurrentes, permitir siempre que el alumno escriba "BAJA" o "PARAR" para detener la comunicación automática.

---

## 6. Telefonía VoIP (Zadarma) & Retell AI: Diagnóstico y Entrega

### Diagnóstico de Fallas SIP:
* **"SIP connection successful" en Retell AI:** Solo certifica que el servidor de Retell conectó con `pbx.zadarma.com`.
* **Punto Rojo / Extensión Offline en Zadarma:** Significa que no hay ningún terminal físico ni softphone escuchando en esa extensión.
* **Consecuencia:** La centralita rechaza o cuelga la llamada al no tener dónde entregarla.

### Protocolo de Contingencia:
1. **Desvío Incondicional de Emergencia:**
   * En Zadarma -> Ajustes de la Extensión -> **Desvío y buzón de voz**.
   * Configurar desvío directo al teléfono móvil del asesor de guardia (`+34...`).
   * De este modo, la llamada derivada por Retell entra inmediatamente al móvil sin depender del estado del softphone.

---

## 7. Protocolo MCP de WhatsApp Business

Meta soporta el estándar **Model Context Protocol (MCP)** en `https://mcp.facebook.com/whatsapp_business_tools`.

### Herramientas Autónomas Disponibles para los Agentes:
* `whatsapp_biz_businesses`: Descubre portfolios y empresas administradas.
* `whatsapp_biz_phone_numbers`: Consulta números de teléfono, estado y calidad de red.
* `whatsapp_biz_configure_webhooks`: Configura automáticamente la URL del webhook y los campos de suscripción.
* `whatsapp_biz_list_templates` / `whatsapp_biz_create_template`: Consulta y registra plantillas de mensajes.
* `whatsapp_biz_system_user_token`: Genera enlaces directos para aprovisionar tokens del sistema.

---

## 8. Diccionario de Errores Comunes de Meta y Soluciones Inmediatas

| Código / Mensaje de Error | Causa Raíz | Solución Inmediata |
| :--- | :--- | :--- |
| `(#133010) Account not registered` | El número de prueba está en estado `PENDING` o el número real no fue registrado con PIN. | Pulsar "Enviar mensaje de prueba" en la consola de Meta para certificar el número, o ejecutar llamada a `/register`. |
| `Register endpoint is not available for SMB businesses` | El número está activo en la app clásica de WhatsApp en un móvil. | Eliminar la cuenta dentro de la app de WhatsApp del móvil (`Ajustes > Cuenta > Eliminar cuenta`). |
| `(#200) Requires business_management permission` | El token permanente fue generado sin la casilla `business_management`. | Regenerar el token en Usuarios del Sistema marcando las 3 casillas requeridas. |
| `(#100) Parameter messaging_product is required` | Payload JSON mal formado o codificado con BOM UTF-8 desde terminal. | Enviar el payload mediante archivo plano JSON con `--data-binary` en curl o vía cliente Node.js. |
| `Account review status: REJECTED` | La cuenta de prueba infringió políticas automáticas o no tiene empresa verificada. | Pasar a una cuenta WABA oficial con empresa verificada (`APPROVED`). |
