# Pitch (3 minutos)

> Guion orientativo para la presentación. Entre corchetes, qué se enseña en pantalla. Ensayar al menos una vez con cronómetro.

| Tramo | Tiempo | Bloque |
|---|---|---|
| 0:00–0:20 | 20 s | Problema |
| 0:20–0:40 | 20 s | A quién ayuda |
| 0:40–1:50 | 70 s | Demo en 4 pasos |
| 1:50–2:15 | 25 s | Accesibilidad y protección de datos |
| 2:15–2:40 | 25 s | Cómo lo hemos construido con Kiro |
| 2:40–3:00 | 20 s | Impacto y cierre |

## 1. Problema (0:00–0:20)

"Cada enero, las ONG pequeñas dedican días a preparar a mano los certificados de donación. Si a un certificado le falta un dato que exige la Ley 49/2002, el donante no puede deducirse la donación en la renta. Muchas ONG no tienen ni el tiempo ni a nadie técnico para resolverlo."

## 2. A quién ayuda (0:20–0:40)

"Pensad en Lucía, voluntaria de una asociación de barrio que lleva las cuentas por las tardes. Necesita apuntar cada donación en un minuto y, cuando un donante se lo pide, darle un certificado correcto al momento. Y pensad en el donante: necesita ese papel para recuperar hasta el 80 % de los primeros 250 € que dona."

## 3. Demo en 4 pasos (0:40–1:50)

[Navegador a 1280 px. Datos de demostración cargados con `npm run seed`.]

1. **La ONG** (15 s). [Página pública `/`] "Esta es la página pública de la ONG, con su misión, contacto y botón Donar." [Ficha de la entidad] "Aquí la ONG guarda su NIF, que está acogida a la Ley 49/2002 y a qué destina las donaciones."
2. **El donante** (15 s). [Alta de donante] "Damos de alta a un donante. El NIF se valida al momento, y según sea DNI, NIE o CIF el formulario pide nombre y apellidos o razón social. Antes del botón aparece la información básica de protección de datos y la casilla sale sin marcar."
3. **La donación** (15 s). [Alta de donación] "Registramos 50 € por Bizum. Los importes se guardan en céntimos para que no haya errores de redondeo."
4. **El certificado** (25 s). [Certificado individual y vista previa de impresión] "Con un clic sale el certificado con todo lo que pide el artículo 24: los NIF de donante y entidad, la mención de entidad beneficiaria del mecenazgo, la fecha, el importe, el destino, el carácter irrevocable y un número correlativo. Se imprime limpio o se guarda en PDF." [Si da tiempo: `/panel`] "Y el panel de impacto muestra a la ONG lo recaudado por mes."

[Si hay tiempo extra: redimensionar la ventana a 320 px o activar la vista móvil del navegador.]

## 4. Accesibilidad y protección de datos (1:50–2:15)

"Todo se maneja solo con teclado y el foco siempre se ve. Los errores aparecen en un resumen que recibe el foco, cada gráfico tiene su tabla equivalente y la aplicación funciona desde 320 px de ancho. Hemos seguido WCAG 2.1 AA y lo hemos revisado con axe.
En protección de datos, la base jurídica es la obligación legal de emitir el certificado y presentar el modelo 182, no el consentimiento. Pedimos solo los datos necesarios, los NIF salen enmascarados en los listados y no usamos cookies ni analítica. Todos los datos de la demo son ficticios."

## 5. Cómo lo hemos construido con Kiro (2:15–2:40)

[Abrir `.kiro/` en el IDE]
"Empezamos por las reglas de proyecto: steering de producto, stack, accesibilidad, RGPD, AWS y estilo visual. Así Kiro cumple los criterios en cada pantalla sin tener que repetírselos. Después escribimos la spec: requisitos en formato EARS, un diseño que enlaza cada módulo con su requisito y una lista de tareas por bloques. Cada tarea es un commit pequeño, de modo que se puede seguir del requisito al código.
Todo corre en local con Node, Express, SQLite y React. AWS S3 queda como mejora opcional, con el bucket privado y URL prefirmadas, pensado para el Learner Lab."

> Ajustar este párrafo a lo que se haya hecho de verdad: si hay hooks en `.kiro/hooks/`, nombrarlos ("un hook que lanza los tests al guardar"). Si no los hay, no mencionarlos.

## 6. Impacto y cierre (2:40–3:00)

"Una ONG pequeña pasa de días de papeleo a un minuto por certificado, sin errores que le cuesten la deducción al donante. Cuanto más fácil es certificar, más gente repite su donación, y con el 45 % para donantes recurrentes eso es justo lo que la ley quiere premiar.
Somos [nombre/equipo]. Gracias."

## Preguntas probables del jurado

- **"¿El certificado es válido?"** Lleva todo el contenido del art. 24 de la Ley 49/2002. Los textos legales son un borrador orientativo y la ONG debe revisarlos y firmarlos.
- **"¿Por qué no pedís consentimiento?"** Porque la base jurídica es la obligación legal (art. 6.1.c del RGPD). La casilla solo deja constancia de que se ha leído la política.
- **"¿Qué pasa si borro un donante?"** Se borra todo en una sola operación, previa confirmación. En la vida real habría que conservar los datos fiscales durante el plazo legal.
- **"¿Y AWS?"** El núcleo funciona sin la nube, como pide el reto. S3 es opcional: bucket privado, Block Public Access, cifrado SSE-S3 y URL prefirmadas de 5 minutos. No se crea ningún rol IAM (solo LabRole).
