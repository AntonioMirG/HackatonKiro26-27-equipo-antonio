---
inclusion: always
---

# Producto: donaciones económicas con certificado fiscal

## El reto
Hackathon Kiro AWS x Campus Digital FP (15-dic, entrega a las 12:00). Prototipo web para que una ONG registre donaciones en dinero y emita certificados válidos para que los donantes se deduzcan la donación en el IRPF (art. 24 de la Ley 49/2002). Desarrollo guiado por especificaciones (requisitos, diseño, tareas).

## Prioridad de alcance
Las mejoras y el desafío solo puntúan si el núcleo funciona. Completar el núcleo antes de empezar nada más.

### Núcleo obligatorio
- Ficha de la entidad: denominación, NIF y acogida al régimen fiscal de la Ley 49/2002.
- CRUD de donantes: nombre y apellidos o razón social, NIF, domicilio fiscal y consentimiento RGPD.
- Registro de donaciones en dinero: fecha, importe y forma de pago.
- Certificado individual imprimible con el contenido del art. 24 Ley 49/2002:
  - NIF y datos de identificación del donante y de la entidad.
  - Mención de que la entidad es beneficiaria del mecenazgo.
  - Fecha e importe de la donación.
  - Carácter irrevocable de la donación.

### Mejoras
- Certificado anual por donante (agrupa las donaciones de un ejercicio).
- Exportación a PDF, guardado en S3 privado y entregado con URL prefirmada.
- Histórico por donante (y donaciones periódicas si hay tiempo).

### Desafío
- Simulador de deducción IRPF: 80 % de los primeros 250 EUR, 40 % del resto, 45 % si el donante es recurrente (3 ejercicios consecutivos o más con donación a la misma entidad, importe igual o creciente).
- Exportación CSV para el modelo 182.

## Idioma y tono
- Interfaz, textos legales, comentarios y commits en español (España).
- Importes en EUR con formato es-ES (1.234,56 EUR). Fechas dd/mm/aaaa en pantalla, ISO 8601 en base de datos y API.
- Foco en las personas: lenguaje claro, mensajes de error útiles, sin jerga.

## Entregables (resumen)
Prototipo local con demo en escritorio y móvil, carpeta de specs, steering/skills, scripts, datos sintéticos, README con checklist de accesibilidad y responsive, y pitch de 3 minutos.

## Criterios de evaluación
Specs y uso de Kiro 20 %, funcionalidad 25 %, accesibilidad y responsive 20 %, protección de datos 10 %, impacto social 10 %, presentación 15 %.