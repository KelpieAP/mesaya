# MesaYa

[![CI](https://github.com/KelpieAP/mesaya/actions/workflows/ci.yml/badge.svg)](https://github.com/KelpieAP/mesaya/actions/workflows/ci.yml)

Divide y paga la cuenta de tu mesa desde el celular con **CoDi®** vía **pey**, a **$0.00 de comisión** y sin esperar la terminal bancaria.

- **Demo en vivo:** https://mesaya-pyzh.onrender.com
- **Video Demo (YouTube):** https://youtu.be/DkTWQNUvvQs

<!-- HACKATON-CRITERIA-START -->
## Guía rápida para el Jurado (5 Criterios Oficiales · Hackatón México 2026)

> Cada fila enlaza al segundo exacto del video demo (`1:03`) y al archivo de código en este repositorio:

| Criterio Oficial (Peso) | Segundo en Video | Qué demuestra | Evidencia en Código |
| :--- | :---: | :--- | :--- |
| **1. Uso de CoDi® y API de `pey` (30%)** | [`0:09` Generación QR](https://youtu.be/DkTWQNUvvQs?t=9) · [`0:22` Escaneo real](https://youtu.be/DkTWQNUvvQs?t=22) | Generación de QR CoDi® real en producción + escaneo en app bancaria | [server/peyClient.ts](server/peyClient.ts) |
| **2. Impacto y relevancia (25%)** | [`0:00` Problema](https://youtu.be/DkTWQNUvvQs?t=0) · [`0:33` Ahorro 4.06%](https://youtu.be/DkTWQNUvvQs?t=33) | Taquerías, fondas y cafés dividen cuentas por platillo sin terminal bancaria ni 4.06% de comisión | [README.md](README.md) |
| **3. Experiencia y diseño (15%)** | [`0:09` Flujo UX](https://youtu.be/DkTWQNUvvQs?t=9) | QR por mesa en 1 clic, modo jurado `$0.01 MXN`, propina y caja de mesero en vivo vía SSE | [src/App.tsx](src/App.tsx) |
| **4. Ejecución técnica (15%)** | [`0:33` Webhook e Idempotencia](https://youtu.be/DkTWQNUvvQs?t=33) | Webhook `standardwebhooks` HMAC-SHA256 antes de `express.json()`, idempotencia SQLite y pruebas automatizadas | [server/index.ts](server/index.ts) · [server/db.ts](server/db.ts) · [Pruebas automatizadas](server/__tests__/api.test.mjs) |
| **5. Originalidad (15%)** | [`0:00` Propuesta](https://youtu.be/DkTWQNUvvQs?t=0) · [`0:48` Ventajas](https://youtu.be/DkTWQNUvvQs?t=48) | Caja colaborativa por platillo en tiempo real + hablador QR imprimible y ahorro exacto en vivo | [src/App.tsx](src/App.tsx) |

## Ventajas clave frente a otras propuestas

- **Demo web en 1 clic (sin descargas ni APKs):** funciona directo en cualquier navegador móvil o de escritorio sin instalar apps.
- **Código 100% abierto y auditable:** frontend + backend completos en GitHub con pruebas automatizadas (`node --test`).
- **Uso multi-endpoint real de `pey`:** `POST /codi/qr` + `POST /codi/pn` (Push) + Standard Webhooks HMAC-SHA256.
- **Cobros reales a `$0.01 MXN`:** modo jurado activo en producción para validar con cualquier app bancaria de México.
<!-- HACKATON-CRITERIA-END -->

<!-- HACKATON-COMPARISON-START -->
## Comparativa directa vs. alternativas actuales en México

| Dimensión | **MesaYa (CoDi® + pey)** | Terminal bancaria tradicional | Efectivo / dividir a mano |
| :--- | :--- | :--- | :--- |
| **Comisión por transacción** | **`$0.00 MXN` (0%)** | `4.06%` (3.5% + IVA) | `$0.00` (con costo operativo de cambio y conteo) |
| **Liquidación al negocio** | **`< 3 segundos` vía SPEI** | `24 – 72 horas` hábiles | Al cierre de caja (riesgo de descuadre) |
| **Ahorro proyectado (35 mesas/día · ticket `$450`)** | **`$19,184 MXN/mes` (`$230,208 MXN/año`)** | `-$19,184 MXN/mes` en comisiones | Sin trazabilidad digital por platillo |
| **Experiencia en mesa** | **1 clic en navegador** (sin bajar apps) | Esperar terminal física en mesa | Calcular propina y cambio manualmente |
| **Contracargos y conciliación** | **Cero contracargos** + tacha platillos en vivo | Riesgo de contracargo + cierre manual | Conciliación manual |

## Evidencia técnica verificada en producción

- **Cobro real a `$0.01 MXN`:** validado en entorno productivo de `pey` escaneando el QR desde app bancaria mexicana.
- **Seguridad e idempotencia:** verificación criptográfica `standardwebhooks` HMAC-SHA256 sobre `rawBody` antes de `express.json()`, más bloqueo atómico anti-duplicados en SQLite (`processed_webhooks`).
- **Calidad comprobable:** pruebas unitarias automatizadas (`node --test server/__tests__/api.test.mjs`) y demo web en vivo con `0` errores de consola.
<!-- HACKATON-COMPARISON-END -->

> **Por qué nace:** En taquerías, fondas y cafés de México, dividir una cuenta grande toma 10–15 minutos y cuesta 4.06% (3.5% + IVA) en comisiones de terminal. MesaYa convierte un QR de mesa en una caja colaborativa en tiempo real donde cada quien paga exactamente lo suyo.

---

## Qué hace

- **QR único por mesa (`?mesa=...&vista=comensal`):** el comensal escanea y ve su cuenta en vivo sin bajar apps ni crear cuentas.
- **División flexible:** cada persona elige exactamente sus platillos (`Por platillo`) o divide el saldo pendiente en `Partes iguales` (÷2, ÷3, ÷4, ÷5) con propina opcional.
- **Cobra por CoDi® Push o QR:** envía notificación directa al celular bancario (`POST /codi/pn`) o genera código QR (`POST /codi/qr`) vía el API de pey; si el teléfono no está vinculado a CoDi, ofrece cambiar a QR en 1 clic.
- **Caja del mesero sincronizada en vivo:** cada pago recibido tacha automáticamente los platillos pagados vía Server-Sent Events (SSE), calcula el ahorro frente a terminales bancarias y permite registrar pagos mixtos en **Efectivo**.
- **Modo Demo `$0.01 MXN` + vista rápida opcional:** permite probar cobros reales por 1 centavo o simular la confirmación desde navegador si no tienes el banco a la mano.

---

## Seguridad e idempotencia

- **Verificación criptográfica de webhooks:** `POST /api/webhooks/pey` está montado **antes** de `express.json()` para verificar la firma HMAC de **Standard Webhooks** (`standardwebhooks`) sobre el `rawBody` exacto.
- **Idempotencia atómica en SQLite:** cada transacción se registra con clave única en la tabla `processed_webhooks`. Si pey o la red reenvían el mismo webhook, el servidor responde `200 OK` sin duplicar pagos ni volver a tachar platillos (con botón en Caja para demostrarlo en vivo).
- **Cero almacenamiento de datos sensibles:** MesaYa no guarda CLABEs bancarias de comensales, contraseñas ni tarjetas; tampoco expone `PEY_API_KEY` ni `PEY_WEBHOOK_SECRET` en el frontend o logs.
- **Endpoint de sandbox bloqueado en producción:** `/api/payments/:id/sandbox-confirm` devuelve `403 Forbidden` cuando existe una API key real. (`/api/payments/:id/demo-confirm` existe separado y etiquetado únicamente para recorridos rápidos de demostración).

---

## Cómo está hecho

```mermaid
flowchart LR
    Comensal["📱 Celular del Comensal"] -->|"Elige platillos / Pay CoDi"| API["⚙️ Express + Node 24"]
    Mesero["🧾 Tablet Caja / Mesero"] <-->|"SSE tiempo real + Efectivo"| API
    API <-->|"Transacciones + Idempotencia"| DB[("🗄️ SQLite")]
    API -->|"POST /codi/pn o /codi/qr"| Pey["💳 API de pey"]
    Pey -->|"Cobra al banco (0% comisión)"| Banxico["🏦 Red CoDi® Banxico"]
    Pey -->|"Webhook firmado (HMAC)"| Webhook["🔐 POST /api/webhooks/pey"]
    Webhook --> DB
    Webhook -->|"payment_confirmed"| Mesero
    Webhook -->|"payment_confirmed"| Comensal
```

---

## Un cobro, paso a paso

```mermaid
sequenceDiagram
    actor C as Comensal
    participant M as MesaYa Server
    participant P as API de pey / CoDi®
    actor T as Caja / Mesero

    C->>M: Selecciona 2 tacos + $0.01 demo y elige Push o QR
    M->>P: POST /codi/pn o POST /codi/qr (con metadata paymentId)
    P-->>M: Devuelve transactionId / qrString
    M-->>C: Muestra QR CoDi o espera aprobación Push
    C->>P: Aprueba el pago en su app bancaria
    P->>M: POST /api/webhooks/pey (Standard Webhooks HMAC)
    M->>M: Valida firma + inserta en processed_webhooks
    M-->>C: SSE payment_confirmed -> Recibo digital
    M-->>T: SSE payment_confirmed -> Platillos marcados Pagado
```

---

## Lo que sigue (Roadmap)

**Hoy en vivo:** cobro real CoDi® Push y QR, pagos mixtos en efectivo, conciliación en tiempo real e idempotencia verificable.

1. **Facturación CFDI en 1 clic:** timbrado automático desde el recibo del comensal con su RFC.
2. **Impresora térmica de comanda:** impresión automática de ticket liquidado en barra o cocina.
3. **Reparto de propinas por mesero:** corte automático al cierre del turno con propinas acumuladas por mesero y por mesa.

---

## Documentación de pey

- Documentación oficial: https://docs.pey.mx
- Portal de comercio y webhooks: https://portal.pey.mx
- Portal del Hackatón México 2026: https://pey.build

---

## Textos listos para postular y entregar en `pey.build`

### Descripción del Proyecto (máx. 500 palabras)
**MesaYa** permite a cualquier restaurante, taquería, café o fonda en México colocar un código QR en cada mesa para que los comensales vean su cuenta en vivo, elijan exactamente qué platillos consumieron (o dividan en partes iguales) y paguen su parte al instante vía **CoDi®** usando el API de pey con **$0 comisiones**.

El cliente no necesita descargar aplicaciones ni crear cuentas: desde su navegador elige sus platillos, agrega propina opcional y paga por **Notificación Push (`POST /codi/pn`)** o **Código QR (`POST /codi/qr`)**. En paralelo, la **Pantalla de Caja / Mesero** recibe los pagos en tiempo real vía webhook verificado (**Standard Webhooks** con idempotencia atómica), tacha cada platillo como **Pagado**, permite registrar pagos mixtos en **Efectivo** y calcula el ahorro frente a terminales bancarias tradicionales.

### Instrucciones para probar el Proyecto (máx. 1000 palabras)
*(Nota: Si la demo está alojada en plan gratuito, la primera carga puede tardar ~25 segundos mientras despierta el servidor).*
1. Abre la URL pública de **MesaYa** (verás el celular del comensal a la izquierda y la pantalla de Caja a la derecha).
2. Puedes cambiar entre 3 negocios demo (*Taquería El Pastorcito*, *Café Roma* y *Fonda La Esquina*) y dejar encendido el switch **Demo $0.01 MXN** para probar pagos reales por un centavo.
3. En el celular, selecciona uno o más platillos y presiona **Continuar**.
4. Elige propina, selecciona **Código QR** (para escanear con cualquier app bancaria con CoDi) o **Push a mi cel** (con un celular de 10 dígitos dado de alta en CoDi), o usa el botón opcional **"Simular confirmación (vista rápida)"** si pruebas sin app bancaria a la mano.
5. Observa cómo el recibo del celular y la tabla de Caja a la derecha se concilian automáticamente en vivo. También puedes probar el botón **Efectivo** en Caja o **"Probar idempotencia"** en un pago CoDi confirmado.

### Declaración de componentes previos y de terceros (Sección 9)
Toda la lógica de división de cuentas, caja en vivo e integración con el API de pey se construyó durante el Hackatón México 2026 usando librerías open-source estándar (`react`, `express`, `tailwindcss`, `lucide-react`, `qrcode`, `standardwebhooks`, `node:sqlite`). No hay componentes propietarios previos.

---

## Autoría

Proyecto desarrollado para el **Hackatón México 2026** — creado por **Kelpie Alcalá**.
