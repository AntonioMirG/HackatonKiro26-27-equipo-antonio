# Design Document: Donaciones

## Overview

Aplicación web local para que una ONG registre donaciones en dinero y emita certificados con el contenido del artículo 24 de la Ley 49/2002. Diseño breve: se programa por bloques y el bloque 1 funciona sin AWS.

| Bloque | Requisitos | Contenido | Depende de AWS |
|---|---|---|---|
| **1. MVP local** | 1-17, 26-30 | Entidad, donantes, donaciones, certificado individual imprimible, seed, pie legal y páginas legales, página pública `/`, flujo público `/donar` + `/certificado/:token`, panel `/panel` | No |
| **2. Mejoras** | 18, 21, 22, 19, 20 | Certificado anual, histórico, derechos RGPD, PDF en S3 privado con URL prefirmada, script del bucket | Solo 19 y 20 |
| **3. Desafío** | 23, 24 | Simulador IRPF, CSV del modelo 182 | No |
| **4. Opcional** | 25 | CloudFormation con VPC y Gateway Endpoint | Sí |

Decisiones principales:

| Decisión | Motivo |
|---|---|
| El núcleo no usa AWS; S3 se carga de forma perezosa en el bloque 2 | El briefing exige demo en localhost sin servicios cloud |
| Importes en céntimos (entero) y fechas ISO 8601 en API y BD; formato es-ES solo en la Interfaz | Evita errores de coma flotante (Req. 8, 12.9) |
| Lógica de negocio pura en `services/` (sin `req`/`res`) | Se prueba con fast-check sin HTTP |
| Referencia de certificado asignada con una transacción de better-sqlite3 | better-sqlite3 es síncrono: no hay interleaving dentro de la transacción (Req. 9.16) |
| Base jurídica: obligación legal (art. 6.1.c RGPD). La casilla solo reconoce la lectura | Req. 5, 14. No se usa "consentimiento" |
| Área de gestión sin autenticación (prototipo local); zona pública limitada por IP | Supuestos de los requisitos |
| Pago público simulado, sin pasarela | Req. 29.1 |
| La donación pública nace `pending` y no emite certificado; el certificado y su referencia se emiten tras el cobro (`status = 'paid'`) | Req. 29.2, 29.10-29.12, 9.20. El contador de referencias solo avanza con donaciones cobradas |

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Navegador"]
    UI["React + Vite + Tailwind + React Router"]
  end
  subgraph API["Express :3001 (/api)"]
    R[routes] --> C[controllers] --> S[services] --> D[db repositories]
  end
  UI -- "fetch JSON" --> R
  D --> DB[("SQLite data/app.db")]
  S -. "bloque 2" .-> AWS["aws/ (S3 privado us-east-1)"]
  S -. "bloque 2" .-> PDF[pdfkit]
```

Flujo de capas: `routes` solo enruta; `controllers` validan entrada y fijan códigos HTTP; `services` contienen la lógica; `db` guarda SQL parametrizado; `aws` es el único módulo que conoce S3.

Estructura (steering `tech.md`), con la regla de unas 100 líneas por archivo y una responsabilidad por archivo:

```
backend/src/
  routes/       entity.js donors.js donations.js certificates.js public.js dashboard.js (+ bloque 2/3)
  controllers/  un controlador por recurso, con validación de entrada
  services/     nif.js money.js dates.js certificateRef.js certificateContent.js token.js dashboard.js
                (+ model182.js, pdf.js, donorExport.js)
  db/           connection.js schema.sql migrate.js repositories/*.js seed.js
  aws/          s3Client.js presign.js storage.js          (bloque 2)
  middleware/   errorHandler.js rateLimit.js security.js   (helmet, CORS, límite 100 kB)
frontend/src/
  pages/        una por ruta
  components/    SkipLink StatusRegion ErrorSummary Modal DataTable BarChart FormField Layout LegalFooter
  hooks/        useStatus useFocusHeading useApi useForm
  api/          cliente fetch con timeout de 10 s
  lib/          money.js dates.js nif.js irpf.js          (irpf.js: simulador, bloque 3)
```

### Módulos clave

| Módulo | Responsabilidad | Req. |
|---|---|---|
| `services/nif.js` | Normaliza y valida DNI/NIE/CIF; devuelve tipo y naturaleza | 2 |
| `services/money.js`, `dates.js` | Parseo y formato es-ES, céntimos, fecha de hoy en Europe/Madrid | 6, 8 |
| `services/certificateRef.js` | Asigna o recupera `CERT-AAAA-NNNNNN` de forma atómica | 9.11-9.19 |
| `services/certificateContent.js` | Construye el modelo de vista del certificado (lo usan la Interfaz y el PDF) | 9, 18, 19.1 |
| `services/token.js` | Token público `crypto.randomBytes(32).toString('base64url')` (256 bits, 43 caracteres) | 29.3 |
| `services/publicDonation.js` | Alta pública en una sola transacción: donante + donación pendiente (`status = 'pending'`) con `public_token`; no emite certificado ni asigna referencia | 29.2 |
| `services/certificateIssue.js` | Emite el certificado individual (`PAYMENT_PENDING` si la donación está pendiente, antes de asignar referencia) y resuelve el token público: `pending` o `issued` | 9.20, 29.4, 29.10 |
| `services/dashboard.js` | Totales y agregados del panel, en céntimos | 30 |
| `middleware/errorHandler.js` | Cuerpo de error común; 500 genérico sin trazas ni datos personales | 12, 13.7 |
| `middleware/rateLimit.js` | 10 peticiones/min por IP en rutas públicas; no registra la IP | 29.7 |
| `db/seed.js` | Datos ficticios idempotentes, cabecera que lo declara | 11 |
| `frontend/lib/money.js`, `dates.js` | `parseEurToCents`, `formatCents`, `isoToEs`, `esToIso` | 6.9, 8 |

Seguridad transversal: `helmet()` en todas las respuestas, CORS solo a `FRONTEND_ORIGIN` (el arranque falla si falta), `express.json({ limit: '100kb' })`, y el logger solo escribe método, ruta sin parámetros y estado (sin NIF, nombres, IP, URL prefirmadas ni credenciales).

## Components and Interfaces

### Formato de error y códigos

Todas las respuestas de error: `{ "error": { "code": "MAYUSCULAS_GUION_BAJO", "message": "Texto en español" } }`. En validaciones con varios campos se añade `error.fields: [{ field, message }]` para que la Interfaz enlace cada campo en el `ErrorSummary`.

| Código | HTTP | Cuándo |
|---|---|---|
| `INVALID_NIF` | 400 | NIF no supera el validador |
| `POLICY_ACK_REQUIRED` | 400 | Falta `policyAck === true` |
| `INVALID_DATE` / `INVALID_AMOUNT` / `INVALID_PAYMENT_METHOD` | 400 | Validación de donación |
| `VALIDATION_ERROR` | 400 | Otros campos (longitudes, código postal, correo, teléfono) |
| `DONOR_NOT_FOUND` / `DONATION_NOT_FOUND` / `CERTIFICATE_NOT_FOUND` | 404 | Recurso inexistente (token mal formado incluido) |
| `NOT_FOUND`, `INVALID_JSON`, `PAYLOAD_TOO_LARGE` | 404, 400, 413 | Ruta inexistente, JSON inválido, cuerpo > 100 kB |
| `DONOR_ALREADY_REGISTERED` | 409 | NIF repetido en alta pública (mensaje genérico) |
| `DUPLICATE_NIF` | 409 | NIF repetido en gestión |
| `ENTITY_NOT_ELIGIBLE` | 409 | Entidad sin acogida a la Ley 49/2002 |
| `PAYMENT_PENDING` | 409 | Certificado de gestión solicitado para una donación pendiente de cobro (no consume número) |
| `RATE_LIMITED` | 429 | Más de 10 peticiones/min por IP (con `Retry-After`) |
| `STORAGE_UNAVAILABLE` | 503 | Credenciales AWS ausentes o caducadas (bloque 2) |
| `INTERNAL_ERROR` | 500 | Error no previsto; mensaje genérico |

### API REST (`/api`, JSON UTF-8)

| Método y ruta | Qué hace | Errores | Req. |
|---|---|---|---|
| `GET /entity` · `PUT /entity` | Lee o guarda la ficha (8 campos); NIF normalizado | 400 `INVALID_NIF`/`VALIDATION_ERROR`, 500 | 1, 28.4-28.5 |
| `GET /donors` | Listado ordenado es-ES, NIF enmascarado, nº de donaciones | | 3.8-3.10 |
| `POST /donors` | Alta con `policyAck`; fecha y versión de política las pone el servidor; descarta campos extra | 400, 409 `DUPLICATE_NIF` | 3, 5 |
| `GET/PUT/DELETE /donors/:id` | Ficha con NIF completo, edición, baja en cascada (204) | 404 `DONOR_NOT_FOUND` | 3.9, 4 |
| `GET/POST /donations` · `?year=` | Listado (fecha desc, alta desc; incluye `status`) y alta (nace `paid`) | 400 códigos de donación, 404 `DONOR_NOT_FOUND` | 6, 7 |
| `GET/PUT/DELETE /donations/:id` | Consulta, edición (200), baja (204) | 404 `DONATION_NOT_FOUND` | 7 |
| `POST /donations/:id/collect` | Marca la donación como cobrada (`status = 'paid'`, idempotente); 200 con la donación | 404 `DONATION_NOT_FOUND` | 29.11, 29.13 |
| `GET /donations/:id/certificate` | Certificado individual de una donación cobrada; asigna referencia la primera vez | 404, 409 `PAYMENT_PENDING`/`ENTITY_NOT_ELIGIBLE`, 422 `ENTITY_INCOMPLETE` | 9, 10 |
| `GET /public/entity` | Datos públicos de la entidad y `policyVersion`, sin datos personales | | 28 |
| `POST /public/donations` | Donante + donación pendiente (fecha de hoy Europe/Madrid, `status = 'pending'`, `public_token`) en una transacción; 201 con `{ status: 'pending', token }`, sin referencia ni certificado | 400, 409 `DONOR_ALREADY_REGISTERED`/`ENTITY_NOT_ELIGIBLE`, 429 | 29 |
| `GET /public/certificates/:token` | Donación pendiente: 200 `{ status: 'pending', donations: [{ date, dateEs, amountEs }] }` sin datos personales. Donación cobrada: 200 `{ status: 'issued', ...certificado }`, asignando la referencia la primera vez | 404 `CERTIFICATE_NOT_FOUND` (token inexistente o mal formado), 409 `ENTITY_NOT_ELIGIBLE`, 422 `ENTITY_INCOMPLETE`, 429 | 29.4-29.5, 29.10 |
| `GET /dashboard?year=` | Totales, por Ejercicio, por mes, por forma de pago, últimas 5; solo donaciones cobradas (`status = 'paid'`) | 400 | 30 |
| *Bloque 2* `GET /donors/:id/history` | Donaciones, totales por Ejercicio y acumulado | 404 | 21 |
| *Bloque 2* `GET /donors/:id/annual-certificate?year=` | Certificado anual (misma referencia en reemisiones) | 400, 404, 409 | 18 |
| *Bloque 2* `GET /donors/:id/export` | JSON de datos del donante (RGPD) | 404 | 22 |
| *Bloque 2* `POST /certificates/:ref/pdf` · `GET /certificates/:ref/pdf-url` | Genera y sube el PDF o renueva la URL de 300 s | 503 `STORAGE_UNAVAILABLE`, 500 | 19 |
| *Bloque 3* `GET /model182.csv?year=` | CSV UTF-8 con BOM | 400 | 24 |

Reglas de las rutas públicas: el `rateLimit` se aplica a `POST /public/donations` y `GET /public/certificates/:token`; el token se valida con `^[A-Za-z0-9_-]{43}$` antes de consultar la BD; el cuerpo del alta pública no acepta `date` (se ignora). Un token con formato inválido o inexistente da siempre el mismo 404 genérico. Las rutas de gestión (`/donations/:id/collect`) no llevan `rateLimit`.

Ciclo de vida de una donación pública: `POST /public/donations` (`pending`, sin certificado) → la ONG pulsa "Marcar como cobrada" (`POST /donations/:id/collect`, `paid`) → la primera consulta del certificado (por token o por `/donations/:id/certificate`) asigna `CERT-AAAA-NNNNNN` y las siguientes devuelven la misma. El panel (30), y el CSV del modelo 182 (24) filtran `status = 'paid'`. El simulador (23) no usa la API ni consulta donaciones.

### Servicios con algoritmo (pseudocódigo imprescindible)

**Validador NIF** (`nif.js`, Req. 2). Función pura, nunca lanza.

```
normalize(s): typeof s==='string' && s.length<=30 ? s.toUpperCase().replace(/[\s-]/g,'') : null
validate(raw):
  n = normalize(raw); si null/'' -> {valid:false, reason:'EMPTY'|'CHARS'}
  si n.length!=9 -> 'CHARS'
  LETRAS = "TRWAGMYFPDXBNJZSQVHLCKE"
  DNI  /^\d{8}[A-Z]$/    : LETRAS[int(n[0..7]) % 23] == n[8]
  NIE  /^[XYZ]\d{7}[A-Z]$/: num = "XYZ".indexOf(n[0]) + n[1..7]; LETRAS[int(num) % 23] == n[8]
  CIF  /^[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J]$/:
       suma = Σ dígitos pos. 2,4,6 + Σ cifras(2*d) pos. 1,3,5,7
       ctrl = (10 - suma%10) % 10 ; letra = "JABCDEFGHI"[ctrl]
       exige letra si n[0] en NPQRSW, dígito si en ABEH, cualquiera en el resto
  otro formato -> 'FORMAT'; control mal -> 'CONTROL'
  ok -> {valid:true, normalized:n, type, nature: type=='CIF' ? 'jurídica' : 'física'}
```

**Referencia correlativa** (`certificateRef.js`, Req. 9.11-9.19). Una sola transacción:

```
getOrAssign(kind, key /* donationId | {donorId,year} */, year):
  db.transaction(() => {
    row = SELECT reference FROM certificates WHERE <clave del certificado>
    if row: return row.reference                       // reemisión: no consume número
    n = INSERT INTO certificate_counters(year,last_number) VALUES(?,1)
        ON CONFLICT(year) DO UPDATE SET last_number = last_number + 1
        RETURNING last_number
    ref = `CERT-${year}-${String(n).padStart(6,'0')}`
    INSERT INTO certificates(reference, kind, donation_id|donor_id, year, ...) VALUES(...)
    return ref
  })()          // si algo falla, la transacción revierte y el contador no avanza
```

El contador solo crece: al borrar un donante o una donación se elimina la fila de `certificates` (cascada) pero `certificate_counters` conserva el último número, que no vuelve a asignarse (Req. 9.19). Los certificados que no se pueden mostrar (entidad no acogida, incompleta, donación inexistente, año sin donaciones) se validan **antes** de llamar a `getOrAssign` (Req. 9.17).

**Deducción IRPF** (`frontend/src/lib/irpf.js`, bloque 3, Req. 23). Función pura solo de frontend, sin endpoint. Aritmética entera con medio hacia arriba: `pct(x,p) = floor((x*p + 50)/100)`. `SimulatorPage` convierte el importe con `parseEurToCents` (de 1 a 100.000.000 céntimos), llama a `calcDeduction` y anuncia el total con `useStatus().announce`; la casilla "Soy donante recurrente" la marca la persona usuaria.

```
calcDeduction(baseCents, recurrent):
  firstBase = min(baseCents, 25000) ; restBase = max(baseCents - 25000, 0)
  restPercent = recurrent ? 45 : 40
  first = pct(firstBase, 80) ; rest = pct(restBase, restPercent)
  total = first + rest
  effectivePercent = baseCents > 0 ? round(total / baseCents * 10000) / 100 : 0
  devuelve { baseCents, firstBaseCents, firstCents, restBaseCents, restPercent, restCents, totalCents, effectivePercent }
```

Ampliación futura (no implementada ni vigente): `GET /api/donors/:id/irpf?year=&taxableBase=` con `services/irpf.js`; cálculo por donante y ejercicio con solo donaciones cobradas; `isRecurrent(totals)` (tres ejercicios, todos mayores que 0 y no decrecientes) para detectar la recurrencia; límite del 10 % de la base liquidable (`min(base, pct(taxableBase, 10))`); y aviso para ejercicios anteriores a 2024. `isRecurrent` también lo necesitará el Exportador_182 (Req. 24.3).

### Bloque 2: PDF en S3 privado y script del bucket (Req. 19, 20)

| Elemento | Diseño |
|---|---|
| Bucket `certificados-donaciones-<sufijo>` (us-east-1) | Block Public Access en las 4 opciones, cifrado SSE-S3 (AES256), versionado, y política que deniega `s3:*` si `aws:SecureTransport = false` sobre el bucket y sus objetos |
| `scripts/aws/create-bucket.ps1` y `.sh` | Idempotentes: validan el sufijo (`^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$`), usan `aws s3api create-bucket` (sin `LocationConstraint` en us-east-1), `put-public-access-block`, `put-bucket-encryption`, `put-bucket-versioning` y `put-bucket-policy`. Leen credenciales del entorno, no imprimen secretos, terminan con error claro si el nombre es de otra cuenta. No crean IAM |
| `aws/s3Client.js` | `S3Client` con `AWS_REGION=us-east-1`; credenciales de `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` y `AWS_SESSION_TOKEN`; bucket en `S3_BUCKET`. Se crea la primera vez que se usa, para que el núcleo arranque sin AWS |
| `aws/storage.js` | `putPdf(key, buffer)`, `presign(key, referencia)` con `getSignedUrl(..., { expiresIn: 300 })` y `ResponseContentDisposition` con nombre `CERT-AAAA-NNNNNN.pdf`, y `deleteAllVersions(keys)` (`ListObjectVersions` + `DeleteObjects`) |
| Clave del objeto | `certificados/<uuid>.pdf` guardada en `certificates.pdf_key`; sin datos personales. Un certificado tiene una clave estable; regenerar un PDF cambiado crea otra versión del mismo objeto |
| Errores | Credenciales ausentes o `ExpiredToken`/`InvalidAccessKeyId`: 503 `STORAGE_UNAVAILABLE` ("renueva las credenciales del Learner Lab") sin tocar la BD. Fallo de subida: 502 con mensaje reintentable. Fallo de generación: 500 sin subir nada |
| Caducidad de la URL | La Interfaz ofrece "Obtener nueva URL"; `GET .../pdf-url` firma de nuevo sin regenerar ni subir |
| Baja de donante | Se leen los `pdf_key` (individuales por donación y anuales), se llama a `deleteAllVersions`; si falla, se aborta y el donante se conserva (Req. 19.12) |

**Opcional (Req. 25):** `scripts/aws/network.yaml` crea VPC, subred privada sin rutas a IGW ni NAT, EC2 `t3.micro` con `LabInstanceProfile` por nombre, Gateway Endpoint de S3 en la tabla de rutas y política del bucket que añade denegación si `aws:SourceVpce` es distinto del endpoint, conservando la denegación sin HTTPS. No crea NAT Gateway ni IAM. Se valida con `cfn-lint` y con un test de plantilla (sin PBT).

### Bloque 3: contraste con fuentes oficiales (Req. 23, 24.9)

Consulta realizada el 15/12/2026.

| Regla | Fuente | Resultado |
|---|---|---|
| 80 % de los primeros 250 EUR, 40 % del resto y 45 % por reiteración | [AEAT, Manual práctico Renta 2025, Parte 1, "Porcentajes de deducción"](https://sede.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-practicos/irpf-2025/c16-deducciones-generales-cuota/deducciones-donativos-otras-aportaciones/donativos-realizados-entidades-incluidas/general-donativos-donaciones-entidades-beneficiarias-mecenazgo/porcentajes-deduccion.html) (art. 19 Ley 49/2002) | Confirmado. Coincide con Req. 23.4-23.6 |
| Recurrencia: donativos a la misma entidad en los dos ejercicios anteriores, y el importe del ejercicio y del anterior igual o superior al del inmediato anterior (3 ejercicios consecutivos desde 2024; antes eran 4) | Misma fuente, apartado "Tipo incrementado por reiteración" | Confirmado. El simulador no la calcula: la persona usuaria la declara con una casilla (Req. 23.2). La detección automática queda como ampliación futura del Req. 23 y es la regla del Req. 24.3 |
| El 45 % se aplica solo a la base que excede de 250 EUR | Misma fuente | Confirmado. El tramo hasta 250 EUR sigue al 80 % |
| Límite del 10 % de la base liquidable | Art. 69 de la Ley del IRPF | **No re-contrastado en esta consulta.** Fuera de esta versión del simulador (ampliación futura del Req. 23); verificar la fuente antes de implementarlo |

Matiz: las reglas implementadas son las vigentes desde 2024. El simulador implementado no pide Ejercicio y muestra siempre el aviso "Estimación orientativa con las reglas vigentes desde 2024" (Req. 23.9). El aviso específico para Ejercicios anteriores a 2024 queda como ampliación futura del Req. 23.

**Columnas del CSV frente al diseño de registro del modelo 182.** No se pudo leer en esta consulta el PDF oficial del diseño de registro ([182.pdf, AEAT](https://sede.agenciatributaria.gob.es/static_files/Sede/Disenyo_registro/ant_100_199/archivos/182.pdf), versión 2021, binario). Las diferencias siguientes se basan en la [página de ayuda de presentación por fichero](https://sede.agenciatributaria.gob.es/Sede/ayuda/consultas-informaticas/declaraciones-informativas-ayuda-tecnica/modelos-181-189/modelo-182-fichero.html) y en un resumen de terceros sobre el campo de recurrencia (valor 1 si hay recurrencia, 2 si no). Queda como **tarea previa a implementar el Exportador_182**: abrir el PDF vigente y completar la tabla.

| Columna del CSV (Req. 24.2) | Diseño oficial | Diferencia que se mantiene |
|---|---|---|
| Ejercicio, NIF, Código_de_Provincia | Campos equivalentes | Ninguna prevista |
| Apellidos y nombre / razón social | Un campo alfanumérico en mayúsculas, sin acentos, ISO-8859-1 | El CSV conserva mayúsculas/minúsculas y acentos |
| Naturaleza_Jurídica ("física"/"jurídica") | Valor codificado (por verificar) | El CSV usa texto legible |
| Importe total | Campo numérico de posiciones fijas (por verificar) | El CSV usa coma decimal y `;` |
| Porcentaje de deducción | Porcentaje aplicable según el diseño (por verificar) | El CSV muestra el porcentaje efectivo con la fórmula del simulador (`calcDeduction`, que la API deberá reimplementar al hacer el 182) y queda vacío para personas jurídicas |
| Recurrencia "Sí"/"No" | 1 / 2 | El CSV usa Sí/No; la equivalencia es Sí=1 y No=2 |
| Clave de donativo, especie, revocación, bienes | Campos obligatorios en el fichero oficial | No se exportan (solo dinero; fuera de alcance) |

El CSV es un fichero de apoyo y no se presenta ante la AEAT (Req. 24.8). El formato (UTF-8 con BOM, `;`) se mantiene por usabilidad en hojas de cálculo.

### Frontend

| Ruta | Página | Acceso | Req. |
|---|---|---|---|
| `/` | Página pública: logo SVG ficticio, misión, contacto, enlace "Donar" | Público | 28 |
| `/donar` | Formulario público de donación con pago simulado; la confirmación indica "pendiente de cobro" y ofrece el enlace "Ver mi certificado" | Público | 29.1-29.3 |
| `/certificado/:token` | Aviso de donación pendiente de cobro (`status: 'pending'`) o certificado individual con botón de imprimir (`status: 'issued'`) | Público | 29.4, 29.10, 10 |
| `/aviso-legal`, `/privacidad` | Textos legales (borrador orientativo generado con Kiro) | Público | 14 |
| `/entidad` | Ficha de la entidad | Gestión | 1, 28.4 |
| `/donantes`, `/donantes/nuevo`, `/donantes/:id` | Listado con búsqueda, alta, ficha con edición y baja | Gestión | 3-5 |
| `/donaciones`, `/donaciones/nueva` | Listado con filtro por Ejercicio, columna "Estado" ("Pendiente de cobro" / "Cobrada"), botón "Marcar como cobrada la donación de {nombre}" en las pendientes, alta y edición | Gestión | 6, 7, 29.11-29.12 |
| `/certificados/:donationId` | Certificado individual de gestión | Gestión | 9, 10 |
| `/panel` | Panel de impacto | Gestión | 30 |
| *B2* `/certificados/anual/:donorId/:year` | Certificado anual | Gestión | 18 |
| *B3* `/simulador` | Simulador de deducción en el IRPF (`SimulatorPage`, enlazada en la navegación): importe y casilla "Soy donante recurrente", cálculo en el navegador con `lib/irpf.js`, tabla de tramos, porcentaje efectivo y aviso orientativo | Gestión | 23 |
| *B3* `/modelo-182` | Exportación CSV | Gestión | 24 |

Componentes transversales de accesibilidad (WCAG 2.1 AA, steering `accesibilidad.md`):

| Componente / hook | Comportamiento |
|---|---|
| `Layout` | `<header>`, `<nav aria-label>`, `<main id="contenido">`, `<footer>` con `LegalFooter` (enlaces a `/aviso-legal` y `/privacidad` en todas las páginas, incluida la 404); `useFocusHeading` actualiza `document.title` y enfoca el `<h1>` al navegar |
| `SkipLink` | Primer elemento enfocable, "Saltar al contenido" |
| `StatusRegion` | `aria-live="polite"` único; `useStatus().announce(msg)` sin mover el foco |
| `FormField` + `ErrorSummary` | `label for`, "obligatorio" en texto, `aria-invalid`, `aria-describedby`, mensaje que empieza por "Error"; el resumen se enfoca al enviar, lista enlaces a cada campo y desaparece al corregir todo |
| `Modal` | Trampa de foco, Escape cierra, devuelve el foco al disparador (o al `<h1>` si el disparador ya no existe), foco inicial en "Cancelar" |
| `DataTable` | `<caption>`, `<th scope>`; a menos de 640 px apila filas como tarjetas con el nombre de columna en cada valor |
| `BarChart` | Título, tabla equivalente, valor en texto en cada barra, contraste 3:1, sin depender del color; se adapta a 320 px |

Otras decisiones de interfaz:

- `lib/money.js`: `parseEurToCents("1.234,56") = 123456` con expresión `^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$`, aritmética con enteros, sin `parseFloat`; `formatCents(123456) = "1.234,56 EUR"`. `lib/dates.js`: `isoToEs`/`esToIso` por manipulación de texto, sin `Date`.
- Formulario de donante: casilla sin marcar con la etiqueta exacta "He leído la política de privacidad" + "obligatorio"; la capa informativa (responsable, finalidad, base jurídica de obligación legal, derechos, enlace a `/privacidad`) va justo antes del botón; la casilla no se conserva tras un error. Tipo de campos (nombre y apellidos o razón social) según la naturaleza del NIF al salir del campo. Sin `localStorage`, `sessionStorage` ni cookies; no hay banner.
- `/privacidad` muestra la `policyVersion` que devuelve `GET /public/entity`, los datos ficticios del responsable, plazo de conservación en años, destinatarios (AEAT y proveedor de S3), derechos, plazo de un mes, reclamación ante la AEPD, base jurídica art. 6.1.c RGPD y la nota de que supresión y oposición pueden limitarse por la obligación legal.
- `@media print` del certificado: oculta cabecera, navegación, `SkipLink`, pie, `StatusRegion` y botones; serif de 11-12 pt, negro sobre blanco, márgenes de 2 cm (`@page`), `break-inside: avoid` en el bloque legal, `thead { display: table-header-group }` y `tr { break-inside: avoid }` para el certificado anual; espacio de firma de al menos 3 cm.
- Peticiones con `AbortController` a 10 s; indicador "Cargando…" si tarda más de 1 s, anunciado en `StatusRegion`.


## Data Models

SQLite (`db/schema.sql`), `PRAGMA foreign_keys = ON`, `PRAGMA journal_mode = WAL`. Todas las consultas con parámetros enlazados. Se crea el esquema si `data/app.db` no existe (Req. 11.7).

| Tabla | Columnas y restricciones |
|---|---|
| `entity` | `id INTEGER PK CHECK(id=1)` (fila única), `name`, `nif`, `address`, `purpose` (destino de las donaciones), `regime_49_2002 INTEGER CHECK IN (0,1)`, `mission`, `contact_email`, `contact_phone`, `updated_at` |
| `donors` | `id INTEGER PK`, `first_name`, `last_name` (nulos si persona jurídica), `company_name` (nulo si física), `nif TEXT NOT NULL UNIQUE` (normalizado), `nature CHECK IN ('física','jurídica')`, `address`, `postal_code CHECK(length=5 AND GLOB '[0-9]*')`, `municipality`, `policy_ack INTEGER NOT NULL CHECK(policy_ack=1)`, `policy_ack_at TEXT NOT NULL` (ISO 8601 UTC), `policy_version TEXT NOT NULL`, `created_at`. Sin teléfono, correo ni fecha de nacimiento (minimización) |
| `donations` | `id INTEGER PK`, `donor_id NOT NULL REFERENCES donors(id) ON DELETE CASCADE`, `donated_on TEXT NOT NULL` (aaaa-mm-dd), `amount_cents INTEGER NOT NULL CHECK(amount_cents BETWEEN 1 AND 100000000)`, `payment_method CHECK IN ('transferencia','tarjeta','domiciliacion','efectivo','bizum')`, `status TEXT NOT NULL DEFAULT 'paid' CHECK IN ('pending','paid')` (las de gestión nacen `paid`; las públicas, `pending`), `public_token TEXT` (solo alta pública; índice único parcial `ux_donations_token` donde no es nulo), `created_at`. Índices en `donor_id` y `donated_on` |
| `certificate_counters` | `year INTEGER PK`, `last_number INTEGER NOT NULL` |
| `certificates` | `id INTEGER PK`, `reference TEXT NOT NULL UNIQUE`, `kind CHECK IN ('individual','annual')`, `year INTEGER NOT NULL`, `donation_id REFERENCES donations(id) ON DELETE CASCADE`, `donor_id REFERENCES donors(id) ON DELETE CASCADE`, `public_token TEXT UNIQUE` (sin uso en el flujo público: el token vive en `donations.public_token`; la columna se conserva solo por compatibilidad con bases ya creadas), `pdf_key TEXT` (bloque 2), `issued_at`. `CHECK` que exige `donation_id` para `individual` y `donor_id` para `annual`. Índices únicos parciales: `(donation_id)` y `(donor_id, year)` |

Notas de modelo:

- La Referencia no contiene datos personales ni deriva de ids. El token es independiente de ella y existe desde el alta, antes de que haya referencia.
- `db/migrate.js` añade `status` y `public_token` a `donations` en bases creadas antes del cambio (las filas existentes quedan `paid`) y crea el índice único del token.
- Solo `status = 'paid'` entra en panel y modelo 182 (el simulador implementado no lee donaciones); el número de donantes del panel es `COUNT(DISTINCT donor_id)` sobre donaciones cobradas.
- `DELETE FROM donors WHERE id=?` borra en cascada donaciones y certificados en una operación (Req. 4.4). Antes, en el bloque 2, se leen los `pdf_key` para borrarlos de S3; si S3 falla se aborta y el donante se conserva (Req. 19.12).
- Lectura de cifras: el servicio devuelve `amountCents` y `date` ISO; la Interfaz formatea.
- Seed (`db/seed.js`): 10 donantes (con al menos un DNI, un NIE y dos CIF, según el Req. 11.4), unas 50 donaciones en tres Ejercicios, transacción única y `INSERT ... ON CONFLICT DO NOTHING` por NIF para ser idempotente; solo imprime recuentos y NIF enmascarados. Cabecera: "Todos los datos son ficticios".


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

La prueba basada en propiedades se aplica solo a la lógica pura (validador, formatos, certificado, referencia, agregados, simulador, CSV, token). La Interfaz, la infraestructura (S3, CloudFormation) y el CRUD simple usan pruebas de ejemplo, axe-core e integración.

### Property 1: NIF válido aceptado y normalización estable
*Para todo* NIF válido generado (DNI, NIE o CIF) y *para toda* variación de mayúsculas, espacios y guiones, `validate` devuelve válido con el mismo `normalized`, tipo y naturaleza (física para DNI/NIE, jurídica para CIF), y `normalize(normalize(x)) = normalize(x)`.
**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.7, 2.8, 2.10**

### Property 2: NIF con control alterado rechazado y sin excepciones
*Para todo* NIF generado con formato correcto pero dígito o letra de control distinto del correcto, `validate` devuelve inválido con el motivo "control"; *para todo* valor de entrada (incluidos no cadenas y cadenas de más de 30 caracteres) `validate` no lanza excepciones y el motivo no contiene el NIF completo.
**Validates: Requirements 2.5, 2.6, 2.9**

### Property 3: Ida y vuelta de importes
*Para todo* entero `c` entre 1 y 100.000.000, `parseEurToCents(formatCents(c))` devuelve `c`; y *para todo* texto con coma decimal de 0 a 2 decimales y puntos de millares opcionales, la conversión es exacta (`19,99` da 1999).
**Validates: Requirements 8.5, 8.7, 6.9**

### Property 4: Ida y vuelta de fechas
*Para toda* fecha ISO válida entre 1900-01-01 y 2100-12-31, `esToIso(isoToEs(d))` devuelve `d`, y `isoToEs` produce `dd/mm/aaaa` con ceros a la izquierda.
**Validates: Requirements 8.2, 8.6**

### Property 5: Validación de donaciones
*Para toda* entrada, `validateDonation` acepta si y solo si la fecha es de calendario y no posterior a hoy (Europe/Madrid), el importe es un entero entre 1 y 100.000.000 y la forma de pago es una de las cinco admitidas; en otro caso devuelve `INVALID_DATE`, `INVALID_AMOUNT` o `INVALID_PAYMENT_METHOD` según el campo.
**Validates: Requirements 6.4, 6.5, 6.6, 8.9, 12.3**

### Property 6: Alta de donante sin reconocimiento de lectura
*Para todo* valor de `policyAck` distinto del booleano `true`, el alta (gestión y pública) responde `POLICY_ACK_REQUIRED` y no se guarda ningún dato ni se consume número de referencia.
**Validates: Requirements 3.11, 5.4, 29.9**

### Property 7: Contenido del certificado individual
*Para toda* combinación de entidad, donante y donación ficticios, el modelo de vista del certificado contiene el NIF completo y los tres campos del domicilio del donante, la denominación, el NIF y el domicilio de la entidad, la mención del título III de la Ley 49/2002, la fecha `dd/mm/aaaa`, el importe en formato es-ES, el destino sin modificar, la mención de irrevocabilidad y una referencia `CERT-AAAA-NNNNNN`.
**Validates: Requirements 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.11**

### Property 8: Unicidad y correlatividad de la referencia
*Para toda* secuencia de solicitudes de certificados (individuales y anuales, con repeticiones y en cualquier orden), las referencias de cada Ejercicio son únicas y sus números forman la secuencia 1..N sin huecos.
**Validates: Requirements 9.14, 9.16, 9.18**

### Property 9: Reemisión estable y número no reutilizable
*Para todo* certificado ya emitido, solicitarlo de nuevo devuelve la misma referencia sin avanzar el contador, aunque cambien sus donaciones; y *para toda* secuencia con borrados de donaciones o donantes, un número ya consumido no se vuelve a asignar.
**Validates: Requirements 9.15, 9.19, 18.1, 18.9**

### Property 10: Certificado anual, histórico y panel suman sin diferencias
*Para todo* conjunto de donaciones: (a) el total del certificado anual es la suma exacta en céntimos de las donaciones listadas, ordenadas por fecha ascendente; (b) el total acumulado del histórico es igual a la suma de los totales por Ejercicio y a la suma de todas las donaciones; (c) en el panel, la suma de los 12 meses de un Ejercicio es su total, y las sumas por forma de pago y por Ejercicio son iguales al total recaudado; la donación media es el total entre el número de donaciones, redondeado al céntimo; el panel solo cuenta donaciones cobradas.
**Validates: Requirements 18.3, 18.4, 21.5, 30.1, 30.2, 30.6**

### Property 11: NIF enmascarado
*Para todo* NIF normalizado de 9 caracteres, `maskNif` devuelve los 5 primeros caracteres, `***` y el último, y no contiene el NIF completo.
**Validates: Requirements 3.8, 30.4**

### Property 12: Recurrencia
*Ampliación futura, con el Exportador_182; el simulador implementado no la calcula.* *Para toda* terna de totales anuales `(t0, t1, t2)`, `isRecurrent` es verdadero si y solo si los tres son mayores que 0 y `t0 <= t1 <= t2`.
**Validates: Requirements 24.3**

### Property 13: Invariantes de la deducción
*Para toda* base `b >= 0` en céntimos y para cada valor de `recurrent`, `calcDeduction(b, recurrent)` cumple `0 <= totalCents <= b`; es monótona no decreciente en `b` con `recurrent` fijo; si `b <= 25.000` vale `pct(b, 80)` con independencia de `recurrent`; con `recurrent = true` es mayor o igual que con `false`; y `totalCents` es la suma de los dos tramos ya redondeados. Se comprueba con ejemplos y un barrido de importes en `frontend/src/test/irpf.test.js`.
**Validates: Requirements 23.4, 23.5, 23.6, 23.7, 23.12, 23.13, 23.14, 23.15, 27.2**

### Property 14: Límite del 10 % de la base liquidable
*Ampliación futura; sin criterio vigente en el Req. 23.* *Para toda* base de deducción `b` y base liquidable `L > 0`, la base limitada es `min(b, pct(L, 10))` y no supera `b`.
**Validates: Ampliación futura del Requisito 23 (no vigente)**

### Property 15: Ida y vuelta del JSON de exportación del donante
*Para todo* donante ficticio con donaciones, `JSON.parse(JSON.stringify(export))` es igual al objeto original, con importes enteros y donaciones en el mismo orden.
**Validates: Requirements 22.1, 22.2**

### Property 16: Token público
*Para todo* lote de tokens generados, cada uno decodifica a al menos 16 bytes (43 caracteres base64url) y no hay duplicados; *para toda* cadena arbitraria que no sea un token existente, `GET /public/certificates/:token` responde 404 `CERTIFICATE_NOT_FOUND` sin datos del donante; y *para todo* token de una donación pendiente la respuesta es `status: 'pending'` sin datos personales y sin avanzar el contador de referencias.
**Validates: Requirements 29.3, 29.5, 29.10, 27.1**

### Property 17: CSV del modelo 182 correcto y seguro
*Para todo* conjunto de donantes y donaciones de un Ejercicio, al parsear el CSV generado: hay una fila por donante con donaciones, ordenadas por NIF; la suma de la columna de importe en céntimos es igual a la suma de las donaciones del Ejercicio; ningún campo de texto empieza por `=`, `+`, `-`, `@`, tabulador ni retorno de carro, y los campos con `;`, comillas o saltos de línea hacen ida y vuelta.
**Validates: Requirements 24.1, 24.4, 24.5, 24.7**

## Error Handling

| Situación | Respuesta de la API | Respuesta de la Interfaz |
|---|---|---|
| Validación (campo) | 400 con código del campo y `error.fields` | `ErrorSummary` enfocado, `aria-invalid`, valores conservados, anuncio en `StatusRegion` |
| Recurso inexistente | 404 con código específico, mensaje en español | Mensaje con enlace al listado o a `/` |
| Conflicto (NIF repetido, entidad no acogida) | 409; en la zona pública mensajes genéricos sin revelar datos | Mensaje anunciado; en `/donar` se conserva el formulario salvo la casilla |
| Donación pendiente de cobro | Certificado de gestión: 409 `PAYMENT_PENDING`, sin consumir número. Token público: 200 `{ status: 'pending' }` sin datos personales | Listado: botón de cobro en lugar del enlace al certificado. `/certificado/:token`: aviso "pendiente de cobro" |
| Entidad incompleta o no acogida (certificado) | 422 `ENTITY_INCOMPLETE` o 409 `ENTITY_NOT_ELIGIBLE` antes de asignar referencia | Lista de datos que faltan y enlace a `/entidad`; sin controles de imprimir |
| JSON inválido, tipo incorrecto, cuerpo > 100 kB | 400 / 415 / 413 con el cuerpo común | Mensaje genérico reintentable |
| Límite de peticiones | 429 `RATE_LIMITED` + `Retry-After`, sin registrar la IP | Mensaje con el tiempo de espera |
| Sin respuesta en 10 s | (cliente) `AbortController` | "El servidor no responde", botón "Reintentar", datos conservados |
| Credenciales AWS ausentes o caducadas | 503 `STORAGE_UNAVAILABLE`, sin cambios en BD; el resto de funciones sigue activo | Mensaje que pide renovar credenciales del Learner Lab; certificado en pantalla e impresión siguen disponibles |
| Error interno | 500 `INTERNAL_ERROR` genérico, transacción revertida | "No se pudo guardar, inténtalo de nuevo" |

El `errorHandler` es el único punto que da forma al error; el logger nunca recibe cuerpos de petición.

## Testing Strategy

PBT es adecuado para los módulos puros de arriba (parsers, formateadores, agregados, cálculo de deducción, CSV) y no para la Interfaz, S3 ni CloudFormation.

| Tipo | Herramienta | Alcance |
|---|---|---|
| Propiedades | Vitest + `fast-check`, mínimo 100 casos por propiedad, sin implementar PBT propio | Propiedades 1-17 (la 13 del simulador se comprueba con ejemplos y barrido de importes; la 12 y la 14 son ampliación futura). Cada test lleva el comentario `Feature: donaciones, Property N: <título>` |
| Unitarias y de controlador | Vitest + `supertest` + BD SQLite en memoria | Un caso de éxito y uno de error por controlador; `POLICY_ACK_REQUIRED`; SQL con comillas; cabeceras helmet y CORS; límite de 100 kB; 429 a la petición 11; alta pública atómica con fallo inyectado |
| Componentes | Vitest + React Testing Library + `vitest-axe` | Formularios (resumen de errores, foco), `Modal`, `DataTable`, `BarChart`, certificado con `@media print` por revisión de reglas |
| Accesibilidad | axe-core en cada página | Cero infracciones serias o críticas (Req. 27.6) |
| Integración AWS | `aws-sdk-client-mock` | URL de 300 s, clave opaca, borrado de todas las versiones, `STORAGE_UNAVAILABLE` |
| IaC | `cfn-lint` y comprobaciones de ejemplo | Script del bucket y plantilla de VPC (sin PBT) |
| Rendimiento (humo) | Script con 1.000 donantes y 10.000 donaciones | Respuestas de lectura y panel < 500 ms |
| Manual | Lista del README | Tab y Mayús+Tab, contraste y foco, 320 px y 200 % de zoom, axe, impresión del certificado |

Todos los datos de prueba son ficticios (NIF con formato válido e inventados). Las pruebas usan BD en memoria y no tocan `data/app.db`. El orden de implementación es el de los bloques: validador NIF, formatos, esquema, entidad, donantes, donaciones, referencia y certificado, páginas legales, flujo público, panel y seed; después bloques 2 y 3.

### Trazabilidad requisito a módulo

| Req. | Módulo principal | Pruebas |
|---|---|---|
| 1, 28.4-28.6 | `entity` (controller, repo), `EntityPage` | Controlador; P (formato NIF) |
| 2 | `services/nif.js`, `frontend/lib/nif.js` | P1, P2 |
| 3, 4, 5 | `donors` (controller, repo), `DonorFormPage`, `DonorListPage`, `Modal` | P6, P11, controlador, axe |
| 6, 7, 8 | `donations`, `services/money.js`, `dates.js`, `lib/*` | P3, P4, P5 |
| 9, 10 | `certificateRef.js`, `certificateContent.js`, `CertificatePage` | P7, P8, P9 |
| 11 | `db/seed.js`, `db/migrate.js` | Idempotencia (ejemplo) |
| 12, 13, 26 | `middleware/*`, `.env.example`, `.gitignore` | Controlador, humo |
| 14, 15, 16, 17 | `LegalFooter`, `LegalPages`, componentes de accesibilidad | axe, manual |
| 18, 21, 22 | `certificateContent.js`, `donorExport.js`, `DonorDetailPage` | P9, P10, P15 |
| 19, 20, 25 | `aws/*`, `pdf.js`, `scripts/aws/*` | Mock AWS, `cfn-lint` |
| 23 | `frontend/src/lib/irpf.js`, `SimulatorPage`, ruta `/simulador` | P13 (barrido en `irpf.test.js`), `simulator.test.jsx` (40 %, 45 %, importe inválido, axe) |
| 24 | `services/model182.js`, `Model182Page` | P17 |
| 27 | Todas las pruebas y el README | Ejecución con `vitest --run` |
| 28, 29 | `public.js`, `publicDonation.js`, `certificateIssue.js`, `token.js`, `donationController.collect`, `PublicHome`, `DonatePage`, `CertificateScreen`, `DonationsPage` | P6, P16, controlador (`backend/test/collect.test.js`) |
| 30 | `services/dashboard.js`, `DashboardPage`, `BarChart` | P10 |
