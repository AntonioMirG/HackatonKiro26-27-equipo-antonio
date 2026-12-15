# Donaciones con certificado fiscal

> **Borrador del README** preparado en paralelo para ahorrar tiempo. Antes de sustituir `README.md`, comprobar comandos, rutas y puertos con el código real.

Prototipo web para que una ONG registre las donaciones en dinero que recibe y emita certificados válidos para que las personas donantes se deduzcan la donación en el IRPF (artículo 24 de la Ley 49/2002). Hackathon Kiro AWS × Campus Digital FP, 15 de diciembre de 2026. El enunciado del reto está en [docs/briefing.md](briefing.md).

> **Datos ficticios.** Todos los datos de la demostración, el seed y las pruebas son inventados. No se usan personas ni NIF reales.
> **Textos legales.** El aviso legal, la política de privacidad y el texto del certificado son un borrador orientativo generado con Kiro y no sustituyen el asesoramiento jurídico.

## Qué hace

| Zona | Funcionalidad |
|---|---|
| Pública | Página de la ONG (`/`) con logo, misión y contacto. Aviso legal y política de privacidad enlazados en todas las páginas |
| Gestión | Ficha de la entidad (NIF, acogida a la Ley 49/2002, destino de las donaciones). Alta, edición y baja de donantes con validación de DNI, NIE y CIF. Registro de donaciones con fecha, importe y forma de pago |
| Certificado | Certificado individual imprimible con el contenido del art. 24 y referencia correlativa `CERT-AAAA-NNNNNN` |
| Panel | Panel de impacto (`/panel`): total recaudado, donaciones por mes, por ejercicio y por forma de pago, con tablas equivalentes accesibles |

Mejoras y desafío, si están implementados: certificado anual, histórico por donante, exportación y borrado de datos (RGPD), PDF en S3 con URL prefirmada, simulador de deducción IRPF y CSV del modelo 182. *(Borrar las líneas que no se hayan hecho.)*

## Stack

- **Frontend:** React + Vite + Tailwind CSS + React Router.
- **Backend:** Node.js + Express + better-sqlite3 (SQLite en `data/app.db`, fuera de git).
- **Seguridad:** helmet, CORS limitado al frontend, cuerpo JSON de 100 kB como máximo y SQL siempre parametrizado.
- **Pruebas:** Vitest, Supertest, React Testing Library, vitest-axe y fast-check.
- **AWS (opcional):** S3 privado para los PDF de los certificados, con `@aws-sdk/client-s3` y URL prefirmadas.

## Arranque en local

Requisitos: Node.js 22 o superior. No hace falta ningún servicio en la nube.

```powershell
# 1. Instalar dependencias de backend y frontend
npm run install:all

# 2. Crear la configuración local a partir de la plantilla
Copy-Item .env.example backend\.env

# 3. Cargar los datos de demostración ficticios (se puede repetir sin duplicar)
npm run seed

# 4. Arrancar la API y la interfaz (dos terminales)
npm run dev:backend    # API en http://localhost:3001/api
npm run dev:frontend   # Interfaz en http://localhost:5173
```

En macOS o Linux, el paso 2 es `cp .env.example backend/.env`.

Pruebas: `npm test` (backend y frontend en modo de ejecución única).

## Almacenamiento en S3 (opcional)

El núcleo funciona sin AWS. Solo la mejora de PDF usa S3, y la aplicación arranca aunque no haya credenciales. Si faltan o han caducado, esa función responde `503 STORAGE_UNAVAILABLE` y todo lo demás sigue funcionando.

Para activarla en AWS Academy Learner Lab (no se crean usuarios ni roles IAM, se usa LabRole, región `us-east-1`):

1. Inicia el laboratorio y abre **AWS Details**. Copia `aws_access_key_id`, `aws_secret_access_key` y `aws_session_token`.
2. Ponlos en `backend/.env` (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN`) con `AWS_REGION=us-east-1`. **Nunca los subas al repositorio**: `.env` está en `.gitignore`.
3. Crea el bucket con el script de `scripts/aws/` (bucket privado, Block Public Access en las cuatro opciones, cifrado SSE-S3, versionado y política que deniega el tráfico sin HTTPS) y pon su nombre en `S3_BUCKET`.
4. Reinicia la API. Los PDF se suben con una clave opaca `certificados/<uuid>.pdf` y se descargan con una URL prefirmada de 300 s.
5. Las credenciales caducan al cerrar la sesión del laboratorio (unas 4 h). Repite los pasos 1, 2 y 4 para renovarlas.
6. Al terminar, vacía el bucket (incluidas las versiones) y bórralo.

*(Si al final se añade un interruptor `STORAGE=local|s3`, documentarlo aquí. Ajustar el nombre del script al que exista.)*

## Estructura

```
backend/src/
  routes/        enrutado Express (/api)
  controllers/   validación de entrada y códigos HTTP
  services/      lógica de negocio pura (NIF, importes, fechas, certificado, panel)
  db/            conexión, esquema, repositorios y seed
  middleware/    seguridad, errores y límite de peticiones
  aws/           cliente S3 y URL prefirmadas (opcional)
frontend/src/
  pages/         una página por ruta
  components/    SkipLink, StatusRegion, ErrorSummary, Modal, DataTable, BarChart…
  hooks/         estado reutilizable (foco, anuncios, formularios, API)
  api/           cliente fetch con timeout
  lib/           formato es-ES de importes y fechas, NIF
data/            app.db local (no se sube)
scripts/aws/     creación del bucket S3
docs/            briefing, pitch y lista de comprobación
.kiro/           steering y spec (requisitos, diseño y tareas)
```

## Datos sintéticos

`npm run seed` carga una entidad ficticia, entre 8 y 15 donantes y entre 30 y 100 donaciones repartidas en tres ejercicios. Incluye personas físicas (DNI y NIE), personas jurídicas (CIF) y al menos un donante recurrente para el simulador. Los NIF tienen formato y control válidos, pero son inventados. El script lo indica en sus primeras líneas y su salida solo muestra recuentos y NIF enmascarados.

## Protección de datos (RGPD, LOPDGDD y LSSI)

- Aviso legal y política de privacidad enlazados en todas las páginas.
- Base jurídica: **obligación legal** (art. 6.1.c RGPD) de emitir el certificado y declarar el modelo 182. La casilla "He leído la política de privacidad" sale sin marcar y solo deja constancia de la lectura, con fecha y versión de la política.
- Solo se recogen los datos necesarios: nombre o razón social, NIF y domicilio fiscal.
- NIF enmascarado en los listados (`12345***Z`) y completo solo en la ficha y el certificado.
- Sin cookies, sin analítica, sin `localStorage` y sin datos personales en los logs.

## Accesibilidad y diseño responsive

Objetivo: WCAG 2.1 AA y uso cómodo desde 320 px. La lista completa, con cómo comprobar cada punto, está en [docs/checklist-accesibilidad-responsive.md](checklist-accesibilidad-responsive.md).

Resumen:

- [ ] Uso completo con teclado y foco visible.
- [ ] Contraste de 4,5:1 en el texto y de 3:1 en los componentes.
- [ ] Formularios con etiqueta visible, errores en texto y resumen de errores enfocable.
- [ ] `lang="es"`, un `<h1>` por página, regiones semánticas y "Saltar al contenido".
- [ ] Texto alternativo en las imágenes y tablas equivalentes en los gráficos.
- [ ] 320 px sin scroll horizontal y zoom al 200 %.
- [ ] axe sin infracciones serias ni críticas.
- [ ] Certificado imprimible limpio.

## Cómo lo hemos construido con Kiro

Desarrollo guiado por especificaciones:

1. **Steering** (`.kiro/steering/`): `product.md`, `tech.md`, `accesibilidad.md`, `rgpd.md`, `aws.md` y `estilo-visual.md`. Fijan el alcance, el stack, las convenciones, el idioma y los criterios de accesibilidad y RGPD, para que Kiro los aplique en cada tarea.
2. **Spec** (`.kiro/specs/donaciones/`): `requirements.md` con requisitos en formato EARS priorizados (núcleo, mejoras, desafío), `design.md` con la arquitectura, la API y la trazabilidad entre módulos y requisitos, y `tasks.md` con tareas por bloques enlazadas a los requisitos.
3. **Commits pequeños** en Conventional Commits, uno por tarea, comprobando antes de cada uno que no se suben `.env`, `*.db` ni credenciales.
4. **Hooks** (`.kiro/hooks/`): *(describir aquí los que existan; si no hay, borrar este punto).*

## Entregables

- Prototipo funcionando en local (escritorio y vista móvil).
- Carpeta de especificaciones y steering de Kiro: `.kiro/`.
- Scripts: `backend/src/db/seed.js` y `scripts/aws/`.
- Datos sintéticos: seed ficticio.
- Pitch: [docs/pitch.md](pitch.md).
