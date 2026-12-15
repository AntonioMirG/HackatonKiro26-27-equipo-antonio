# Arranque rápido (para el PC de la presentación)

## 1. Requisitos

- **Git**
- **Node.js 22 o superior** (comprobar con `node -v`)
- No hace falta AWS ni internet para la demo. Solo hay que instalar las dependencias.

## 2. Pasos (PowerShell)

```powershell
git clone https://github.com/AntonioMirG/HackatonKiro26-27-equipo-antonio
cd HackatonKiro26-27-equipo-antonio

# Configuración local (la API lee backend\.env)
Copy-Item .env.example .env
Copy-Item .env.example backend\.env

npm run install:all     # dependencias de backend y frontend
npm run seed            # datos de demostración ficticios (se puede repetir)
npm run dev:backend     # API en http://localhost:3001  (dejar esta terminal abierta)
```

En **otra terminal**, dentro de la misma carpeta:

```powershell
npm run dev:frontend    # Interfaz en http://localhost:5173
```

Abrir **http://localhost:5173** en el navegador.

## 3. Si algo falla

| Síntoma | Solución |
|---|---|
| Error de `better-sqlite3` ("Could not locate the bindings file" o un error al compilar) | `npm --prefix backend rebuild better-sqlite3`. Si npm pide aprobar scripts: `npm install-scripts approve better-sqlite3` y repetir `npm run install:all` |
| PowerShell no deja ejecutar `npm` ("la ejecución de scripts está deshabilitada") | `Set-ExecutionPolicy -Scope Process Bypass` y volver a lanzar el comando |
| La API no arranca y menciona `FRONTEND_ORIGIN` | Comprobar que existe `backend\.env` con `FRONTEND_ORIGIN=http://localhost:5173` |
| La web carga pero no aparecen datos | Comprobar que la terminal del backend sigue abierta y ejecutar `npm run seed` |
| Sale el 404 en una página que sí existe | Recargar con Ctrl+F5. Si persiste, parar el frontend (Ctrl+C) y repetir `npm run dev:frontend` |
| El puerto 3001 o 5173 está ocupado | Cerrar la otra terminal o el programa que lo use y volver a arrancar |

## 4. Orden de la demo

1. **Portada** (`/`): logo, misión, contacto y botón Donar.
2. **Donar** (`/donar`): rellenar con datos ficticios (por ejemplo, el NIF `87654321X`; no uses `12345678Z`, que ya está en el seed y daría error de NIF registrado), marcar la casilla "He leído la política de privacidad" y enviar. La donación queda *pendiente de cobro*.
3. **Marcar como cobrada** (`/donaciones`): pulsar "Marcar como cobrada" en esa donación.
4. **Certificado**: abrirlo e imprimirlo con Ctrl+P (vista previa limpia, con todo el contenido del art. 24).
5. **Panel** (`/panel`): totales, gráficas y tablas.
6. **Simulador** (`/simulador`): deducción en el IRPF (80 % / 40 % / 45 % para donantes recurrentes).

Extra si sobra tiempo: activar la vista móvil (F12 → modo dispositivo, 320 px) y navegar con Tab.

> Todos los datos son ficticios. No escribir datos reales durante la demo.
