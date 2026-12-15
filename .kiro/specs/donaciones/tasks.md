# Implementation Plan: Donaciones

## Overview

Plan en JavaScript (ES modules): backend Node.js + Express + better-sqlite3 y frontend React + Vite + Tailwind + React Router. Se programa por bloques y el Bloque 1 funciona sin AWS. Cada tarea de nivel superior se puede terminar en unos 10-20 minutos y deja el repositorio funcionando.

## Convenciones (aplican a todas las tareas)

- Tras cada tarea de nivel superior: un commit en Conventional Commits en español (`feat`, `fix`, `docs`, `chore`, `refactor`) y `git push`.
- Antes de cada commit, ejecutar `git diff --cached --name-only` y comprobar que no se suben `.env`, `*.db` ni credenciales.
- Prohibido `git reset --hard` y `git push --force`. Para deshacer, usar `git revert`.
- Archivos de unas 100 líneas como máximo y una responsabilidad por archivo. Si crece, dividir.
- Comentarios breves en español que expliquen el porqué. JSDoc en las funciones exportadas.
- Nombres de código en inglés; textos de UI, mensajes y dominio visible en español (España).
- Solo datos ficticios en seed, tests y demo.
- Cada tarea de API registra sus rutas en `backend/src/routes/index.js`. Cada página nueva se añade al router de `frontend/src/App.jsx`.
- Las pruebas de ejemplo (unitarias y de controlador) son obligatorias. Las pruebas de propiedades (fast-check) y las pruebas axe adicionales son opcionales (`*`).

## Tasks

### BLOQUE 1 — MVP local sin AWS (Requisitos 1-17 y 26-30)

- [x] 1. Estructura del repositorio
  - [x] 1.1 Crear `backend/` y `frontend/` con sus dependencias y scripts
    - `backend/`: `package.json` con `"type": "module"`, Express, better-sqlite3, helmet, cors, vitest, fast-check y supertest. Scripts `dev`, `start`, `test` (`vitest --run`) y `seed`.
    - `frontend/`: Vite + React + Tailwind + React Router, Vitest, React Testing Library y vitest-axe. Scripts `dev`, `build` y `test` (`vitest --run`). Proxy de `/api` al backend en desarrollo.
    - Crear las carpetas `data/` y `scripts/aws/` (con `.gitkeep` si hace falta) y un `package.json` raíz con scripts que lancen ambos proyectos.
    - _Requirements: 27.1, 27.7_
  - [x] 1.2 Mover el briefing y crear el README mínimo
    - `git mv Readme.md docs/briefing.md`. Crear `README.md` mínimo (descripción, cómo arrancar, aviso de datos ficticios) que se amplía en la tarea 16.
    - Comprobar que `.gitignore` excluye `.env`, `.env.*` (salvo `.env.example`), `*.db`, `node_modules` y credenciales de AWS, y que `.env.example` declara todas las variables (`AWS_*` vacías, `AWS_REGION=us-east-1`, `FRONTEND_ORIGIN`, `S3_BUCKET`).
    - _Requirements: 13.1, 13.2_

- [x] 2. Base del backend
  - [x] 2.1 App Express con seguridad base y logger
    - `config.js` (lee variables de entorno; el arranque falla con mensaje claro si falta `FRONTEND_ORIGIN`), `app.js`, `server.js`, `middleware/security.js` (helmet, CORS solo a `FRONTEND_ORIGIN`, `express.json({ limit: '100kb' })`) y `logger.js` (solo método, ruta sin parámetros y estado; sin NIF, nombres, IP, URL prefirmadas ni credenciales).
    - _Requirements: 12.1, 12.7, 13.3, 13.4, 13.5, 13.6, 13.7, 13.10, 13.12_
  - [x] 2.2 `errorHandler` y formato común de error
    - `AppError(code, status, message, fields?)`, middleware 404 JSON bajo `/api`, manejo de JSON inválido (`INVALID_JSON`), cuerpo grande (`PAYLOAD_TOO_LARGE`) y 500 `INTERNAL_ERROR` genérico sin trazas ni datos personales.
    - _Requirements: 12.2, 12.6, 12.7, 12.8, 13.7, 13.12_
  - [x] 2.3 Conexión SQLite y esquema
    - `db/connection.js` (`PRAGMA foreign_keys = ON`, WAL, ruta `data/app.db`, BD en memoria para tests), `db/schema.sql` con las 5 tablas del diseño (`entity`, `donors`, `donations`, `certificate_counters`, `certificates`) y `db/migrate.js` que crea el esquema si no existe sin tocar datos existentes.
    - _Requirements: 11.7, 12.5_
  - [x] 2.4 Pruebas de la base del backend
    - supertest: cabeceras helmet, CORS permitido y denegado, 413 con cuerpo > 100 kB, 400 con JSON inválido, 404 JSON en ruta inexistente y 500 genérico sin detalles.
    - _Requirements: 12.2, 12.6, 12.7, 12.8, 13.4, 13.5, 13.6, 13.12_

- [x] 3. Servicios puros: NIF, importes y fechas
  - [x] 3.1 `services/nif.js` con pruebas
    - `normalize`, `validate` (DNI, NIE, CIF; motivos EMPTY, CHARS, FORMAT, CONTROL; nunca lanza) y `maskNif` (`12345***Z`).
    - Pruebas Vitest: al menos un NIF válido y uno inválido de cada tipo (ficticios).
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.8, 27.1_
  - [x] 3.2 `services/money.js` y `services/dates.js` con pruebas
    - Importes: `parseEurToCents`, `formatCents`, `validateAmount` (1 a 100.000.000 céntimos). Fechas: `isValidIsoDate`, `todayMadrid`, `isoToEs`, `esToIso`, `validateDonationDate` (no futura en Europe/Madrid).
    - Pruebas Vitest: importe con dos decimales, sin decimales, mínimo 0,01 EUR y máximo 1.000.000,00 EUR; fecha inexistente (2025-02-30) y futura.
    - _Requirements: 6.4, 6.5, 6.8, 6.9, 8.1, 8.2, 8.3, 8.4, 8.7, 8.9, 27.1_
  - [x]* 3.3 Pruebas de propiedades del validador de NIF
    - **Property 1: NIF válido aceptado y normalización estable**
    - **Property 2: NIF con control alterado rechazado y sin excepciones**
    - **Validates: Requirements 2.5, 2.6, 2.8, 2.9, 2.10, 27.3**
  - [x]* 3.4 Pruebas de propiedades de importes y fechas
    - **Property 3: Ida y vuelta de importes**
    - **Property 4: Ida y vuelta de fechas**
    - **Validates: Requirements 8.5, 8.6, 8.7, 27.3**

- [x] 4. API de la entidad
  - [x] 4.1 `GET /api/entity` y `PUT /api/entity`
    - Repositorio, validación en el controlador (denominación ≤150, domicilio ≤250, destino ≤500, misión ≤500, correo válido ≤120, teléfono 9-15 dígitos, NIF con `nif.js` guardado normalizado) y rutas. Si no hay ficha, `GET` devuelve los 8 campos vacíos. Un rechazo deja la ficha sin cambios.
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 1.10, 12.3, 28.4, 28.5_
  - [x] 4.2 Pruebas del controlador de entidad
    - Éxito (guardar y releer los 8 campos), NIF inválido, campo vacío, longitud excedida y correo o teléfono inválidos.
    - _Requirements: 1.2, 1.4, 1.5, 1.6, 28.5, 27.1_

- [x] 5. API de donantes
  - [x] 5.1 Validación, alta y listado
    - `POST /api/donors`: exige `policyAck === true` (`POLICY_ACK_REQUIRED`), valida NIF (`INVALID_NIF`), nombre y apellidos o razón social según la naturaleza, domicilio en 3 campos (código postal de 5 dígitos), descarta campos extra, y fija `policy_ack_at` (ISO UTC) y `policy_version` en el servidor. Un NIF repetido responde 409 `DUPLICATE_NIF`.
    - `GET /api/donors`: orden es-ES con `Intl.Collator`, NIF enmascarado y número de donaciones. La búsqueda sin tildes se hace en la Interfaz (tarea 12.2).
    - _Requirements: 3.1, 3.2, 3.5, 3.6, 3.7, 3.8, 3.11, 5.4, 5.5, 5.7, 5.8, 5.9_
  - [x] 5.2 Ficha, edición y baja
    - `GET /api/donors/:id` (NIF completo), `PUT` (misma validación y unicidad, ignorando el propio NIF; sin tocar la aceptación de política) y `DELETE` (204, cascada de donaciones y certificados en una transacción). Id inexistente: 404 `DONOR_NOT_FOUND`.
    - _Requirements: 3.9, 4.1, 4.2, 4.4, 4.5, 4.7_
  - [x] 5.3 Pruebas del controlador de donantes
    - Alta correcta (201 y campos de política), `POLICY_ACK_REQUIRED`, `INVALID_NIF`, 409, 400 con un mensaje por campo, 404, edición, baja en cascada y SQL con comillas tratado como texto.
    - _Requirements: 3.1, 3.5, 3.6, 3.7, 3.11, 4.2, 4.4, 4.5, 12.5, 27.1_
  - [x]* 5.4 Pruebas de propiedades de donantes
    - **Property 6: Alta de donante sin reconocimiento de lectura**
    - **Property 11: NIF enmascarado**
    - **Validates: Requirements 3.8, 3.11, 5.4, 29.9**

- [x] 6. API de donaciones
  - [x] 6.1 Alta y listado
    - `validateDonation` (`INVALID_DATE`, `INVALID_AMOUNT`, `INVALID_PAYMENT_METHOD`, `DONOR_NOT_FOUND` 404), `POST /api/donations` (201) y `GET /api/donations?year=` (fecha desc y alta desc, con nombre del donante).
    - _Requirements: 6.1, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 7.1, 7.2, 12.3_
  - [x] 6.2 Consulta, edición y baja
    - `GET`, `PUT` (200, mismas validaciones, conserva el id) y `DELETE` (204) en `/api/donations/:id`. Id inexistente: 404 `DONATION_NOT_FOUND`.
    - _Requirements: 7.3, 7.4, 7.5, 7.7_
  - [x] 6.3 Pruebas del controlador de donaciones
    - Éxito, cada código de error (fecha, importe, forma de pago, donante), límites de 1 y 100.000.000 céntimos, fecha de hoy válida, edición, baja y filtro por ejercicio.
    - _Requirements: 6.4, 6.5, 6.6, 6.7, 7.2, 7.3, 7.4, 7.5, 27.1_
  - [x]* 6.4 Pruebas de propiedades de validación de donaciones
    - **Property 5: Validación de donaciones**
    - **Validates: Requirements 6.4, 6.5, 6.6, 8.9, 12.3**

- [x] 7. Referencia correlativa y certificado individual
  - [x] 7.1 `services/certificateRef.js` con pruebas
    - `getOrAssign` en una transacción de better-sqlite3 (`INSERT ... ON CONFLICT DO UPDATE ... RETURNING`), formato `CERT-AAAA-NNNNNN`, reemisión sin consumir número y contador que no retrocede al borrar.
    - Pruebas: primera emisión, reemisión del mismo certificado, cambio de ejercicio y borrado sin reutilizar número.
    - _Requirements: 9.11, 9.14, 9.15, 9.16, 9.19, 27.1_
  - [x] 7.2 `services/certificateContent.js` con pruebas
    - Modelo de vista del certificado individual (entidad, donante con NIF completo y domicilio en 3 campos, mención del título III de la Ley 49/2002, fecha `dd/mm/aaaa`, importe es-ES, destino sin modificar, irrevocabilidad, fecha de emisión y referencia).
    - Pruebas: presencia de todos los campos, formato de referencia y destino copiado tal cual.
    - _Requirements: 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 27.1_
  - [x] 7.3 `GET /api/donations/:id/certificate`
    - Comprueba antes de asignar referencia: id entero positivo y existente (404 `DONATION_NOT_FOUND`), entidad acogida (409 `ENTITY_NOT_ELIGIBLE`) y entidad completa (422 `ENTITY_INCOMPLETE` con la lista de campos que faltan). Después llama a `getOrAssign` y devuelve el modelo de vista. Prueba de controlador con los casos de éxito y de error, y comprobación de que los errores no consumen número.
    - _Requirements: 9.1, 9.9, 9.10, 9.12, 9.15, 9.17, 27.1_
  - [x]* 7.4 Pruebas de propiedades del certificado
    - **Property 7: Contenido del certificado individual**
    - **Property 8: Unicidad y correlatividad de la referencia**
    - **Property 9: Reemisión estable y número no reutilizable**
    - **Validates: Requirements 9.2, 9.11, 9.15, 9.18, 9.19, 27.3**

- [x] 8. API pública
  - [x] 8.1 `services/token.js` y `middleware/rateLimit.js` con pruebas
    - Token con `crypto.randomBytes(32).toString('base64url')` (43 caracteres) y validación `^[A-Za-z0-9_-]{43}$`. Límite de 10 peticiones por minuto por IP, 429 `RATE_LIMITED` con `Retry-After`, sin registrar la IP.
    - Pruebas: longitud mínima de 128 bits, unicidad en un lote, formato inválido y petición 11 con 429.
    - _Requirements: 29.3, 29.7, 27.1_
  - [x] 8.2 `GET /api/public/entity` y `POST /api/public/donations`
    - `public.js` devuelve los datos públicos de la entidad y `policyVersion`, sin datos personales. `services/publicDonation.js` crea en una sola transacción donante y donación pendiente de cobro (`status = 'pending'`, fecha de hoy en Europe/Madrid ignorando la del cliente, `public_token` en `donations`). Responde 201 con `{ status: 'pending', token }`, sin referencia ni certificado (ver la nota del cobro al final). Errores: `DONOR_ALREADY_REGISTERED` 409 genérico, `ENTITY_NOT_ELIGIBLE` 409, validaciones 400. Si algo falla no se guarda nada ni se consume número.
    - _Requirements: 28.1, 29.2, 29.3, 29.6, 29.8, 29.9_
  - [x] 8.3 `GET /api/public/certificates/:token`
    - Valida el formato del token antes de consultar la BD. Token inexistente o malformado: 404 `CERTIFICATE_NOT_FOUND` con mensaje genérico y sin datos. Donación pendiente: 200 `{ status: 'pending', donations: [...] }` sin datos personales. Donación cobrada: 200 `{ status: 'issued', ...certificado }`, con la referencia asignada la primera vez. Aplica `rateLimit`.
    - _Requirements: 29.4, 29.5, 29.7, 29.10_
  - [x] 8.4 Pruebas de los controladores públicos
    - Alta pública correcta (201, `status: 'pending'` y token, sin certificado ni número consumido), `POLICY_ACK_REQUIRED`, `INVALID_NIF`, 409 por NIF repetido y por entidad no acogida, atomicidad con fallo inyectado, 404 por token desconocido y 429 en la petición 11.
    - _Requirements: 29.2, 29.5, 29.6, 29.7, 29.8, 29.9, 27.1_
  - [x]* 8.5 Pruebas de propiedades del token
    - **Property 16: Token público**
    - **Validates: Requirements 29.3, 29.5, 27.1**

- [x] 9. API del panel de impacto
  - [x] 9.1 `services/dashboard.js` y `GET /api/dashboard?year=`
    - Total recaudado, número de donaciones y de donantes, donación media (redondeada al céntimo), totales por ejercicio, por mes del ejercicio (12 meses, con 0 en los vacíos) y por forma de pago, y las 5 últimas donaciones con NIF enmascarado. Ejercicio inicial: el más reciente con donaciones. Año inválido: 400. Prueba de controlador con éxito, sin donaciones y año inválido.
    - _Requirements: 30.1, 30.2, 30.4, 30.9, 12.3, 27.1_
  - [x]* 9.2 Pruebas de propiedades del panel
    - **Property 10 (apartado c): los totales por mes, por forma de pago y por ejercicio suman el total**
    - **Validates: Requirements 30.1, 30.2, 30.6, 27.3**

- [x] 10. Seed ficticio idempotente
  - [x] 10.1 `db/seed.js` y `npm run seed`
    - Cabecera en las 10 primeras líneas: "Todos los datos son ficticios". Entidad acogida a la Ley 49/2002 (con misión y contacto ficticios), 10 donantes (≥1 DNI, ≥1 NIE, 2 CIF, con NIF válidos e inventados), unas 50 donaciones en 3 ejercicios consecutivos, un donante recurrente con total creciente y >250 EUR por ejercicio, otro no recurrente y uno con 2 o más donaciones en un mismo ejercicio. Transacción única, `ON CONFLICT DO NOTHING` por NIF, crea el esquema si falta y solo imprime recuentos y NIF enmascarados.
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.6, 11.8, 11.9, 11.10_
  - [x] 10.2 Pruebas del seed
    - Con BD en memoria: crea los recuentos esperados, todos los NIF superan `nif.js`, y una segunda ejecución no cambia recuentos ni contenido.
    - _Requirements: 11.1, 11.2, 11.5, 27.4_

- [x] 11. Base del frontend
  - [x] 11.1 Layout, accesibilidad base y router
    - `index.html` con `lang="es"`, `Layout` (`<header>`, `<nav aria-label>`, `<main id="contenido">`, `<footer>`), `SkipLink`, `StatusRegion` con `useStatus` (`aria-live="polite"`), `LegalFooter` (enlaces a `/aviso-legal` y `/privacidad`), `useFocusHeading` (título y foco al `<h1>`), anillo de foco, `prefers-reduced-motion`, tamaños en `rem` y router con páginas vacías.
    - _Requirements: 14.1, 15.1, 15.2, 15.3, 15.4, 15.5, 15.12, 15.13, 15.14, 17.2, 17.3, 17.4_
  - [x] 11.2 Cliente API y utilidades de formato
    - `api/client.js` con `AbortController` a 10 s, error común y estado "Cargando…" a partir de 1 s; `lib/money.js` (`parseEurToCents`, `formatCents`), `lib/dates.js` (`isoToEs`, `esToIso`) y `lib/nif.js` (`maskNif`) sin `parseFloat` ni `Date`. Pruebas de conversión a céntimos (dos decimales, sin decimales, mínimo y máximo) y de fechas.
    - _Requirements: 6.9, 8.1, 8.2, 8.7, 8.8, 26.4, 26.5, 27.1_
  - [x] 11.3 Componentes de formulario, diálogo y tabla
    - `FormField` (`label for`, "obligatorio", `aria-invalid`, `aria-describedby`, error que empieza por "Error"), `ErrorSummary` enfocable con enlaces en orden, `useForm`, `Modal` (trampa de foco, Escape, foco inicial en "Cancelar", devuelve el foco al disparador o al `<h1>`) y `DataTable` (`<caption>`, `<th scope>`, tarjetas apiladas por debajo de 640 px).
    - _Requirements: 4.3, 4.6, 15.8, 15.10, 16.1, 16.2, 16.3, 16.4, 16.5, 16.6, 16.7, 16.8, 17.6_
  - [x] 11.4 Páginas `/aviso-legal`, `/privacidad` y 404
    - Aviso visible de "borrador orientativo generado con Kiro", datos ficticios del responsable, finalidades, base jurídica de obligación legal (art. 6.1.c RGPD), plazo de conservación en años, destinatarios (AEAT y proveedor de S3), derechos, plazo de un mes, reclamación ante la AEPD, S3 en us-east-1, sin cookies ni analítica y `policyVersion` de `GET /api/public/entity`. Página 404 con el pie legal.
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 14.8, 14.9, 14.10, 14.11_
  - [ ]* 11.5 Pruebas de componentes con vitest-axe
    - `FormField`, `ErrorSummary`, `Modal`, `DataTable`, `Layout` y las páginas legales sin infracciones serias o críticas.
    - _Requirements: 27.6_

- [x] 12. Páginas de gestión
  - [x] 12.1 Página `/entidad`
    - Formulario con los 8 campos, casilla "Acogida al régimen fiscal de la Ley 49/2002" con texto de estado ("Acogida" o "No acogida"), `ErrorSummary`, anuncios en `StatusRegion`, aviso con los datos que faltan y enlace a la ficha.
    - _Requirements: 1.1, 1.7, 1.8, 1.9, 1.11, 1.12, 28.4, 28.6_
  - [x] 12.2 Donantes: listado, búsqueda y alta
    - `/donantes` con `DataTable` (nombre o razón social, NIF enmascarado, nº de donaciones), búsqueda sin tildes en menos de 1 s con anuncio del número de coincidencias y mensaje de lista vacía con enlace al alta. `/donantes/nuevo` con campos según la naturaleza del NIF (al salir del campo), domicilio en 3 campos, capa informativa RGPD justo antes del botón y casilla "He leído la política de privacidad" sin marcar y con "obligatorio". La casilla no se conserva tras un error.
    - _Requirements: 3.2, 3.3, 3.4, 3.8, 3.10, 3.12, 5.1, 5.2, 5.3, 5.7, 5.10, 5.11_
  - [x] 12.3 Ficha, edición y baja de donante
    - `/donantes/:id` con NIF completo, fecha de aceptación (dd/mm/aaaa) y versión de política, edición con la misma validación y baja con `Modal` (nombre y nº de donaciones, foco inicial en "Cancelar", vuelve al `<h1>` del listado tras eliminar).
    - _Requirements: 3.9, 3.13, 4.3, 4.6, 4.8, 4.9, 5.6_
  - [x] 12.4 Donaciones: listado, filtro y baja
    - `/donaciones` con `DataTable` (fecha, donante, importe es-ES, forma de pago), filtro por ejercicio con "Todos los ejercicios" por defecto, mensaje de lista vacía anunciado, baja con `Modal` y enlace "Ver certificado de {nombre}".
    - _Requirements: 7.1, 7.2, 7.4, 7.6, 7.8_
  - [x] 12.5 Donaciones: formulario de alta y edición
    - `/donaciones/nueva` y edición con donante (preseleccionado desde la ficha), fecha, importe en notación es-ES y forma de pago. Valida en cliente (importe con más de 2 decimales o no numérico), anuncia "importe y fecha" al guardar, conserva los valores ante errores o timeout y avisa si no hay donantes.
    - _Requirements: 6.2, 6.3, 6.9, 6.10, 6.11, 6.12, 6.13, 7.3, 7.7, 8.8_
  - [ ]* 12.6 Pruebas axe de las páginas de gestión
    - Entidad, donantes (listado, alta, ficha) y donaciones (listado, formulario) sin infracciones serias o críticas.
    - _Requirements: 27.6_

- [x] 13. Certificado imprimible
  - [x] 13.1 `CertificateView` y página `/certificados/:donationId`
    - Componente reutilizable que pinta el modelo de vista (referencia visible, NIF completo, tres campos del domicilio, mención de mecenazgo, fecha, importe, destino, irrevocabilidad, fecha de emisión y espacio de firma de al menos 3 cm). Estados: entidad no acogida o incompleta (mensaje y enlace a `/entidad`, sin controles), donación inexistente (enlace al listado) y error o timeout (mensaje anunciado y botón "Reintentar").
    - _Requirements: 8.2, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.9, 9.10, 9.12, 9.13_
  - [x] 13.2 Impresión (`@media print`) y botón de imprimir
    - Botón "Imprimir certificado de {nombre}" (44 x 44 px, deshabilitado si no hay datos). `print.css`: oculta cabecera, navegación, enlace de salto, pie, `StatusRegion` y botones; serif 11-12 pt, negro sobre blanco, `@page` con 2 cm, `break-inside: avoid` en el bloque legal y firma.
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_
  - [x]* 13.3 Prueba de la página del certificado
    - Render con datos ficticios: contiene los campos obligatorios y la prueba axe no da infracciones serias o críticas.
    - _Requirements: 9.2, 27.6_

- [x] 14. Zona pública
  - [x] 14.1 Página `/` con logo SVG ficticio
    - Logo SVG propio con `alt` que contiene la denominación, `<h1>` con la denominación, misión, correo y teléfono, avisos por dato ausente, enlace "Donar" (44 x 44 px) y pie legal. Si la API falla: mensaje, "Reintentar", y se mantienen "Donar" y el pie. Sin recursos de terceros, cookies ni almacenamiento local.
    - _Requirements: 28.1, 28.2, 28.3, 28.6, 28.7, 28.8, 28.9, 13.8_
  - [x] 14.2 Página `/donar` y confirmación
    - Formulario con los campos de donante, importe y forma de pago, capa informativa, casilla sin marcar y el texto "Pago simulado: no se realizará ningún cargo real" antes del botón. Tras el 201: confirmación que indica "pendiente de cobro", con enlace "Ver mi certificado", anuncio en `StatusRegion` y foco en el `<h1>`. Maneja `DONOR_ALREADY_REGISTERED`, `ENTITY_NOT_ELIGIBLE`, `RATE_LIMITED` y errores de validación con `ErrorSummary`.
    - _Requirements: 29.1, 29.2, 29.3, 29.6, 29.7, 29.8, 29.9, 5.1, 5.2, 5.3_
  - [x] 14.3 Página `/certificado/:token`
    - Reutiliza `CertificateView` y los controles de impresión con `GET /api/public/certificates/:token`. Con `status: 'pending'` muestra el aviso de pendiente de cobro en lugar del certificado. Token desconocido: mismo mensaje genérico con enlace a `/`.
    - _Requirements: 29.4, 29.5, 29.10, 10.1, 10.2_
  - [ ]* 14.4 Pruebas axe de la zona pública
    - `/`, `/donar` (con errores y confirmación) y `/certificado/:token` sin infracciones serias o críticas.
    - _Requirements: 27.6_

- [x] 15. Panel de impacto
  - [x] 15.1 Componente `BarChart` accesible
    - Título, tabla equivalente con `<caption>` y `<th scope>`, valor de cada barra en texto, contraste 3:1, sin depender del color y adaptable a 320 px sin scroll horizontal de la página.
    - _Requirements: 30.5, 15.6, 15.7, 17.1_
  - [x] 15.2 Página `/panel`
    - Tarjetas con total, nº de donaciones, nº de donantes y media, gráficos por mes (selector de ejercicio que mantiene el foco y anuncia el cambio), por ejercicio y por forma de pago, y las 5 últimas donaciones. Sin donaciones: mensaje con enlace al registro. Error o 10 s: mensaje anunciado y "Reintentar".
    - _Requirements: 30.1, 30.2, 30.3, 30.4, 30.5, 30.7, 30.8_
  - [ ]* 15.3 Prueba del panel
    - Render con datos ficticios, tabla equivalente presente y axe sin infracciones serias o críticas.
    - _Requirements: 30.5, 27.6_

- [x] 16. Punto de control del núcleo y README
  - [x] 16.1 Ejecutar todas las pruebas del núcleo
    - Ejecutar `vitest --run` en backend y frontend. Corregir fallos. Ensure all tests pass, ask the user if questions arise.
    - _Requirements: 27.7, 27.8_
  - [ ]* 16.2 Prueba axe global de las páginas
    - Recorrer todas las rutas del núcleo con axe-core y exigir cero infracciones serias o críticas.
    - _Requirements: 27.6_
  - [x] 16.3 Completar el README
    - Instalación, arranque local (`npm run dev` en ambos proyectos, `npm run seed`), copia de `.env.example` a `.env`, estructura del repo y scripts npm. Checklist de accesibilidad y responsive con paso, qué se comprueba y resultado esperado: Tab y Mayús+Tab, contraste y foco visible, 320 px y zoom al 200 %, axe sin errores graves, impresión del certificado.
    - _Requirements: 27.5, 13.9, 17.1, 17.5_

### BLOQUE 2 — Mejoras (Requisitos 18-22). Solo si el núcleo funciona

- [x] 17. Certificado anual por donante
  - [x] 17.1 Servicio y endpoint del certificado anual
    - Extender `certificateContent.js` con la variante anual (donaciones del ejercicio por fecha ascendente, total en céntimos) y `GET /api/donors/:id/annual-certificate?year=` con `getOrAssign` anual. Errores sin consumir número: ejercicio inválido (400), donante inexistente (404), entidad no acogida (409) y ejercicio sin donaciones. Pruebas de contenido y de controlador, y reemisión con la misma referencia tras cambiar donaciones.
    - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5, 18.6, 18.7, 18.9, 9.14, 9.15, 9.17, 27.1_
  - [x] 17.2 Página del certificado anual
    - `/certificados/anual/:donorId/:year` con selector de donante y ejercicio, reutiliza `CertificateView` (tabla con `<caption>`), botón de imprimir y repetición de la cabecera de la tabla en cada página impresa.
    - _Requirements: 18.1, 18.5, 18.7, 18.8, 10.8_
  - [ ]* 17.3 Pruebas de propiedades del certificado anual
    - **Property 10 (apartado a): el total anual es la suma exacta de las donaciones listadas**
    - **Property 9: Reemisión estable**
    - **Validates: Requirements 18.1, 18.4, 18.9**

- [ ] 18. Histórico por donante
  - [ ] 18.1 `GET /api/donors/:id/history`
    - Donaciones (fecha desc y alta desc), total por ejercicio (más reciente primero) y total acumulado, todo en céntimos. Donante inexistente: 404. Prueba de controlador.
    - _Requirements: 21.1, 21.2, 21.5, 21.8, 27.1_
  - [ ] 18.2 Sección de histórico en la ficha
    - Tabla con `<caption>`, totales por ejercicio, total acumulado, enlaces "Certificado de {fecha} de {nombre}" y "Certificado anual {año} de {nombre}" (sin NIF), mensaje de donante sin donaciones con enlace a registrar la primera, y error con "Reintentar".
    - _Requirements: 21.1, 21.2, 21.3, 21.4, 21.6, 21.7, 21.8_
  - [ ]* 18.3 Pruebas de propiedades del histórico
    - **Property 10 (apartado b): el total acumulado es la suma de los totales por ejercicio y de todas las donaciones**
    - **Validates: Requirements 21.5**

- [ ] 19. Derechos RGPD del donante
  - [ ] 19.1 `services/donorExport.js` y `GET /api/donors/:id/export`
    - JSON UTF-8 con los datos del donante, su aceptación de política y todas sus donaciones (importes enteros en céntimos), sin datos de otros donantes. Donante inexistente: 404 `DONOR_NOT_FOUND`. Pruebas de éxito y 404.
    - _Requirements: 22.1, 22.6, 27.1_
  - [ ] 19.2 Botones en la ficha del donante
    - "Exportar datos de {nombre} (JSON)" (descarga con nombre sin datos personales y anuncio; error reintentable) y "Eliminar datos de {nombre}" (reutiliza el `Modal` y la baja de la tarea 5.2).
    - _Requirements: 22.3, 22.4, 22.5, 22.7_
  - [ ]* 19.3 Prueba de propiedades de la exportación
    - **Property 15: Ida y vuelta del JSON de exportación del donante**
    - **Validates: Requirements 22.2**

- [ ] 20. Script del bucket S3
  - [ ] 20.1 `scripts/aws/create-bucket.sh`
    - Valida el sufijo (`^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$`) y las credenciales del entorno; crea `certificados-donaciones-<sufijo>` en us-east-1 con Block Public Access (4 opciones), SSE-S3 (AES256), versionado y política que deniega `s3:*` si `aws:SecureTransport` es `false`. Idempotente, sin credenciales en el código ni en la salida, sin IAM, con error claro si el nombre es de otra cuenta, y muestra nombre y región al terminar.
    - _Requirements: 20.1, 20.2, 20.3, 20.4, 20.5, 20.6, 20.7, 20.10, 20.11_
  - [ ] 20.2 `scripts/aws/create-bucket.ps1`
    - Misma lógica y mismas garantías que el script `.sh`, en PowerShell.
    - _Requirements: 20.1, 20.2, 20.3, 20.4, 20.5, 20.6, 20.7, 20.10, 20.11_

- [ ] 21. Módulo AWS y PDF
  - [ ] 21.1 `aws/s3Client.js` y `aws/storage.js` con pruebas
    - Cliente S3 creado la primera vez que se usa (el núcleo arranca sin AWS), credenciales de variables de entorno, `putPdf`, `presign` (300 s con `ResponseContentDisposition` basado en la referencia) y `deleteAllVersions`. Credenciales ausentes o caducadas: 503 `STORAGE_UNAVAILABLE`. Pruebas con `aws-sdk-client-mock` y dependencias `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`.
    - _Requirements: 19.2, 19.3, 19.4, 19.6, 19.8, 13.3, 13.11, 27.1_
  - [ ] 21.2 `services/pdf.js` con pdfkit
    - Genera el PDF a partir del mismo modelo de vista que la pantalla (individual y anual), con la misma referencia y formatos es-ES y dd/mm/aaaa. Prueba: el texto del PDF contiene referencia, NIF, fecha, importe e irrevocabilidad.
    - _Requirements: 19.1, 19.11, 19.13, 27.1_
  - [ ] 21.3 Endpoints de PDF y limpieza en la baja del donante
    - `POST /api/certificates/:ref/pdf` (genera, sube con clave `certificados/<uuid>.pdf`, guarda `pdf_key` y devuelve la URL prefirmada), `GET /api/certificates/:ref/pdf-url` (nueva URL sin regenerar) y variante por token bajo `rateLimit` para la zona pública. Fallo de subida: 502 reintentable. En la baja de un donante, borrar todas las versiones de sus PDF antes de eliminarlo; si falla, conservar el donante y devolver error reintentable. Pruebas con el mock de S3.
    - _Requirements: 19.2, 19.3, 19.5, 19.6, 19.9, 19.10, 19.12, 19.13, 29.4, 27.1_

- [ ] 22. Interfaz del PDF y README de AWS
  - [ ] 22.1 Botón "Descargar PDF"
    - Añadirlo a `CertificateView` (individual, anual y público) con estados de carga, error anunciado y reintento, y botón "Obtener nueva URL" cuando caduca. Si falla, la pantalla y la impresión siguen disponibles.
    - _Requirements: 19.5, 19.7, 19.11, 29.4_
  - [ ] 22.2 Sección AWS Learner Lab en el README
    - Pasos para rellenar `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` y `AWS_SESSION_TOKEN` solo en `.env` desde "AWS Details", cómo renovarlas y reiniciar la API, cómo ejecutar el script del bucket, cómo asignar `S3_BUCKET` y cómo vaciar versiones y marcadores de eliminación y borrar el bucket al terminar.
    - _Requirements: 13.9, 20.9, 19.6_

### BLOQUE 3 — Desafío (Requisitos 23-24). Solo si el núcleo funciona

- [x] 23. Simulador de deducción IRPF
  - [x] 23.1 `frontend/src/lib/irpf.js` con pruebas
    - Función pura `calcDeduction(baseCents, recurrent)` con aritmética entera y `pct(x, p) = floor((x * p + 50) / 100)`: 80 % de los primeros 250 EUR (25.000 céntimos) y 40 % del resto (45 % si es recurrente). Devuelve la base, los dos tramos, el total y el porcentaje efectivo con dos decimales. Pruebas en `frontend/src/test/irpf.test.js`: ejemplos (importe 0, 100,00 EUR, 250,00 EUR y 1.000,00 EUR recurrente y no recurrente, redondeo con la mitad hacia arriba) y barrido de importes que comprueba 0 <= deducción <= base, monotonía, que el recurrente nunca es menor y que es igual hasta 250 EUR.
    - _Requirements: 23.3, 23.4, 23.5, 23.6, 23.7, 23.12, 23.13, 23.14, 23.15, 27.2_
  - [x] 23.2 Página `SimulatorPage` y ruta `/simulador`
    - Solo frontend, sin API: ruta `/simulador` enlazada en la navegación. Formulario con el importe donado en el año (es-ES, de 0,01 a 1.000.000,00 EUR, convertido con `parseEurToCents`) y la casilla "Soy donante recurrente" con ayuda (misma entidad en los tres últimos años seguidos con importe igual o mayor cada año). No pide donante, ejercicio ni base liquidable. Importe no válido: `ErrorSummary`, mensaje asociado al campo y valor conservado.
    - _Requirements: 23.1, 23.2, 23.3, 23.10_
  - [x] 23.3 Resultado, aviso y prueba de la página
    - Tabla con `<caption>` y `<th scope>` con los dos tramos y el total, porcentaje efectivo en es-ES, aviso "Estimación orientativa con las reglas vigentes desde 2024. No sustituye el asesoramiento fiscal" y anuncio del resultado en `StatusRegion`. Pruebas en `frontend/src/test/simulator.test.jsx`: caso del 40 %, caso del 45 %, importe inválido y axe sin infracciones serias o críticas.
    - _Requirements: 23.8, 23.9, 23.11, 27.2, 27.6_
  - [ ]* 23.4 Pruebas de propiedades del simulador
    - **Property 13: Invariantes de la deducción** con fast-check (opcional; el barrido de `irpf.test.js` ya comprueba los invariantes). Las propiedades 12 (recurrencia) y 14 (límite del 10 %) quedan como ampliación futura del Req. 23, junto con el endpoint `GET /api/donors/:id/irpf`, el cálculo por donante y ejercicio, la detección automática de la recurrencia y el aviso para ejercicios anteriores a 2024.
    - **Validates: Requirements 23.12, 23.13, 23.14, 23.15, 27.2**

- [ ] 24. Tarea previa al modelo 182
  - [ ] 24.1 Contrastar el diseño de registro oficial
    - Abrir el PDF oficial del diseño de registro del modelo 182 ([182.pdf, AEAT](https://sede.agenciatributaria.gob.es/static_files/Sede/Disenyo_registro/ant_100_199/archivos/182.pdf)) y completar en `design.md` la tabla de diferencias (campos por verificar, codificación de naturaleza jurídica, importe, porcentaje y recurrencia).
    - _Requirements: 24.9_

- [ ] 25. Exportación CSV del modelo 182
  - [ ] 25.1 `services/model182.js` con pruebas
    - Una fila por donante con donaciones en el ejercicio, orden por NIF, columnas del Req. 24.2, recurrencia con `isRecurrent`, código de provincia desde el código postal (vacío si no es 01-52, con aviso), UTF-8 con BOM, `;`, importes con coma y 2 decimales, comillas dobles escapadas y prefijo `'` ante `=`, `+`, `-`, `@`, tabulador o retorno de carro. Pruebas de ejemplo con un donante recurrente y datos con `;`.
    - _Requirements: 24.1, 24.2, 24.3, 24.4, 24.5, 24.7, 24.11_
  - [ ] 25.2 `GET /api/model182.csv?year=`
    - Ejercicio entero entre 2000 y el año actual (400 si no). Sin donaciones: 404 con mensaje claro y sin fichero. Nombre de fichero con el ejercicio y sin datos personales. Prueba de controlador y de rendimiento con 10.000 donaciones en menos de 5 s.
    - _Requirements: 24.1, 24.6, 24.10, 24.12, 26.3, 27.1_
  - [ ] 25.3 Página `/modelo-182`
    - Campo de ejercicio con validación y `ErrorSummary`, aviso previo (fichero de apoyo no oficial, revisar con el diseño vigente de la AEAT, contiene NIF completos), descarga, aviso de los donantes sin provincia (nombre y NIF enmascarado) y mensajes de sin donaciones o error en `StatusRegion`.
    - _Requirements: 24.6, 24.8, 24.10, 24.11, 24.12_
  - [ ]* 25.4 Pruebas de propiedades del CSV
    - **Property 17: CSV del modelo 182 correcto y seguro**
    - **Validates: Requirements 24.1, 24.4, 24.5, 24.7, 27.2**

### BLOQUE 4 — Opcional (Requisito 25). Solo si da tiempo

- [ ] 26. Plantilla CloudFormation con VPC y endpoint de S3
  - [ ] 26.1 `scripts/aws/network.yaml`
    - VPC, subred privada sin rutas a Internet Gateway ni NAT Gateway, EC2 `t3.micro` con `LabInstanceProfile` por nombre, Gateway Endpoint de S3 en la tabla de rutas y política del bucket que deniega si `aws:SourceVpce` no es el endpoint creado y conserva la denegación sin HTTPS. Sin NAT, usuarios, grupos, roles ni políticas IAM, sin credenciales y solo en us-east-1.
    - _Requirements: 25.1, 25.2, 25.3, 25.4, 25.5_
  - [ ] 26.2 Sección del README para la plantilla
    - Pasos de despliegue, recursos que crea, cómo eliminar la pila y comprobar que no quedan recursos con coste, y advertencia de que es opcional y no afecta al núcleo.
    - _Requirements: 25.6_
  - [ ]* 26.3 Prueba de la plantilla
    - Test Vitest que lea `network.yaml` y compruebe que no contiene NAT Gateway ni recursos `AWS::IAM::*` y que incluye el endpoint de S3 y la condición `aws:SourceVpce`.
    - _Requirements: 25.1, 25.2, 25.3_

## Notes

- Las tareas con `*` son opcionales: pruebas de propiedades (fast-check) y pruebas axe adicionales. Las pruebas de ejemplo exigidas por el Requisito 27 (validador de NIF, conversión de importes, contenido del certificado, referencia, token y controladores) son obligatorias y están dentro de las tareas de implementación.
- Los Bloques 2, 3 y 4 solo se empiezan cuando el punto de control 16 está en verde.
- En la tarea 21.3 se añade una variante pública del PDF por token, que no está en la tabla de endpoints de `design.md`, para cubrir el botón "Descargar PDF" de `/certificado/:token` (Req. 29.4).
- La búsqueda de donantes se hace en la Interfaz sobre el listado que devuelve la API (Req. 3.10).
- **Cambio acordado: cobro de las donaciones públicas (ya implementado, sin renumerar tareas).** Las donaciones de `/donar` (Req. 29) ya no emiten certificado al donar: nacen `pending` (campo `donations.status`; las de gestión nacen `paid`) y la columna `donations.public_token` guarda el token. El certificado y la referencia `CERT-AAAA-NNNNNN` se emiten cuando la ONG las marca como cobradas con `POST /api/donations/:id/collect` (botón "Marcar como cobrada la donación de {nombre}" en `/donaciones`, que añade la columna "Estado"). Efectos en las tareas ya hechas: 8.2 y 8.3 (respuestas `pending`/`issued`), 8.4 y la prueba `backend/test/collect.test.js` (cobro, `PAYMENT_PENDING` 409 y exclusión del panel), 9 y 15 (el panel solo cuenta donaciones cobradas), 14.2 y 14.3 (confirmación y aviso de pendiente) y el certificado de gestión de la tarea 7 (`GET /api/donations/:id/certificate` responde 409 `PAYMENT_PENDING` sin consumir número). `db/migrate.js` añade las columnas a bases antiguas. La tarea 25 (CSV del modelo 182) debe filtrar `status = 'paid'` (Req. 24.13); el simulador implementado en la tarea 23 no consulta donaciones. Requisitos afectados: 9.20, 29.2-29.4, 29.10-29.14, 30.1, 30.4, 30.7, 24.13 y 27.1(g).

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "2.1", "11.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "3.1", "11.2"] },
    { "id": 3, "tasks": ["2.4", "3.2", "3.3", "11.3"] },
    { "id": 4, "tasks": ["3.4", "4.1", "11.4", "11.5"] },
    { "id": 5, "tasks": ["4.2", "5.1", "12.1"] },
    { "id": 6, "tasks": ["5.2", "12.2"] },
    { "id": 7, "tasks": ["5.3", "6.1", "12.3"] },
    { "id": 8, "tasks": ["5.4", "6.2", "12.4"] },
    { "id": 9, "tasks": ["6.3", "7.1", "12.5"] },
    { "id": 10, "tasks": ["6.4", "7.2"] },
    { "id": 11, "tasks": ["7.3"] },
    { "id": 12, "tasks": ["7.4", "8.1", "13.1"] },
    { "id": 13, "tasks": ["8.2", "13.2"] },
    { "id": 14, "tasks": ["8.3", "13.3", "14.1"] },
    { "id": 15, "tasks": ["8.4", "14.2"] },
    { "id": 16, "tasks": ["8.5", "9.1", "14.3"] },
    { "id": 17, "tasks": ["9.2", "10.1", "14.4", "15.1"] },
    { "id": 18, "tasks": ["10.2", "15.2"] },
    { "id": 19, "tasks": ["12.6", "15.3"] },
    { "id": 20, "tasks": ["16.1"] },
    { "id": 21, "tasks": ["16.2", "16.3"] },
    { "id": 22, "tasks": ["17.1", "20.1"] },
    { "id": 23, "tasks": ["17.2", "18.1", "20.2"] },
    { "id": 24, "tasks": ["17.3", "18.2", "19.1"] },
    { "id": 25, "tasks": ["18.3", "19.2", "21.1"] },
    { "id": 26, "tasks": ["19.3", "21.2"] },
    { "id": 27, "tasks": ["21.3"] },
    { "id": 28, "tasks": ["22.1"] },
    { "id": 29, "tasks": ["22.2"] },
    { "id": 30, "tasks": ["23.1", "24.1"] },
    { "id": 31, "tasks": ["23.2"] },
    { "id": 32, "tasks": ["23.3", "25.1"] },
    { "id": 33, "tasks": ["23.4", "25.2"] },
    { "id": 34, "tasks": ["25.3"] },
    { "id": 35, "tasks": ["25.4"] },
    { "id": 36, "tasks": ["26.1"] },
    { "id": 37, "tasks": ["26.2", "26.3"] }
  ]
}
```
