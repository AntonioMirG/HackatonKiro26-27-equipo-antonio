# Donaciones con certificado fiscal

Prototipo web para que una ONG registre donaciones en dinero y emita certificados válidos para la deducción en el IRPF (art. 24 de la Ley 49/2002).
Hackathon Kiro AWS × Campus Digital FP. El briefing del reto está en [docs/briefing.md](docs/briefing.md).

> **Datos ficticios.** Todos los datos de la demostración son inventados. No se usan personas ni NIF reales.
> Los textos legales son un borrador orientativo generado con Kiro y no sustituyen el asesoramiento jurídico.

## Arranque local

Requisitos: Node.js 22 o superior.

```powershell
npm run install:all
Copy-Item .env.example backend\.env   # rellena FRONTEND_ORIGIN si cambias el puerto
npm run dev:backend                   # API en http://localhost:3001
npm run dev:frontend                  # Interfaz en http://localhost:5173
```

Pruebas: `npm test`. El README se amplía al terminar el núcleo (checklist de accesibilidad y responsive, AWS).

## Estructura

| Carpeta | Contenido |
|---|---|
| `backend/` | API Express + SQLite (`data/app.db`, no se sube a git) |
| `frontend/` | React + Vite + Tailwind + React Router |
| `scripts/aws/` | Scripts de AWS (más adelante) |
| `.kiro/` | Steering y especificaciones (requisitos, diseño y tareas) |