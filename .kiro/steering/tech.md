---
inclusion: always
---

# Stack y convenciones técnicas

## Stack
- **Frontend** (`frontend/`): React + Vite + Tailwind CSS + React Router. JavaScript (ES modules).
- **Backend** (`backend/`): Node.js + Express + better-sqlite3. SQLite en `data/app.db` (ignorada por git).
- **AWS**: S3 privado para certificados PDF, acceso con `@aws-sdk/client-s3` y `@aws-sdk/s3-request-presigner`. Ver `aws.md`.
- **PDF**: generación en el backend (por ejemplo `pdfkit`); el certificado imprimible en HTML usa CSS `@media print`.
- **Tests**: Vitest en front y back; `fast-check` para propiedades (cálculo de deducción, validación de NIF).

## Estructura
```
backend/src/
  routes/       # definición de rutas Express (solo enrutado)
  controllers/  # entrada/salida HTTP, validación, códigos de estado
  services/     # lógica de negocio (sin objetos req/res)
  db/           # conexión, esquema SQL, repositorios, seed
  aws/          # cliente S3 y URLs prefirmadas
frontend/src/
  pages/        # una página por ruta
  components/   # piezas de UI reutilizables
  hooks/        # lógica con estado reutilizable
  api/          # llamadas fetch al backend
data/           # app.db local (no se sube)
scripts/        # scripts de AWS (CLI/CloudFormation)
docs/           # briefing, notas
```

## Estilo de código
- Archivos pequeños: unas 100 líneas como máximo y una responsabilidad por archivo. Si crece, dividir.
- Comentarios breves en español que expliquen el porqué, no el qué.
- JSDoc en funciones públicas (exportadas).
- Nombres en inglés para código (variables, funciones, ficheros) y español para textos de UI, mensajes y dominio visible.
- Sin dependencias innecesarias. Preferir librerías de código abierto conocidas.

## API
- REST JSON bajo `/api`. Errores con forma `{ "error": { "code": "...", "message": "..." } }` y códigos HTTP correctos.
- Validar toda entrada en el controlador (tipos, rangos, formato de NIF, importes > 0, fecha no futura).
- Consultas SQL siempre parametrizadas.
- Importes guardados en céntimos (entero) para evitar errores de coma flotante.

## Seguridad
- Sin secretos en el repo: `.env` real fuera de git, `.env.example` como plantilla.
- CORS limitado al origen del frontend. Cabeceras seguras (helmet).
- No registrar NIF completos ni datos personales en logs.

## Git
- Conventional Commits en español: `feat`, `fix`, `docs`, `chore`, `refactor`. Ejemplo: `feat(donantes): añadir formulario de alta accesible`.
- Un commit pequeño por tarea de `tasks.md`, y `git push` tras cada commit.
- Antes de cada commit comprobar que no se añaden `.env`, `*.db` ni credenciales (`git diff --cached --name-only`).
- Prohibido `git reset --hard` y `git push --force`. Para deshacer, usar `git revert`.