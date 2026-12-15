---
inclusion: always
---

# Protección de datos (RGPD, LOPDGDD y LSSI)

## En todas las páginas
- Pie de página con enlaces a **Aviso legal** y **Política de privacidad** (rutas `/aviso-legal` y `/privacidad`), visibles en cada pantalla.
- Los textos legales son un **borrador orientativo** generado con Kiro, y así deben indicarlo de forma visible. No sustituyen asesoramiento jurídico.
- Identificar al responsable del tratamiento (la ONG, con datos ficticios en la demo), finalidad, plazo de conservación, destinatarios y derechos (acceso, rectificación, supresión, oposición, limitación, portabilidad).
- **Base jurídica: obligación legal (art. 6.1.c RGPD)**. La entidad debe emitir certificados y declarar los donativos (modelo 182) según la Ley 49/2002. No se basa en consentimiento.

## Formularios con datos personales
- Capa informativa básica antes del botón de envío (responsable, finalidad, derechos, enlace a la política).
- **Casilla sin marcar por defecto** con la etiqueta exacta "He leído la política de privacidad". Sin marcarla no se permite guardar el donante. Se guardan que se marcó, la fecha y la versión de la política.
- Recoger solo los datos necesarios (minimización): nombre o razón social, NIF y domicilio fiscal para el certificado. Nada más (sin teléfono ni fecha de nacimiento salvo necesidad demostrada).

## Datos sintéticos
- **Solo datos ficticios** en la demo, el seed y los tests. Nunca datos personales ni NIF reales.
- NIF de ejemplo con formato válido pero claramente inventados; documentar en el seed que son ficticios.
- Nombres, domicilios y emails de ejemplo inventados (por ejemplo calles y personas imaginarias).

## Extras que suman
- Registrar la versión de la política leída junto a la casilla.
- Consultar, exportar (JSON) y borrar los datos de un donante.
- Mostrar NIF parcialmente oculto en listados (`12345***Z`) y completo solo en la ficha y el certificado.

## Técnica
- No guardar datos personales en logs ni en `localStorage`.
- No incluir datos personales en nombres de objetos S3 (usar identificadores opacos) ni en URLs prefirmadas visibles.
- Sin analítica ni cookies de terceros. Si no hay cookies no hay banner, pero se explica en la política.