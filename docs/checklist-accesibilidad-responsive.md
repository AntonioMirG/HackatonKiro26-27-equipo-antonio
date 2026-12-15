# Lista de comprobación de accesibilidad (WCAG 2.1 AA) y diseño responsive

Cómo usarla: recorrer cada página del núcleo (`/`, ficha de la entidad, listado y alta de donantes, ficha de donante, listado y alta de donaciones, certificado, `/panel`, `/aviso-legal`, `/privacidad` y la página 404) y marcar cada punto. Herramientas: teclado, DevTools del navegador (modo dispositivo y zoom), la extensión **axe DevTools** y, opcionalmente, **NVDA** (Windows) o el Narrador.

Leyenda: ✅ cumple · ❌ falla (anotar página y motivo) · N/A no aplica.

## 1. Teclado y foco

| # | Qué se comprueba | Cómo | Resultado esperado | Estado |
|---|---|---|---|---|
| 1.1 | Todo funciona sin ratón | Recorrer cada página con Tab, Mayús+Tab, Enter, Espacio, Escape y las flechas | Se llega a todos los enlaces, botones y campos, y se pueden activar | |
| 1.2 | Orden de foco lógico | Tab desde el principio | El foco sigue el orden visual de lectura | |
| 1.3 | Foco visible | Fijarse en cada elemento al tabular | Anillo de al menos 2 px y contraste 3:1 en todos | |
| 1.4 | Saltar al contenido | Primer Tab al cargar la página | Aparece "Saltar al contenido" y con Enter lleva a `#contenido` | |
| 1.5 | Sin trampas de foco | Tabular por toda la página | El foco nunca queda atrapado (salvo dentro de un modal abierto) | |
| 1.6 | Diálogos modales | Abrir la confirmación de borrado | El foco empieza en "Cancelar", queda dentro del diálogo, Escape lo cierra y el foco vuelve al botón que lo abrió | |
| 1.7 | Cambio de página | Navegar con el menú | Cambia `document.title` y el foco pasa al `<h1>` | |

## 2. Estructura y semántica

| # | Qué se comprueba | Cómo | Resultado esperado | Estado |
|---|---|---|---|---|
| 2.1 | Idioma | DevTools > Elements | `<html lang="es">` | |
| 2.2 | Un único `<h1>` y jerarquía sin saltos | Extensión HeadingsMap o axe | h1 > h2 > h3, sin saltar niveles | |
| 2.3 | Regiones | DevTools o lector de pantalla | `<header>`, `<nav aria-label>`, `<main id="contenido">` y `<footer>` en todas las páginas | |
| 2.4 | Enlaces y botones | Revisar el código o usar el lector | Los enlaces navegan y los botones hacen acciones, con textos descriptivos (no "Pulsa aquí") | |
| 2.5 | Tablas | Inspeccionar las tablas | `<caption>` y `<th scope>` | |
| 2.6 | Imágenes | Inspeccionar el logo y los iconos | `alt` descriptivo; `alt=""` en las decorativas | |

## 3. Formularios

| # | Qué se comprueba | Cómo | Resultado esperado | Estado |
|---|---|---|---|---|
| 3.1 | Etiquetas visibles | Mirar cada campo | `<label for>` visible incluso con texto escrito; sin depender del placeholder | |
| 3.2 | Campos obligatorios | Leer las etiquetas | Indican "obligatorio" en texto | |
| 3.3 | Errores por campo | Enviar el alta de donante vacía | Texto que empieza por "Error" justo después del campo, con `aria-invalid="true"` y `aria-describedby` | |
| 3.4 | Resumen de errores | Enviar con errores | Aparece arriba, recibe el foco, cuenta los errores y enlaza a cada campo | |
| 3.5 | Se conservan los datos | Provocar un error | Los valores escritos siguen ahí | |
| 3.6 | Mensajes de estado | Guardar un donante | El lector anuncia "guardado" (región `aria-live`) sin mover el foco | |
| 3.7 | `autocomplete` | Inspeccionar los campos | `name`, `organization`, `address-line1`, `postal-code`, `address-level2` | |

## 4. Color y contraste

| # | Qué se comprueba | Cómo | Resultado esperado | Estado |
|---|---|---|---|---|
| 4.1 | Contraste del texto | axe o el selector de color de DevTools | 4,5:1 en el texto normal y 3:1 en el texto grande | |
| 4.2 | Contraste de los componentes | Bordes de campos, iconos y barras del panel | 3:1 | |
| 4.3 | No depender solo del color | Errores, éxito y gráficos | Siempre hay texto o icono con nombre | |

## 5. Diseño responsive

| # | Qué se comprueba | Cómo | Resultado esperado | Estado |
|---|---|---|---|---|
| 5.1 | 320 px | DevTools > modo dispositivo con ancho 320 | Sin scroll horizontal de la página y sin texto ni botones cortados | |
| 5.2 | Tableta y escritorio | Anchos de 768 y 1280 px | La maquetación se adapta y no hay huecos raros | |
| 5.3 | Zoom al 200 % | Ctrl + + hasta 200 % con ventana de 1280 px | Todo sigue visible y usable, sin scroll horizontal | |
| 5.4 | Tablas en móvil | Listados a 320 px | Filas en tarjetas, o scroll solo dentro de la tabla (enfocable) | |
| 5.5 | Objetivos táctiles | Medir en DevTools | Botones, enlaces del menú y casillas de al menos 44 × 44 px | |
| 5.6 | Tamaños en `rem` | Buscar `px` en `font-size` | Ninguna fuente fijada en px | |

## 6. Certificado imprimible

| # | Qué se comprueba | Cómo | Resultado esperado | Estado |
|---|---|---|---|---|
| 6.1 | Vista de impresión | Ctrl + P en el certificado | Sin menú, botones ni pie; solo el certificado | |
| 6.2 | Tipografía y márgenes | Vista previa | Fuente con serifa de 11 a 12 pt y márgenes de 2 cm | |
| 6.3 | Bloque legal entero | Vista previa | Las menciones legales no se parten entre páginas | |
| 6.4 | Contenido del art. 24 | Leer el certificado | NIF y datos de donante y entidad, mención de beneficiaria del mecenazgo, fecha, importe, destino, irrevocabilidad y referencia `CERT-AAAA-NNNNNN` | |

## 7. Movimiento y extras

| # | Qué se comprueba | Cómo | Resultado esperado | Estado |
|---|---|---|---|---|
| 7.1 | Reducción de movimiento | DevTools > Rendering > `prefers-reduced-motion: reduce` | No hay animaciones | |
| 7.2 | Lector de pantalla (extra) | NVDA: alta de donante y certificado | Se entiende todo y se anuncian los errores | |

## 8. Herramienta automática

| # | Qué se comprueba | Cómo | Resultado esperado | Estado |
|---|---|---|---|---|
| 8.1 | axe en cada página | axe DevTools > Scan | 0 infracciones serias o críticas | |
| 8.2 | Pruebas automáticas | `npm test` | Todas en verde (incluidas las de vitest-axe si existen) | |

## Registro de la revisión

| Fecha | Persona | Páginas revisadas | Fallos encontrados | Corregidos |
|---|---|---|---|---|
| 15/12/2026 | | | | |
