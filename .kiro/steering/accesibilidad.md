---
inclusion: always
---

# Accesibilidad y responsive (WCAG 2.1 AA)

Mínimo obligatorio en cada pantalla y componente que se genere.

## Reglas
- **Idioma**: `<html lang="es">` en `index.html`. Si un fragmento está en otro idioma, usar `lang` en ese elemento.
- **Teclado**: todo se puede usar solo con teclado, en orden lógico. Sin trampas de foco. Los modales devuelven el foco al disparador y se cierran con Escape.
- **Foco visible**: nunca `outline: none` sin sustituto. Usar un anillo de foco de al menos 2 px con contraste 3:1 frente al fondo (`focus-visible:ring-2 ring-offset-2`).
- **Contraste**: texto normal 4,5:1 como mínimo; texto grande y componentes de UI 3:1. No transmitir información solo con el color (añadir texto o icono).
- **Formularios**: cada campo con `<label for>` visible (no solo placeholder). Errores en texto, asociados con `aria-describedby`, `aria-invalid="true"` y un resumen de errores enfocable al enviar. Campos obligatorios indicados con texto ("obligatorio"). Usar `autocomplete` donde aplique.
- **Imágenes**: `alt` descriptivo; `alt=""` si son decorativas. Iconos con significado llevan texto accesible.
- **Encabezados**: un único `<h1>` por página, jerarquía sin saltos (h1, h2, h3).
- **Estructura semántica**: `<header>`, `<nav aria-label>`, `<main id="contenido">`, `<footer>`. Enlace "Saltar al contenido" como primer elemento enfocable.
- **Tablas**: `<caption>`, `<th scope>`. En móvil, apilar filas como tarjetas o permitir scroll solo dentro del contenedor de la tabla.
- **Cambios de página (SPA)**: al navegar, actualizar `document.title` y mover el foco al `<h1>`. Mensajes de estado (guardado, error) en una región `aria-live="polite"`.
- **Botones y enlaces**: enlaces navegan, botones ejecutan acciones. Texto descriptivo ("Descargar certificado de Ana Pérez", no "Pulsa aquí").
- **Movimiento**: respetar `prefers-reduced-motion` (sin animaciones obligatorias).

## Responsive
- Diseño mobile-first, correcto desde **320 px** hasta escritorio, sin scroll horizontal (`overflow-x` no oculto como parche).
- Objetivos táctiles de al menos 44 x 44 px (WCAG 2.5.5 como objetivo).
- Texto en `rem`; debe poder ampliarse al 200 % sin perder contenido ni funciones.
- Breakpoints Tailwind: base (móvil), `sm`, `md` (tableta), `lg` (escritorio).

## Extras si hay tiempo
Alto contraste, lectura fácil, reducción de movimiento, lectura en voz alta con la voz del navegador, prueba con lector de pantalla.

## Certificado imprimible
`@media print`: ocultar navegación y botones, fuente serif legible 11-12 pt, fondo blanco, márgenes de 2 cm, sin cortar el bloque legal entre páginas.

## Comprobación antes de dar una tarea de UI por terminada
1. Navegar entera con Tab/Shift+Tab y Enter/Espacio.
2. Revisar contraste y foco visible.
3. Probar a 320 px y al 200 % de zoom.
4. Pasar axe (extensión o `@axe-core/react`) sin errores graves.