# Donaciones con certificado fiscal

Prototipo web para que una ONG registre las donaciones en dinero que recibe y emita certificados válidos para que las personas donantes se deduzcan la donación en el IRPF (artículo 24 de la Ley 49/2002). Hackathon Kiro AWS × Campus Digital FP, 15 de diciembre de 2026. El enunciado del reto está en [docs/briefing.md](docs/briefing.md).

> **Datos ficticios.** Todos los datos de la demostración, el seed y las pruebas son inventados. No se usan personas ni NIF reales.
> **Textos legales.** El aviso legal, la política de privacidad y el texto del certificado son un borrador orientativo generado con Kiro y no sustituyen el asesoramiento jurídico.

## Qué hace

| Zona | Funcionalidad |
|---|---|
| Pública | Página de la ONG (`/`) con logo, misión y contacto. Donar (`/donar`) con **pago simulado**: la donación queda *pendiente de cobro*. Certificado por enlace opaco (`/certificado/:token`). Aviso legal y política de privacidad en todas las páginas |
| Gestión | Ficha de la entidad (NIF, acogida a la Ley 49/2002, destino de las donaciones). Alta, edición y baja de donantes con validación de DNI, NIE y CIF. Registro de donaciones con fecha, importe y forma de pago. Botón para marcar una donación pública como **cobrada** |
| Certificado | Certificado individual imprimible con el contenido del art. 24 y referencia correlativa `CERT-AAAA-NNNNNN`. Solo se emite cuando la donación está cobrada |
| Panel | Panel de impacto (`/panel`) con total recaudado, donaciones por mes, por ejercicio y por forma de pago, con tablas equivalentes accesibles. Solo cuentan las donaciones cobradas |

**Flujo de la donación pública:** la persona dona en `/donar` → queda pendiente de cobro y recibe un enlace → la ONG la marca como cobrada en `/donaciones` → el enlace pasa a mostrar el certificado, que se puede imprimir.

**Pendiente (no implementado en esta entrega):** certificado anual, histórico por donante, exportación y borrado de datos del donante, PDF en S3 con URL prefirmada, simulador de deducción del IRPF y CSV del modelo 182. Están especificados en `.kiro/specs/donaciones/`.

## Stack

- **Frontend:** React + Vite + Tailwind CSS + React Router.
- **Backend:** Node.js + Express + better-sqlite3 (SQLite en `data/app.db`, fuera de git).
- **Seguridad:** helmet, CORS limitado al frontend, cuerpo JSON de 100 kB como máximo, SQL parametrizado y límite de 10 peticiones por minuto en la zona pública.
- **Pruebas:** Vitest, Supertest, React Testing Library, vitest-axe y fast-check.

## Arranque en local

Requisitos: Node.js 22 o superior. No hace falta ningún servicio en la nube ni credenciales de AWS.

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

En macOS o Linux, el paso 2 es `cp .env.example backend/.env`. Si no hay `FRONTEND_ORIGIN` la API no arranca y lo indica.

Pruebas: `npm test` (backend y frontend en modo de ejecución única). Compilar la interfaz: `npm run build`.

## AWS (mejora posterior)

La demostración corre completa en localhost. S3 y los PDF son una mejora posterior y no están implementados todavía. Cuando se añadan, las credenciales temporales del Learner Lab (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` y `AWS_SESSION_TOKEN`) irán solo en `backend/.env`, con `AWS_REGION=us-east-1`. **Nunca se suben al repositorio**: `.env` y `*.db` están en `.gitignore`.

## Estructura

```
backend/src/
  routes/        enrutado Express (/api)
  controllers/   validación de entrada y códigos HTTP
  services/      lógica de negocio pura (NIF, importes, fechas, certificado, panel)
  db/            conexión, esquema, repositorios y seed
  middleware/    seguridad, errores y límite de peticiones
frontend/src/
  pages/         una página por ruta
  components/    Layout, Field, ErrorSummary, Modal, DataTable, BarChart, CertificateView…
  hooks/         anuncios (aria-live), carga de datos, errores de formulario, foco
  api/           cliente fetch con tiempo máximo de 10 s
  lib/           formato es-ES de importes y fechas, validación de NIF
data/            app.db local (no se sube)
scripts/aws/     reservado para el script del bucket S3
docs/            briefing, pitch y lista de comprobación
.kiro/           steering y spec (requisitos, diseño y tareas)
```

## Datos sintéticos

`npm run seed` carga una entidad ficticia, 10 donantes y 37 donaciones repartidas en tres ejercicios. Incluye personas físicas (DNI y NIE), personas jurídicas (CIF), un donante con importes crecientes y otro con varias donaciones en un mismo año. Los NIF tienen formato y control válidos, pero son inventados. El script lo indica en sus primeras líneas y su salida solo muestra recuentos y NIF enmascarados.

## Protección de datos (RGPD, LOPDGDD y LSSI)

- Aviso legal y política de privacidad enlazados en todas las páginas.
- Base jurídica: **obligación legal** (art. 6.1.c RGPD) de emitir el certificado y declarar los donativos. La casilla "He leído la política de privacidad" sale sin marcar y solo deja constancia de la lectura, con fecha y versión de la política.
- Solo se recogen los datos necesarios: nombre o razón social, NIF y domicilio fiscal.
- NIF enmascarado en los listados (`12345***Z`) y completo solo en la ficha y el certificado.
- El enlace del certificado público es un token aleatorio de 256 bits; un token desconocido da siempre el mismo error genérico.
- Sin cookies, sin analítica, sin `localStorage` y sin datos personales en los logs.
- La zona de gestión no tiene autenticación: es un prototipo local de demostración.

## Accesibilidad y diseño responsive

Objetivo: WCAG 2.1 AA y uso cómodo desde 320 px. La lista completa, con cómo comprobar cada punto, está en [docs/checklist-accesibilidad-responsive.md](docs/checklist-accesibilidad-responsive.md). Estado: pendiente de la revisión manual final.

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

1. **Steering** (`.kiro/steering/`): `product.md`, `tech.md`, `accesibilidad.md`, `rgpd.md`, `aws.md` y `estilo-visual.md`. Fijan el alcance, el stack, las convenciones, el idioma y los criterios de accesibilidad y RGPD.
2. **Spec** (`.kiro/specs/donaciones/`): `requirements.md` con requisitos en formato EARS priorizados (núcleo, mejoras, desafío), `design.md` con la arquitectura, la API y la trazabilidad, y `tasks.md` con las tareas por bloques.
3. **Commits pequeños** en Conventional Commits, uno por tarea, comprobando antes de cada uno que no se suben `.env`, `*.db` ni credenciales.

## Entregables

- Prototipo funcionando en local (escritorio y vista móvil).
- Carpeta de especificaciones y steering de Kiro: `.kiro/`.
- Scripts: `backend/src/db/seed.js`.
- Datos sintéticos: seed ficticio.
- Pitch: [docs/pitch.md](docs/pitch.md).