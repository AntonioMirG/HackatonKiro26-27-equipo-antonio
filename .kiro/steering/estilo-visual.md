---
inclusion: always
---

# Estilo visual: diseño gráfico suizo

Estilo tipográfico, limpio, con rejilla y espacio en blanco. Asimétrico y sin ornamentos. Texto alineado a la izquierda.

## Colores (variables CSS / Tailwind theme)
- --rojo: #D82C2C (acción principal, errores, acentos)
- --negro: #1A1A1A (texto principal, fondos oscuros; nunca #000)
- --blanco: #FFFFFF (fondo principal, tarjetas)
- --azul: #0033A0 (acento secundario, enlaces)
- --gris-claro: #F2F2F2 (fondos de sección, bordes)
- --gris-texto: #5A6362 (texto secundario sobre blanco)
- --gris-frio: #A9B2B1 (bordes; como texto SOLO sobre #1A1A1A)

## Tipografía
- "Helvetica Neue", Helvetica, Arial, sans-serif. Monoespaciada para importes/NIF: "JetBrains Mono", Consolas, monospace.
- Hero clamp(2.5rem,5vw,4rem) peso 700; H1 2.25rem; H2 1.5rem; cuerpo 1rem/1.6, máx. 72ch; etiquetas 0.875rem peso 500.

## Layout
- Rejilla de 12 columnas, gap 20px, max-width 1280px, padding lateral 1.5rem.
- Espaciado base 8px (20/40/80px). Secciones separadas clamp(4rem,8vw,8rem).
- Composición asimétrica; nada de 3 columnas iguales. Por debajo de 768px todo a 1 columna, sin scroll horizontal. Usa min-h-[100dvh], nunca h-screen.

## Componentes
- Botón primario: fondo #D82C2C, texto #FFFFFF, radio 8px, peso 600, padding 12px 20px. Hover: oscurecer 8%.
- Botón secundario: borde 1.5px #1A1A1A, texto #1A1A1A, fondo transparente.
- Tarjetas: fondo blanco, borde 1px #F2F2F2, radio 8px, sombra máx. 0 2px 8px rgba(0,0,0,.08).
- Inputs: label encima (nunca flotante), borde 1px, error debajo en rojo con texto.
- Foco visible SIEMPRE: outline 2px #0033A0 con offset 2px.
- Iconos: lucide-react. Sin emojis en la interfaz.

## Movimiento
- Solo opacity y transform, 200-300ms ease-out. Entrada: fade + translateY(16px), 420ms.
- Con prefers-reduced-motion: sin animaciones.

## Prohibido
- Degradados, sombras fuertes, imágenes externas (la app debe ir sin internet: usa SVG inline), lorem ipsum, clichés tipo "revoluciona"/"sin fisuras".

## Prioridad
WCAG 2.1 AA manda sobre la estética: contraste mínimo 4,5:1 en texto y 3:1 en bordes de controles.