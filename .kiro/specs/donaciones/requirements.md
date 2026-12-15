# Requirements Document

## Introduction

"Donaciones" es una aplicación web para que una ONG registre las donaciones en dinero que recibe y emita certificados fiscales con el contenido que exige el artículo 24 de la Ley 49/2002, de 23 de diciembre. Con ese certificado, las personas donantes pueden aplicar la deducción en el IRPF. El proyecto es el prototipo del Hackathon Kiro AWS × Campus Digital FP (entrega a las 12:00 del 15-dic) y se construye con desarrollo guiado por especificaciones.

Los requisitos se agrupan por prioridad. **Solo puntúan las mejoras y el desafío si el núcleo funciona**, por lo que el orden de implementación es: Núcleo → Mejoras → Desafío → Opcional.

| Prioridad | Requisitos | Contenido |
|---|---|---|
| **NÚCLEO** (obligatorio) | 1 a 17, 26 a 30 | Entidad, donantes, donaciones, certificado individual imprimible, datos de demostración, RGPD, accesibilidad, responsive, seguridad base, rendimiento, pruebas, página pública de la entidad, flujo público de donación y descarga del certificado, y panel de impacto |
| **MEJORAS** | 18 a 22 | Certificado anual, PDF en S3 con URL prefirmada, script del bucket, histórico por donante, derechos RGPD del donante |
| **DESAFÍO** | 23 y 24 | Simulador de deducción IRPF y exportación CSV para el modelo 182 |
| **OPCIONAL** (solo si da tiempo) | 25 | Plantilla CloudFormation con VPC y VPC Gateway Endpoint de S3 |

Todos los requisitos están numerados (Requisito N, criterio N.M) para poder referenciarlos desde `design.md` y `tasks.md`. Cada requisito de Núcleo, Mejoras y Desafío lleva su etiqueta de prioridad en el título.

### Aviso sobre los textos legales

Los textos legales de la aplicación (aviso legal, política de privacidad, información básica de formularios y texto del certificado) son un **borrador orientativo generado con Kiro**. No sustituyen el asesoramiento jurídico, y la aplicación lo indica de forma visible (Requisito 14).

### Supuestos

- La aplicación atiende a **una sola entidad** (una ONG). Por tanto, "la misma entidad" de la regla de recurrencia siempre se cumple.
- La aplicación es un prototipo local de demostración sin autenticación de usuarios. El acceso al sistema queda fuera de alcance.
- Importe máximo por donación: 1.000.000,00 EUR, para detectar errores de tecleo.
- La base jurídica del tratamiento de los datos del Donante es la **obligación legal** (artículo 6.1.c del RGPD): la Entidad debe emitir el certificado y declarar los donativos en el modelo 182 según la Ley 49/2002. Por tanto, el tratamiento no se basa en el consentimiento. La casilla del alta de Donante es solo un reconocimiento de lectura de la política de privacidad (Aceptación_de_Política), sin marcar por defecto, y sin ella no se guarda el Donante.
- El domicilio fiscal del Donante se guarda en campos separados (dirección, código postal y municipio). El código de provincia del modelo 182 se deriva de los dos primeros dígitos del código postal.
- La Referencia_de_Certificado es un número correlativo por Ejercicio que se asigna al emitir el Certificado por primera vez. El Contador_de_Certificados de un Ejercicio es compartido por los Certificado_Individual y los Certificado_Anual de ese Ejercicio.
- Fuera de alcance: donaciones en especie, donaciones periódicas automatizadas, envío de certificados por correo, presentación telemática del modelo 182 ante la AEAT y deducciones autonómicas.
- El briefing del hackathon define un recorrido de cuatro pasos: la ONG se da a conocer (logo, misión y contacto), la persona dona (se registra y dona), descarga el certificado (en pantalla y en PDF) y la ONG ve su impacto (cuadro de mando). Los Requisitos 28, 29 y 30 cubren ese recorrido dentro del núcleo, y el PDF sigue siendo una mejora posterior (Requisito 19).
- La zona pública de la Aplicación está formada por las rutas `/`, `/donar`, `/certificado/:token`, `/aviso-legal` y `/privacidad`. El área de gestión (ficha de la Entidad, donantes, donaciones y panel) no tiene autenticación en este prototipo local.
- El pago de la zona pública es simulado: no hay pasarela de pago ni cargo real.
- Una Donación registrada desde la zona pública queda como Donación_Pendiente_de_Cobro y **no emite Certificado al donar**. El Certificado, y con él la Referencia_de_Certificado correlativa, solo se emite cuando la Entidad marca la Donación como cobrada desde el área de gestión (Requisito 29, criterio 11). Las Donaciones registradas desde el área de gestión nacen como Donación_Cobrada.
- Solo las Donaciones_Cobradas cuentan en el Panel_de_Impacto (Requisito 30) y en el CSV del Modelo_182 (Requisito 24). El Simulador_IRPF implementado (Requisito 23) no consulta Donaciones; el filtro de Donaciones_Cobradas se aplicará en su ampliación futura. El número de Donantes del panel es el de Donantes con al menos una Donación_Cobrada.
- El logo de la Entidad es una imagen SVG ficticia incluida en la Interfaz, y el correo y el teléfono de contacto de la Entidad son ficticios.
- Según el briefing, la demostración corre completa en localhost sin servicios cloud externos. Por tanto, el Almacén_S3 (Requisitos 19 y 20) es una mejora posterior, y todos los requisitos del núcleo funcionan sin AWS.
- Fuente de las condiciones de la deducción: manual práctico de la Agencia Tributaria para IRPF 2025 (apartado "Porcentajes de deducción" de donativos a entidades de la Ley 49/2002), con las reglas vigentes desde 2024. En ellas, el 45 % se aplica **solo a la parte de la base que excede de 250 EUR** y exige donativos a la misma entidad en tres ejercicios consecutivos, con importe igual o superior al del ejercicio anterior en cada uno. `design.md` debe volver a contrastar estas condiciones con la fuente oficial antes de implementarlas.

## Glossary

- **Aplicación**: el conjunto formado por la Interfaz y la API.
- **Interfaz**: aplicación web de frontend (React) que usa la persona usuaria de la ONG.
- **API**: servicio de backend (Express) que expone los recursos REST bajo `/api`.
- **Base_de_Datos**: base SQLite local (`data/app.db`) donde la API guarda entidad, donantes y donaciones.
- **Entidad**: la ONG que recibe las donaciones y emite los certificados. Es única en la Aplicación.
- **Régimen_Fiscal_49_2002**: acogida de la Entidad al régimen fiscal especial de entidades sin fines lucrativos y de incentivos fiscales al mecenazgo de la Ley 49/2002.
- **Donante**: persona física o jurídica que realiza donaciones a la Entidad.
- **Donación**: aportación en dinero de un Donante a la Entidad, con fecha, importe y forma de pago.
- **Donación_Pendiente_de_Cobro**: Donación con `status = 'pending'`. Nace así toda Donación registrada desde la zona pública con Pago_Simulado y todavía no confirmada como cobrada por la Entidad. No tiene Certificado ni Referencia_de_Certificado y no cuenta en el Panel_de_Impacto, en el Modelo_182.
- **Donación_Cobrada**: Donación con `status = 'paid'`. Nace así toda Donación registrada desde el área de gestión, y una Donación_Pendiente_de_Cobro pasa a este estado cuando la Entidad la marca como cobrada. Solo una Donación_Cobrada puede tener Certificado.
- **Ejercicio**: año natural (1 de enero a 31 de diciembre) de la fecha de una Donación.
- **NIF**: número de identificación fiscal español. Incluye DNI, NIE y CIF.
- **Validador_NIF**: componente que comprueba el formato y el dígito o letra de control de un NIF y lo clasifica como DNI, NIE o CIF.
- **Naturaleza_Jurídica**: "física" si el NIF es DNI o NIE, y "jurídica" si es CIF.
- **Céntimo**: unidad entera en la que se guardan los importes (1 EUR = 100 céntimos).
- **Domicilio_Fiscal**: domicilio del Donante, guardado en tres campos separados: dirección, código postal (exactamente 5 dígitos) y municipio.
- **Código_de_Provincia**: código de 2 dígitos ("01" a "52") deducido de los dos primeros dígitos del código postal del Domicilio_Fiscal del Donante.
- **Aceptación_de_Política**: reconocimiento de haber leído la política de privacidad, que la persona usuaria marca en una casilla sin marcar por defecto con la etiqueta "He leído la política de privacidad". No es un consentimiento ni una base jurídica del tratamiento: la base jurídica es la obligación legal del artículo 6.1.c del RGPD.
- **Obligación_Legal**: obligación de la Entidad, derivada de la Ley 49/2002, de emitir certificados de donación y de declarar los donativos recibidos en el Modelo_182. Es la base jurídica (artículo 6.1.c del RGPD) del tratamiento de los datos del Donante.
- **Versión_de_Política**: identificador de la versión de la política de privacidad que el Donante reconoció haber leído.
- **Certificado_Individual**: documento que acredita una única Donación con el contenido del artículo 24 de la Ley 49/2002.
- **Certificado_Anual**: documento que agrupa todas las Donaciones de un Donante en un Ejercicio con el contenido del artículo 24 de la Ley 49/2002.
- **Certificado**: término genérico para Certificado_Individual y Certificado_Anual.
- **Referencia_de_Certificado**: identificador del Certificado con el formato `CERT-AAAA-NNNNNN`, donde `AAAA` es el Ejercicio y `NNNNNN` es el número correlativo del Contador_de_Certificados de ese Ejercicio. Se asigna y se guarda la primera vez que se emite el Certificado (para una Donación pública, cuando la Entidad marca la Donación como cobrada y se consulta el Certificado), no se deriva de ningún identificador de Donación o de Donante y no contiene datos personales.
- **Contador_de_Certificados**: contador persistente, uno por Ejercicio, que empieza en 000001 y avanza de uno en uno cada vez que se emite por primera vez un Certificado de ese Ejercicio.
- **Generador_PDF**: componente de la API que genera el Certificado en formato PDF.
- **Almacén_S3**: bucket privado de Amazon S3 en us-east-1 donde se guardan los PDF de los Certificados.
- **URL_Prefirmada**: URL temporal de Amazon S3 que permite descargar un objeto privado durante 300 segundos.
- **Script_Bucket**: script de AWS CLI (PowerShell y sh) o plantilla CloudFormation que crea el Almacén_S3.
- **Learner_Lab**: entorno AWS Academy Learner Lab, sin creación de IAM, con el rol LabRole, región us-east-1 y credenciales temporales con session token.
- **Seed**: script que carga en la Base_de_Datos datos de demostración ficticios.
- **Simulador_IRPF**: página `/simulador` de la Interfaz y su función pura `calcDeduction` (`frontend/src/lib/irpf.js`), que calculan en el navegador la deducción orientativa en el IRPF a partir de un importe anual y de la recurrencia que declara la persona usuaria.
- **Base_de_Deducción**: importe anual donado a la Entidad que la persona usuaria introduce en el Simulador_IRPF y sobre el que se calcula la deducción.
- **Donante_Recurrente**: Donante que en el Ejercicio de cálculo y en los dos Ejercicios inmediatamente anteriores donó a la Entidad, con un total anual en cada Ejercicio igual o superior al del Ejercicio anterior. En el Simulador_IRPF esta condición la declara la persona usuaria con una casilla; su detección automática a partir de las Donaciones registradas es una ampliación futura (Requisito 23) y la aplicará el Exportador_182 (Requisito 24.3).
- **Exportador_182**: componente que genera el CSV de apoyo para el modelo 182.
- **Modelo_182**: declaración informativa de donativos, donaciones y aportaciones recibidas, que presenta la Entidad ante la Agencia Tributaria.
- **Pie_Legal**: pie de página con enlaces a `/aviso-legal` y `/privacidad`.
- **Región_de_Estado**: región `aria-live="polite"` donde la Interfaz anuncia mensajes de guardado y de error.
- **Resumen_de_Errores**: bloque enfocable al enviar un formulario que lista los errores de validación con enlaces a cada campo.
- **Página_Pública**: página de la Interfaz en la ruta `/`, accesible sin autenticación, que presenta la Entidad con los datos de su ficha y ofrece el acceso a la donación.
- **Token_de_Certificado**: cadena aleatoria opaca de al menos 128 bits de entropía, generada por la API con un generador criptográfico, que se guarda en la Donación pública (columna `public_token` de `donations`) y da acceso en `/certificado/:token` al estado de pendiente de cobro y, una vez cobrada, al Certificado_Individual de esa Donación. No deriva de identificadores ni de datos personales.
- **Pago_Simulado**: pago de la zona pública que no usa pasarela de pago ni realiza ningún cargo real, y que la Interfaz identifica como simulado.
- **Panel_de_Impacto**: página de la Interfaz en la ruta `/panel` que muestra datos agregados de las Donaciones, sin datos personales salvo las 5 últimas Donaciones (nombre o razón social y NIF parcialmente oculto).

---

## Requirements

# NÚCLEO OBLIGATORIO

## Requisitos funcionales del núcleo

### Requirement 1: Ficha de la entidad [NÚCLEO]

**User Story:** Como persona responsable de la ONG, quiero ver y editar la ficha de la Entidad, para que los certificados lleven los datos correctos de la Entidad.

#### Acceptance Criteria

1. WHEN la persona usuaria abre la ficha de la Entidad, THE Interfaz SHALL mostrar, en un máximo de 2 segundos, los valores guardados de denominación, NIF, domicilio, destino de las donaciones y el estado de acogida al Régimen_Fiscal_49_2002.
2. WHEN la persona usuaria guarda cambios en la ficha de la Entidad con datos válidos, THE API SHALL persistir en la Base_de_Datos los cinco campos de la ficha (denominación, NIF, domicilio, destino de las donaciones y acogida al Régimen_Fiscal_49_2002) y devolver la ficha actualizada con esos mismos cinco campos en un máximo de 2 segundos.
3. WHEN la persona usuaria guarda la ficha de la Entidad, THE API SHALL validar el NIF con el Validador_NIF, ignorando mayúsculas/minúsculas, espacios y guiones, y guardarlo en mayúsculas sin espacios ni guiones.
4. IF el NIF de la Entidad no supera la validación del Validador_NIF, THEN THE API SHALL rechazar la petición con código HTTP 400 y un mensaje de error en español que indique que el NIF no es válido, y SHALL conservar sin cambios la ficha guardada anteriormente.
5. IF la denominación, el NIF, el domicilio o el destino de las donaciones llega vacío o compuesto solo por espacios en blanco, THEN THE API SHALL rechazar la petición con código HTTP 400 y un mensaje de error en español que indique cada campo afectado, y SHALL conservar sin cambios la ficha guardada anteriormente.
6. IF la denominación supera los 150 caracteres, el domicilio supera los 250 caracteres o el destino de las donaciones supera los 500 caracteres, THEN THE API SHALL rechazar la petición con código HTTP 400 y un mensaje de error en español que indique el campo afectado y su longitud máxima, y SHALL conservar sin cambios la ficha guardada anteriormente.
7. THE Interfaz SHALL ofrecer el campo "Acogida al régimen fiscal de la Ley 49/2002" como casilla con etiqueta visible y un texto de estado que muestre "Acogida" cuando la casilla está marcada y "No acogida" cuando no lo está, y SHALL actualizar ese texto en el mismo instante en que cambia la casilla.
8. THE Interfaz SHALL ofrecer el campo "Destino de las donaciones" como campo de texto obligatorio, de 1 a 500 caracteres, con etiqueta visible, cuyo contenido se usa en el Certificado como finalidad específica a la que se aplican las donaciones.
9. IF la ficha de la Entidad no existe o tiene vacío alguno de los campos denominación, NIF, domicilio o destino de las donaciones, THEN THE Interfaz SHALL mostrar un aviso que liste los nombres de los datos que faltan y un enlace a la ficha para completarlos.
10. IF la API no puede guardar la ficha de la Entidad por un fallo interno o de la Base_de_Datos, THEN THE API SHALL responder con un error que indique que no se pudo guardar y SHALL conservar sin cambios la ficha guardada anteriormente, y THE Interfaz SHALL anunciar el error en la Región_de_Estado y conservar en el formulario los valores que la persona usuaria había escrito.
11. WHEN la API confirma que la ficha de la Entidad se ha guardado, THE Interfaz SHALL anunciar un mensaje de guardado correcto en la Región_de_Estado y mostrar en el formulario los valores devueltos por la API.
12. IF la API rechaza el guardado de la ficha de la Entidad por errores de validación, THEN THE Interfaz SHALL mostrar un Resumen_de_Errores enfocable que liste todos los errores devueltos, con un enlace a cada campo afectado, y SHALL conservar en el formulario los valores que la persona usuaria había escrito.

### Requirement 2: Validación de NIF [NÚCLEO]

**User Story:** Como persona responsable de la ONG, quiero que se compruebe el NIF al introducirlo, para evitar certificados con datos fiscales erróneos.

#### Acceptance Criteria

1. WHEN se recibe un NIF de 30 caracteres o menos, THE Validador_NIF SHALL normalizarlo antes de validarlo, convirtiendo las letras a mayúsculas y eliminando todos los espacios en blanco (incluidos los de los extremos) y todos los guiones.
2. WHEN se recibe un NIF normalizado de 9 caracteres cuyo primer carácter es un dígito (8 dígitos y una letra), THE Validador_NIF SHALL aceptarlo como DNI solo si la letra es la que corresponde al resto de dividir el número de 8 dígitos entre 23, según la tabla oficial de letras "TRWAGMYFPDXBNJZSQVHLCKE" (resto 0 = T, resto 22 = E).
3. WHEN se recibe un NIF normalizado de 9 caracteres cuyo primer carácter es X, Y o Z (letra inicial, 7 dígitos y una letra), THE Validador_NIF SHALL aceptarlo como NIE solo si, tras sustituir la letra inicial por 0 (X), 1 (Y) o 2 (Z), la letra final es la que corresponde al resto de dividir el número resultante de 8 dígitos entre 23, según la misma tabla del criterio 2.
4. WHEN se recibe un NIF normalizado de 9 caracteres cuyo primer carácter es una de las letras A, B, C, D, E, F, G, H, J, N, P, Q, R, S, U, V o W (letra de entidad, 7 dígitos y carácter de control), THE Validador_NIF SHALL aceptarlo como CIF solo si el carácter de control es correcto. El carácter de control correcto se calcula así: se suman los dígitos de las posiciones pares (2.ª, 4.ª y 6.ª de los 7 dígitos) y las cifras del doble de cada dígito de las posiciones impares (1.ª, 3.ª, 5.ª y 7.ª); el dígito de control es (10 − (suma mod 10)) mod 10, y la letra de control equivalente es la que ocupa esa posición en la secuencia "JABCDEFGHI" (0 = J, 9 = I). El carácter de control debe ser una letra si la letra de entidad es N, P, Q, R, S o W; debe ser un dígito si es A, B, E o H; y puede ser cualquiera de los dos si es C, D, F, G, J, U o V.
5. IF el NIF recibido no es una cadena de texto, está vacío tras normalizarlo, supera los 30 caracteres antes de normalizarlo, tiene una longitud distinta de 9 caracteres tras normalizarlo, empieza por una letra no admitida (incluidas K, L y M), no encaja en el formato de DNI, NIE o CIF, o su carácter de control es incorrecto, THEN THE Validador_NIF SHALL devolver un resultado inválido con un motivo en español que la Interfaz pueda mostrar, sin lanzar excepciones y sin modificar ningún dato guardado.
6. THE Validador_NIF SHALL distinguir en el motivo del resultado inválido al menos estos cuatro casos: campo vacío, longitud o caracteres no admitidos, formato no reconocido y control incorrecto, sin incluir el NIF completo en el texto del motivo.
7. WHEN el NIF es válido, THE Validador_NIF SHALL devolver su forma normalizada, su tipo (DNI, NIE o CIF) y su Naturaleza_Jurídica ("física" para DNI y NIE, "jurídica" para CIF).
8. FOR ALL NIF válidos, THE Validador_NIF SHALL producir el mismo resultado (validez, tipo y Naturaleza_Jurídica) al validar el NIF original, con cualquier combinación de minúsculas, espacios y guiones, y al validar su forma normalizada, y la normalización aplicada a una forma ya normalizada SHALL devolverla sin cambios (idempotencia de la normalización).
9. FOR ALL cadenas generadas con formato de DNI (8 dígitos y una letra) cuya letra de control es distinta de la correcta, THE Validador_NIF SHALL devolver un resultado inválido (propiedad de condición de error).
10. FOR ALL cadenas generadas con formato de DNI (8 dígitos y una letra) cuya letra de control es la correcta, THE Validador_NIF SHALL devolver un resultado válido de tipo DNI y Naturaleza_Jurídica "física" (propiedad complementaria de la anterior).

### Requirement 3: Alta y consulta de donantes [NÚCLEO]

**User Story:** Como persona responsable de la ONG, quiero dar de alta y consultar donantes, para asociar cada donación a la persona que la realiza.

#### Acceptance Criteria

1. WHEN la persona usuaria envía el formulario de alta de un Donante con todos los datos válidos y la Aceptación_de_Política marcada, THE API SHALL guardar el Donante con el NIF normalizado (en mayúsculas y sin espacios ni guiones), el Domicilio_Fiscal en tres campos separados (dirección, código postal y municipio), el estado de la Aceptación_de_Política, la fecha y hora de la Aceptación_de_Política en formato ISO 8601 y la Versión_de_Política vigente, y devolver el recurso creado con código HTTP 201.
2. THE Interfaz SHALL pedir para un Donante persona física el nombre (de 1 a 50 caracteres) y los apellidos (de 1 a 100 caracteres) por separado, y para un Donante persona jurídica la razón social (de 1 a 120 caracteres).
3. THE Interfaz SHALL pedir el NIF, el Domicilio_Fiscal en tres campos separados, cada uno con su propia etiqueta visible (dirección de 1 a 150 caracteres, código postal de exactamente 5 dígitos y municipio de 1 a 60 caracteres) y la casilla de Aceptación_de_Política, sin marcar por defecto y con etiqueta visible, como únicos datos del Donante.
4. WHEN la persona usuaria sale del campo NIF con un NIF válido, THE Interfaz SHALL deducir la Naturaleza_Jurídica del Validador_NIF, mostrar los campos de nombre y apellidos (DNI o NIE) o de razón social (CIF), y anunciar en la Región_de_Estado el tipo de campos mostrados.
5. IF el NIF del Donante no es válido según el Validador_NIF, THEN THE API SHALL rechazar la petición con código HTTP 400 y el código de error `INVALID_NIF`, sin guardar ningún dato del Donante.
6. IF ya existe un Donante con el mismo NIF normalizado, THEN THE API SHALL rechazar la petición con código HTTP 409 y un mensaje que indique que el NIF ya está registrado, sin guardar ni modificar ningún Donante.
7. IF el código postal no tiene exactamente 5 dígitos, algún campo obligatorio está vacío o algún texto supera su longitud máxima, THEN THE API SHALL rechazar la petición con código HTTP 400, devolver en una única respuesta un mensaje por cada campo erróneo que identifique el campo, y no guardar ningún dato del Donante.
8. THE Interfaz SHALL mostrar el listado de Donantes ordenado alfabéticamente (orden es-ES, ascendente) por apellidos y nombre o por razón social, con nombre o razón social, NIF parcialmente oculto (los 5 primeros caracteres, `***` y el último carácter, por ejemplo `12345***Z`) y número de Donaciones (entero igual o mayor que 0); si no hay ningún Donante, la Interfaz SHALL mostrar un mensaje que lo indique y un enlace al alta.
9. THE Interfaz SHALL mostrar el NIF completo solo en la ficha del Donante y en el Certificado.
10. WHEN la persona usuaria escribe en el campo de búsqueda, THE Interfaz SHALL, en un máximo de 1 segundo, filtrar el listado de Donantes con los que contengan el texto, sin distinguir mayúsculas ni tildes, en el nombre, los apellidos, la razón social o los caracteres visibles del NIF, y anunciar en la Región_de_Estado el número de coincidencias; si el campo queda vacío, la Interfaz SHALL mostrar el listado completo.
11. IF la Aceptación_de_Política no está marcada en la petición de alta, THEN THE API SHALL rechazar la petición con código HTTP 400, el código de error `POLICY_ACK_REQUIRED` y un mensaje que indique que hay que marcar que se ha leído la política de privacidad, sin guardar ningún dato del Donante.
12. IF la API rechaza el alta o no responde, THEN THE Interfaz SHALL conservar los datos introducidos (salvo la casilla de Aceptación_de_Política, que la persona usuaria debe volver a marcar si la petición no se pudo enviar), mostrar el Resumen_de_Errores con un enlace a cada campo erróneo y un texto de error asociado a cada campo, mover el foco al Resumen_de_Errores y anunciar en la Región_de_Estado que el Donante no se ha guardado.
13. WHEN la API devuelve el código HTTP 201 al alta, THE Interfaz SHALL anunciar en la Región_de_Estado que el Donante se ha guardado y mostrar la ficha del Donante creado.

### Requirement 4: Edición y baja de donantes [NÚCLEO]

**User Story:** Como persona responsable de la ONG, quiero corregir o eliminar los datos de un donante, para mantener los datos exactos y atender su derecho de supresión.

#### Acceptance Criteria

1. WHEN la persona usuaria guarda cambios en un Donante con datos válidos, THE API SHALL actualizar el Donante (con la dirección, el código postal y el municipio del Domicilio_Fiscal como campos separados), devolver el recurso actualizado con código HTTP 200 y conservar sin cambios las Donaciones asociadas al Donante.
2. WHEN la persona usuaria cambia el NIF de un Donante, THE API SHALL aplicar la misma validación de NIF que en el alta (código HTTP 400 y código de error `INVALID_NIF` si no es válido) y la misma comprobación de unicidad (código HTTP 409 si el NIF ya pertenece a otro Donante), sin considerar conflicto que el NIF coincida con el que ya tenía el propio Donante.
3. WHEN la persona usuaria solicita eliminar un Donante, THE Interfaz SHALL mostrar un diálogo de confirmación que indique el nombre o la razón social del Donante y el número de Donaciones que se eliminarán con él, con un botón "Cancelar" y un botón de confirmación, y con el foco inicial en "Cancelar".
4. WHEN la persona usuaria confirma la eliminación, THE API SHALL eliminar el Donante y todas sus Donaciones de la Base_de_Datos en una única operación indivisible (se eliminan todos los registros o ninguno) y devolver código HTTP 204 sin cuerpo.
5. IF el identificador del Donante no existe, THEN THE API SHALL devolver código HTTP 404 y el código de error `DONOR_NOT_FOUND`, tanto al editar como al eliminar, sin modificar la Base_de_Datos.
6. WHEN el diálogo de confirmación se cierra por confirmación, por el botón "Cancelar" o con la tecla Escape, THE Interfaz SHALL devolver el foco al botón que lo abrió; si ese botón ya no existe porque el Donante se ha eliminado, THE Interfaz SHALL mover el foco al `<h1>` de la página del listado de Donantes.
7. IF al guardar cambios falta algún campo obligatorio (incluidos la dirección, el código postal y el municipio del Domicilio_Fiscal) o el código postal no tiene 5 dígitos, THEN THE API SHALL rechazar la petición con código HTTP 400 y un mensaje por cada campo erróneo, y dejar el Donante sin modificar.
8. WHEN la edición o la eliminación de un Donante termina con éxito, THE Interfaz SHALL anunciar el resultado en la Región_de_Estado y, tras eliminar, volver al listado de Donantes sin mostrar el Donante eliminado.
9. IF la API devuelve un error al editar o eliminar un Donante, THEN THE Interfaz SHALL mantener visibles el formulario con los valores introducidos o el diálogo de confirmación, y mostrar un mensaje en español que indique qué ha fallado y cómo corregirlo, anunciado en la Región_de_Estado (con Resumen_de_Errores enfocable si el error es de validación de campos).

### Requirement 5: Información RGPD y aceptación de la política de privacidad en el alta de donantes [NÚCLEO]

**User Story:** Como donante, quiero saber quién trata mis datos, con qué base jurídica y para qué, y dejar constancia de que he leído la política de privacidad, para conocer mis derechos.

#### Acceptance Criteria

1. THE Interfaz SHALL mostrar en el formulario de alta de Donante, inmediatamente antes del botón de envío y sin ningún otro control entre ambos, una capa informativa básica con cinco elementos: la denominación de la Entidad como responsable del tratamiento, la finalidad del tratamiento (registrar donaciones, emitir Certificados y declarar los donativos en el Modelo_182), la base jurídica (Obligación_Legal, artículo 6.1.c del RGPD, derivada de la Ley 49/2002), los derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad, y un enlace con texto descriptivo a `/privacidad`.
2. THE Interfaz SHALL mostrar la casilla de Aceptación_de_Política sin marcar cada vez que se abre el formulario de alta, con una etiqueta visible asociada a la casilla cuyo texto es exactamente "He leído la política de privacidad", seguido en la misma etiqueta del texto "obligatorio".
3. IF la casilla de Aceptación_de_Política no está marcada al enviar el formulario, THEN THE Interfaz SHALL no enviar los datos a la API, mostrar un error en texto en el Resumen_de_Errores con un enlace a la casilla, mover el foco al Resumen_de_Errores, asociar el mismo error a la casilla mediante `aria-invalid="true"` y `aria-describedby`, y conservar los demás valores ya escritos en el formulario.
4. IF la API recibe una petición de alta de Donante en la que la Aceptación_de_Política falta, no es el valor booleano verdadero o es falso, THEN THE API SHALL rechazar la petición con código HTTP 400 y el código de error `POLICY_ACK_REQUIRED`, con el cuerpo de error común `{ "error": { "code", "message" } }`, y no guardar ningún dato del Donante en la Base_de_Datos.
5. WHEN la API guarda un Donante con la Aceptación_de_Política marcada, THE API SHALL registrar junto al Donante, en la misma operación de guardado, el estado de la Aceptación_de_Política, la fecha y hora de la Aceptación_de_Política en formato ISO 8601 en UTC generada por la API con su propio reloj (ignorando cualquier fecha enviada por el cliente) y la Versión_de_Política vigente, que es un texto no vacío de 1 a 20 caracteres.
6. WHEN la Interfaz muestra la ficha de un Donante, THE Interfaz SHALL mostrar la fecha de la Aceptación_de_Política en formato dd/mm/aaaa y la Versión_de_Política reconocida, ambas con etiqueta de texto visible.
7. THE Aplicación SHALL recoger de cada Donante solo nombre y apellidos o razón social, NIF y Domicilio_Fiscal (dirección, código postal y municipio como campos separados), además del estado, la fecha y la Versión_de_Política de la Aceptación_de_Política, y SHALL no mostrar ningún otro campo de datos personales en el formulario.
8. IF la API recibe en el alta de un Donante campos de datos personales distintos de los permitidos en el criterio 7, THEN THE API SHALL descartarlos sin guardarlos y guardar solo los campos permitidos.
9. IF la Base_de_Datos no puede completar el guardado del Donante junto con los datos de su Aceptación_de_Política, THEN THE API SHALL no guardar ni el Donante ni parte de sus datos de Aceptación_de_Política, y devolver un error que indique que no se pudo guardar y que se puede reintentar.
10. WHEN la API confirma el guardado de un Donante, THE Interfaz SHALL anunciar en la Región_de_Estado un mensaje de confirmación de que el Donante y su Aceptación_de_Política se han guardado.
11. THE Interfaz SHALL describir la casilla de Aceptación_de_Política como reconocimiento de lectura de la política de privacidad, sin usar la palabra "consentimiento" en su etiqueta ni en su capa informativa, e indicar en la capa informativa que el tratamiento se basa en una Obligación_Legal.

### Requirement 6: Registro de donaciones [NÚCLEO]

**User Story:** Como persona responsable de la ONG, quiero registrar las donaciones en dinero de cada donante, para tener constancia de fecha, importe y forma de pago.

#### Acceptance Criteria

1. WHEN la persona usuaria envía el formulario de Donación y la fecha, el importe, la forma de pago y el Donante cumplen los criterios 4, 5, 6 y 7, THE API SHALL guardar la Donación vinculada a ese Donante y devolver los datos de la Donación guardada con código HTTP 201.
2. THE Interfaz SHALL pedir en el formulario de Donación el Donante, la fecha (mostrada como dd/mm/aaaa), el importe en EUR y la forma de pago, indicando con el texto "obligatorio" que los cuatro campos son obligatorios, y SHALL mostrar el Donante preseleccionado cuando se llega desde la ficha del Donante.
3. THE Interfaz SHALL ofrecer como únicas formas de pago: transferencia bancaria, tarjeta, domiciliación bancaria, efectivo y Bizum.
4. IF la fecha de la Donación falta, no tiene el formato ISO 8601 de fecha (aaaa-mm-dd), no existe en el calendario (por ejemplo 2025-02-30) o es posterior a la fecha actual de la zona horaria Europe/Madrid, THEN THE API SHALL rechazar la petición con código HTTP 400 y el código de error `INVALID_DATE`, sin guardar la Donación. Una fecha igual a la fecha actual es válida.
5. IF el importe falta, no es un número entero de Céntimos, es menor que 1 Céntimo (0,01 EUR) o es mayor que 100.000.000 Céntimos (1.000.000,00 EUR), THEN THE API SHALL rechazar la petición con código HTTP 400 y el código de error `INVALID_AMOUNT`, sin guardar la Donación. Los importes de 1 Céntimo y de 100.000.000 Céntimos son válidos.
6. IF la forma de pago falta o no es una de las cinco admitidas en el criterio 3, THEN THE API SHALL rechazar la petición con código HTTP 400 y el código de error `INVALID_PAYMENT_METHOD`, sin guardar la Donación.
7. IF el identificador del Donante falta o no corresponde a ningún Donante existente, THEN THE API SHALL rechazar la petición con código HTTP 404 y el código de error `DONOR_NOT_FOUND`, sin guardar la Donación.
8. THE API SHALL guardar el importe de cada Donación como número entero de Céntimos, sin pérdida ni redondeo respecto al importe introducido.
9. WHEN la persona usuaria introduce un importe en notación es-ES (punto como separador de miles opcional y coma como separador decimal, con 0 a 2 decimales, por ejemplo `1.234,56`, `1234,5` o `1234`), THE Interfaz SHALL convertirlo a Céntimos exactos antes de enviarlo a la API (`1.234,56` equivale a 123.456 Céntimos).
10. WHEN la API confirma que la Donación se ha guardado, THE Interfaz SHALL anunciar en la Región_de_Estado un mensaje de confirmación que incluya el importe con formato es-ES (por ejemplo 1.234,56 EUR) y la fecha en formato dd/mm/aaaa.
11. IF al enviar el formulario de Donación el importe tiene más de 2 decimales o caracteres no numéricos, o falta algún campo obligatorio, THEN THE Interfaz SHALL no enviar la petición a la API, mostrar el Resumen_de_Errores enfocado con un enlace al campo de cada error, marcar cada campo erróneo con `aria-invalid="true"` y un texto de error asociado, y conservar los valores ya introducidos.
12. IF la API rechaza la Donación con un error de validación o no responde en 10 segundos, THEN THE Interfaz SHALL anunciar en la Región_de_Estado un mensaje que indique el motivo del fallo y cómo corregirlo o reintentarlo, conservar los valores introducidos y no mostrar la Donación como guardada.
13. IF no existe ningún Donante en la Base_de_Datos cuando la persona usuaria abre el formulario de Donación, THEN THE Interfaz SHALL mostrar un mensaje que indique que primero hay que dar de alta un Donante, con un enlace al formulario de alta de Donante, y SHALL no permitir el envío del formulario.

### Requirement 7: Consulta, corrección y eliminación de donaciones [NÚCLEO]

**User Story:** Como persona responsable de la ONG, quiero listar, corregir y eliminar donaciones, para subsanar errores de registro.

#### Acceptance Criteria

1. THE Interfaz SHALL mostrar el listado de Donaciones con fecha (dd/mm/aaaa), nombre del Donante, importe (formato es-ES en EUR) y forma de pago, ordenado por fecha descendente y, a igualdad de fecha, por fecha de alta descendente.
2. WHEN la persona usuaria filtra el listado por Ejercicio, THE Interfaz SHALL mostrar solo las Donaciones cuya fecha está entre el 1 de enero y el 31 de diciembre de ese Ejercicio, y SHALL ofrecer la opción "Todos los ejercicios", seleccionada por defecto, que muestra todas las Donaciones.
3. WHEN la persona usuaria guarda cambios en una Donación con datos válidos (fecha, importe, forma de pago y Donante), THE API SHALL aplicar las mismas validaciones que en el alta (Requisito 6), actualizar la Donación conservando su identificador, devolver código HTTP 200 con la Donación actualizada, y THE Interfaz SHALL anunciar "Donación guardada" en la Región_de_Estado.
4. WHEN la persona usuaria confirma la eliminación de una Donación, THE API SHALL eliminarla de la Base_de_Datos sin eliminar al Donante y devolver código HTTP 204, y THE Interfaz SHALL quitarla del listado y anunciar "Donación eliminada" en la Región_de_Estado.
5. IF el identificador de la Donación no existe al consultarla, modificarla o eliminarla, THEN THE API SHALL devolver código HTTP 404 y el código de error `DONATION_NOT_FOUND`, sin modificar ninguna otra Donación.
6. WHEN la persona usuaria solicita eliminar una Donación, THE Interfaz SHALL mostrar un diálogo de confirmación que indique la fecha, el importe y el nombre del Donante, con las acciones "Eliminar" y "Cancelar"; WHEN el diálogo se cierra por cancelación, por confirmación o con la tecla Escape, THE Interfaz SHALL devolver el foco al botón que lo abrió y no eliminar nada salvo en la confirmación.
7. IF la fecha, el importe, la forma de pago o el Donante de una Donación editada no superan las validaciones del Requisito 6, THEN THE API SHALL rechazar la petición con código HTTP 400 y el código de error correspondiente (`INVALID_DATE`, `INVALID_AMOUNT` o `INVALID_PAYMENT_METHOD`) o con código HTTP 404 y `DONOR_NOT_FOUND`, THE API SHALL conservar sin cambios los datos guardados de la Donación, y THE Interfaz SHALL mostrar el Resumen_de_Errores enfocable con un mensaje por campo erróneo y mantener los valores introducidos en el formulario.
8. IF no existe ninguna Donación que cumpla el filtro de Ejercicio activo o no hay Donaciones registradas, THEN THE Interfaz SHALL mostrar en lugar de la tabla un mensaje en español que indique que no hay donaciones (con el Ejercicio filtrado cuando haya filtro) y SHALL anunciarlo en la Región_de_Estado.

### Requirement 8: Formato de importes y fechas [NÚCLEO]

**User Story:** Como persona usuaria, quiero ver importes y fechas en el formato que uso habitualmente, para leerlos sin confusión.

#### Acceptance Criteria

1. THE Interfaz SHALL mostrar cada importe de 0 a 100.000.000 Céntimos en EUR con formato es-ES: punto como separador de millares desde 1.000,00, coma decimal, siempre dos decimales y un espacio antes de "EUR" (por ejemplo `1.234,56 EUR`, `5,00 EUR`, `0,00 EUR`).
2. THE Interfaz SHALL mostrar cada fecha en formato dd/mm/aaaa, con día y mes de dos cifras con cero a la izquierda y año de cuatro cifras (por ejemplo `05/03/2025`), incluida la vista imprimible del Certificado.
3. THE API SHALL intercambiar las fechas en formato ISO 8601 (aaaa-mm-dd) y guardarlas así en la Base_de_Datos.
4. THE API SHALL intercambiar los importes como enteros en Céntimos.
5. FOR ALL importes enteros en Céntimos entre 1 y 100.000.000, THE Interfaz SHALL recuperar el mismo valor al analizar el texto que produce al formatear el importe (propiedad de ida y vuelta).
6. FOR ALL fechas ISO 8601 válidas entre 1900-01-01 y 2100-12-31, THE Interfaz SHALL recuperar la misma fecha al analizar el texto dd/mm/aaaa que produce al formatearla (propiedad de ida y vuelta).
7. WHEN la persona usuaria introduce un importe en un campo de formulario con coma decimal, con 0, 1 o 2 decimales y con o sin puntos de millares (por ejemplo `1234,5`, `1.234,56`), THE Interfaz SHALL convertirlo a un entero en Céntimos exacto, sin errores de redondeo (`19,99` se convierte en 1999).
8. IF el texto de un importe introducido está vacío, contiene caracteres que no son cifras, puntos o una coma, tiene más de dos decimales, es menor que 0,01 EUR o supera 1.000.000,00 EUR, THEN THE Interfaz SHALL no enviar el formulario a la API, mostrar junto al campo un mensaje de error en texto que indique el motivo y el rango admitido, incluirlo en el Resumen_de_Errores y conservar el texto introducido.
9. IF la API recibe un importe que no es un entero entre 1 y 100.000.000 Céntimos, o una fecha que no es una fecha de calendario válida en formato aaaa-mm-dd, THEN THE API SHALL rechazar la petición con un error que indique el campo inválido y el formato esperado, y no crear ni modificar ningún dato en la Base_de_Datos.

### Requirement 9: Certificado individual con el contenido del artículo 24 [NÚCLEO]

**User Story:** Como donante, quiero un certificado de mi donación con todos los datos que exige la ley, para poder deducirla en el IRPF.

#### Acceptance Criteria

1. WHEN la persona usuaria solicita el Certificado_Individual de una Donación existente, THE Interfaz SHALL mostrar el certificado en una página propia, con la Referencia_de_Certificado visible, en un máximo de 2 segundos desde la respuesta de la API.
2. THE Certificado_Individual SHALL incluir el NIF completo del Donante, sin ocultar ningún carácter, y sus datos de identificación: nombre y apellidos o razón social, y los tres campos del Domicilio_Fiscal mostrados por separado y rotulados (dirección, código postal de 5 dígitos y municipio).
3. THE Certificado_Individual SHALL incluir el NIF de la Entidad y sus datos de identificación: denominación y domicilio.
4. THE Certificado_Individual SHALL incluir la mención expresa de que la Entidad está incluida entre las entidades beneficiarias del mecenazgo reguladas en el título III de la Ley 49/2002.
5. THE Certificado_Individual SHALL incluir la fecha de la Donación en formato dd/mm/aaaa (por ejemplo, `05/03/2025`) y el importe en EUR con formato es-ES, con separador de miles, coma decimal y dos decimales (por ejemplo, `1.234,56 EUR`).
6. THE Certificado_Individual SHALL incluir, como destino de la Donación, el texto del campo "Destino de las donaciones" de la ficha de la Entidad, copiado sin modificaciones.
7. THE Certificado_Individual SHALL incluir la mención expresa del carácter irrevocable de la donación, sin perjuicio de lo establecido en el Código Civil.
8. THE Certificado_Individual SHALL incluir la fecha de emisión, igual a la fecha del día en que se muestra el certificado y en formato dd/mm/aaaa, y un espacio rotulado "Firma y sello de la Entidad" con una altura mínima de 3 cm.
9. IF la Entidad no consta como acogida al Régimen_Fiscal_49_2002, THEN THE Interfaz SHALL no mostrar ningún dato del Certificado_Individual ni controles de impresión o descarga, y SHALL mostrar un mensaje, anunciado en la Región_de_Estado, que explique que la ficha de la Entidad debe indicar la acogida a la Ley 49/2002, junto con un enlace a la ficha de la Entidad.
10. IF la Donación solicitada no existe o su identificador no es un número entero positivo, THEN THE API SHALL devolver código HTTP 404 y el código de error `DONATION_NOT_FOUND`, y THE Interfaz SHALL mostrar un mensaje en español que indique que la donación no existe, junto con un enlace al listado de donaciones, sin mostrar ningún dato de certificado.
11. THE Referencia_de_Certificado SHALL tener el formato `CERT-AAAA-NNNNNN`, donde `AAAA` es el Ejercicio del Certificado (el año de la fecha de la Donación en el Certificado_Individual, y el Ejercicio elegido en el Certificado_Anual) y `NNNNNN` es el número correlativo del Contador_de_Certificados de ese Ejercicio, con 6 dígitos y ceros a la izquierda (000001, 000002, ...; sin truncar si supera 999999), sin derivarse del identificador de la Donación ni del Donante, y SHALL no contener datos personales.
12. IF la ficha de la Entidad no tiene denominación, NIF, domicilio o destino de las donaciones, THEN THE Interfaz SHALL no mostrar el Certificado_Individual y SHALL mostrar un mensaje que indique qué datos faltan, junto con un enlace a la ficha de la Entidad.
13. IF la API no responde en 10 segundos o devuelve un error distinto de `DONATION_NOT_FOUND` al solicitar el Certificado_Individual, THEN THE Interfaz SHALL mostrar un mensaje en español que indique que no se pudo cargar el certificado, anunciado en la Región_de_Estado, y un botón "Reintentar", sin mostrar datos parciales del certificado.
14. WHEN se emite por primera vez un Certificado (el Certificado_Individual de una Donación, o el Certificado_Anual de un Donante y un Ejercicio), THE API SHALL asignarle el siguiente número del Contador_de_Certificados del Ejercicio y guardar en la Base_de_Datos la Referencia_de_Certificado junto con el certificado al que pertenece.
15. WHEN se solicita de nuevo un Certificado ya emitido (misma Donación en el Certificado_Individual, o mismo Donante y mismo Ejercicio en el Certificado_Anual), por pantalla, impresión o PDF, THE API SHALL devolver la Referencia_de_Certificado guardada sin consumir ningún número del Contador_de_Certificados.
16. THE API SHALL asignar y guardar la Referencia_de_Certificado, y avanzar el Contador_de_Certificados, en una única operación atómica, de modo que dos solicitudes simultáneas de certificados distintos del mismo Ejercicio no reciban el mismo número y que un fallo de la operación deje el Contador_de_Certificados sin avanzar.
17. IF el Certificado no puede mostrarse por alguna de las causas de los criterios 9, 10 y 12, por las del Requisito 18 (criterios 5, 6 y 7), o por el criterio 20, THEN THE API SHALL no asignar ningún número del Contador_de_Certificados.
18. FOR ALL Ejercicios, las referencias de certificado emitidas SHALL ser únicas y sus números SHALL formar la secuencia consecutiva 1, 2, ..., N sin huecos ni repeticiones, con independencia del número de reemisiones y del orden o la simultaneidad de las solicitudes (propiedad de unicidad y correlatividad).
19. WHEN se elimina una Donación o un Donante con una Referencia_de_Certificado asignada, THE API SHALL conservar el número consumido en el Contador_de_Certificados sin ningún dato personal ni vínculo con la Donación o el Donante, y SHALL no volver a asignarlo.
20. IF se solicita el Certificado_Individual de una Donación_Pendiente_de_Cobro (`GET /api/donations/:id/certificate`), THEN THE API SHALL responder con código HTTP 409 y el código de error `PAYMENT_PENDING` con un mensaje en español que indique que el certificado se emite cuando se confirma el cobro, sin asignar ningún número del Contador_de_Certificados y sin devolver datos de certificado; THE Interfaz SHALL ofrecer el enlace al certificado de gestión solo para las Donaciones_Cobradas (Requisito 29, criterio 12).

### Requirement 10: Versión imprimible del certificado [NÚCLEO]

**User Story:** Como persona responsable de la ONG, quiero imprimir el certificado, para entregarlo en papel o guardarlo como PDF desde el navegador.

#### Acceptance Criteria

1. THE Interfaz SHALL ofrecer en la página del Certificado un botón con el texto "Imprimir certificado de {nombre del Donante}", operable con teclado mediante Enter y Espacio, con indicador de foco visible y con un área táctil de al menos 44 x 44 px.
2. WHILE el navegador imprime el Certificado, THE Interfaz SHALL ocultar la cabecera, la navegación, el enlace "Saltar al contenido", el Pie_Legal, la Región_de_Estado y todos los botones, de modo que la página impresa solo contenga el texto del Certificado.
3. WHILE el navegador imprime el Certificado, THE Interfaz SHALL usar una fuente con serifa de entre 11 pt y 12 pt y márgenes de 2 cm en los cuatro lados de la página.
4. WHILE el navegador imprime el Certificado, THE Interfaz SHALL mantener en una misma página el bloque de menciones legales, formado por la mención de que la Entidad es beneficiaria del mecenazgo, la referencia al artículo 24 de la Ley 49/2002 y el carácter irrevocable de la Donación.
5. WHILE el navegador imprime el Certificado, THE Interfaz SHALL mostrar todo el texto en negro sobre fondo blanco y SHALL transmitir toda la información mediante texto, sin depender del color.
6. WHEN la persona usuaria activa el botón de imprimir, THE Interfaz SHALL abrir el diálogo de impresión del navegador en un máximo de 2 segundos, sin modificar los datos del Certificado.
7. IF los datos del Certificado no se han cargado o su carga ha fallado, THEN THE Interfaz SHALL mantener el botón de imprimir deshabilitado y SHALL anunciar en la Región_de_Estado un mensaje de error que indique que el certificado no está disponible para imprimir y cómo reintentarlo.
8. WHILE el navegador imprime un Certificado_Anual cuyo contenido ocupa más de una página, THE Interfaz SHALL repetir la fila de encabezados de la tabla de Donaciones al inicio de cada página y SHALL evitar que una fila de Donación se corte entre dos páginas.

### Requirement 11: Datos de demostración ficticios [NÚCLEO]

**User Story:** Como persona evaluadora, quiero cargar datos de demostración, para probar la aplicación sin usar datos personales reales.

#### Acceptance Criteria

1. WHEN se ejecuta el Seed, THE Seed SHALL crear en la Base_de_Datos la ficha de la Entidad (denominación, NIF y acogida al Régimen_Fiscal_49_2002 marcada como sí), entre 8 y 15 Donantes y entre 30 y 100 Donaciones, cada una con fecha no futura, importe entre 0,01 y 1.000.000,00 EUR guardado en Céntimos y forma de pago.
2. THE Seed SHALL usar únicamente nombres, razones sociales y domicilios inventados y NIF ficticios que superen la validación del Validador_NIF y no correspondan a personas reales, y SHALL cargar para cada Donante solo nombre o razón social, NIF, Domicilio_Fiscal (dirección, código postal de 5 dígitos con Código_de_Provincia entre "01" y "52", y municipio, en campos separados) y Aceptación_de_Política.
3. THE Seed SHALL incluir en las primeras 10 líneas del propio script un comentario en español que indique que todos los datos son ficticios.
4. THE Seed SHALL incluir al menos 2 Donantes personas físicas (al menos un DNI y un NIE) y al menos 2 Donantes personas jurídicas (CIF), Donaciones en tres Ejercicios consecutivos que terminen en el Ejercicio en curso o en el anterior, al menos un Donante con 2 o más Donaciones en un mismo Ejercicio (para el Certificado_Anual), al menos un Donante persona física con total anual estrictamente creciente en esos tres Ejercicios y con una parte superior a 250,00 EUR en cada uno (Donante_Recurrente para el Modelo_182) y al menos un Donante persona física que no cumpla la condición de Donante_Recurrente, para poder demostrar Certificado_Anual y Modelo_182.
5. WHEN se ejecuta el Seed una segunda vez o más sobre una Base_de_Datos ya cargada, THE Seed SHALL terminar sin error y dejar el mismo número de registros de Entidad, Donantes, Donaciones y Aceptaciones_de_Política, con el mismo contenido que tras la primera ejecución y sin duplicados.
6. THE Seed SHALL registrar para cada Donante de demostración una Aceptación_de_Política con estado marcado, fecha en formato ISO 8601 no posterior a la fecha de ejecución y Versión_de_Política no vacía.
7. IF el fichero `data/app.db` no existe cuando arranca la Aplicación, THEN THE Aplicación SHALL crear la Base_de_Datos con el esquema completo para Entidad, Donantes, Donaciones, Aceptaciones_de_Política y Contador_de_Certificados y arrancar sin error, sin modificar los datos de una Base_de_Datos ya existente.
8. IF la ejecución del Seed falla (por ejemplo, porque la Base_de_Datos no se puede escribir), THEN THE Seed SHALL terminar indicando el fallo con un mensaje que explique la causa y SHALL dejar la Base_de_Datos sin registros parciales de esa ejecución.
9. WHEN se ejecuta el Seed y la Base_de_Datos no tiene esquema, THE Seed SHALL crear el esquema antes de cargar los datos.
10. WHILE se ejecuta el Seed, THE Seed SHALL mostrar en su salida solo recuentos de registros creados y NIF parcialmente ocultos, sin escribir ningún NIF completo.

### Requirement 12: Convenciones de la API [NÚCLEO]

**User Story:** Como desarrollador, quiero una API REST coherente, para que Interfaz, pruebas y documentación compartan el mismo contrato.

#### Acceptance Criteria

1. THE API SHALL exponer todos los recursos bajo el prefijo `/api` y usar JSON codificado en UTF-8 como único formato de intercambio en peticiones y respuestas.
2. IF una petición es inválida o falla, THEN THE API SHALL responder con el cuerpo `{ "error": { "code": "...", "message": "..." } }`, donde `code` es una cadena no vacía de hasta 50 caracteres en mayúsculas y guiones bajos, `message` es un texto en español de entre 1 y 300 caracteres que indica el motivo y, si procede, el campo afectado, y el código HTTP pertenece a la clase 4xx para errores de la petición y a la clase 5xx para errores del servidor.
3. WHEN la API recibe una petición, THE API SHALL validar tipos, rangos, formatos y obligatoriedad de todos los campos de entrada antes de ejecutar la lógica de negocio y antes de modificar la Base_de_Datos, con estas reglas: los importes son enteros en Céntimos mayores que 0 y no superiores a 100.000.000 (1.000.000,00 EUR), las fechas tienen formato ISO 8601 (`AAAA-MM-DD`) y no son futuras, los NIF se comprueban con el Validador_NIF y los campos de texto tienen un máximo de 255 caracteres salvo que otro requisito fije otro límite.
4. IF una petición incumple alguna validación del criterio 3, THEN THE API SHALL rechazarla con un error de la clase 4xx según el criterio 2 y dejar la Base_de_Datos sin cambios.
5. THE API SHALL ejecutar todas las consultas SQL con parámetros enlazados y sin concatenar valores de entrada en el texto de la consulta, de modo que un valor de entrada con comillas o sentencias SQL se almacene o compare como texto literal sin alterar la consulta.
6. IF ocurre un error interno no previsto, THEN THE API SHALL responder con código HTTP 500, el código de error `INTERNAL_ERROR` y un mensaje genérico en español sin detalles internos (trazas, rutas de ficheros, texto SQL) ni datos personales, y SHALL revertir cualquier cambio parcial de esa petición en la Base_de_Datos.
7. IF una petición envía un cuerpo que no es JSON válido, declara un tipo de contenido distinto de JSON en una operación que requiere cuerpo, o supera los 100 KB, THEN THE API SHALL rechazarla con un error de la clase 4xx según el criterio 2 sin ejecutar la lógica de negocio.
8. IF una petición se dirige a una ruta o a un método inexistente bajo `/api`, o a un recurso que no existe, THEN THE API SHALL responder con un error de la clase 4xx según el criterio 2, en JSON y no en HTML.
9. THE API SHALL representar en sus respuestas los importes como números enteros en Céntimos y las fechas en formato ISO 8601, sin aplicar formato es-ES, que corresponde solo a la Interfaz.

### Requirement 13: Seguridad base y repositorio sin secretos [NÚCLEO]

**User Story:** Como desarrollador, quiero que el repositorio no contenga secretos ni datos reales, para publicarlo sin riesgo.

#### Acceptance Criteria

1. THE repositorio SHALL incluir un fichero `.env.example` que declare todas las variables de entorno que usa la Aplicación (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN`, `AWS_REGION`, `FRONTEND_ORIGIN` y el nombre del Almacén_S3), con valor vacío para `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` y `AWS_SESSION_TOKEN`, y con el valor `us-east-1` para `AWS_REGION`.
2. THE repositorio SHALL excluir del control de versiones, mediante `.gitignore`, el fichero `.env`, los ficheros `.env.*` (salvo `.env.example`), los ficheros `*.db` y los ficheros de credenciales de AWS, de modo que `git status` no los muestre como ficheros sin seguimiento.
3. THE API SHALL leer la configuración y las credenciales de AWS (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN`, `AWS_REGION`) únicamente de variables de entorno, sin valores de credenciales escritos en el código fuente.
4. THE API SHALL incluir las cabeceras de seguridad HTTP generadas por helmet en el 100 % de sus respuestas.
5. THE API SHALL permitir peticiones entre orígenes únicamente desde el origen indicado en `FRONTEND_ORIGIN` y denegarlas para cualquier otro origen.
6. THE API SHALL limitar el tamaño del cuerpo de las peticiones JSON a un máximo de 100 kB (102.400 bytes).
7. THE API SHALL excluir de sus registros (logs), incluidos los de peticiones fallidas y errores internos, los NIF completos, los nombres, los domicilios y las credenciales de AWS (clave de acceso, clave secreta y session token).
8. THE Interfaz SHALL excluir de `localStorage`, `sessionStorage` y cookies los datos personales del Donante (nombre, razón social, NIF y domicilio fiscal) y las credenciales de AWS.
9. THE README SHALL indicar, en pasos numerados, cómo copiar `.env.example` a `.env`, cómo rellenar las tres credenciales temporales desde "AWS Details" del Learner_Lab, y cómo renovarlas y reiniciar la API cuando caduquen al cerrar la sesión del Learner_Lab (unas 4 horas).
10. IF al arrancar la API falta la variable `FRONTEND_ORIGIN` o está vacía, THEN THE API SHALL no iniciar el servicio y mostrar un mensaje en la consola que indique el nombre de la variable ausente, sin incluir valores de otras variables.
11. IF una operación que usa el Almacén_S3 se solicita con las credenciales de AWS ausentes, vacías o caducadas, THEN THE API SHALL responder con un error que indique que las credenciales de AWS faltan o han caducado, sin modificar los datos guardados en la Base_de_Datos y sin impedir el resto de funciones que no usan el Almacén_S3.
12. IF el cuerpo de una petición JSON supera los 100 kB, THEN THE API SHALL rechazar la petición con un error que indique que el tamaño máximo permitido es 100 kB, sin guardar ningún dato de la petición.

## Protección de datos, accesibilidad y diseño responsive del núcleo

### Requirement 14: Aviso legal y política de privacidad [NÚCLEO]

**User Story:** Como donante, quiero conocer quién trata mis datos y con qué fin, para ejercer mis derechos con información clara.

#### Acceptance Criteria

1. THE Interfaz SHALL mostrar en todas las páginas, incluida la página de error 404, un Pie_Legal con un enlace de texto "Aviso legal" a `/aviso-legal` y un enlace de texto "Política de privacidad" a `/privacidad`, ambos accesibles con teclado y con un área táctil mínima de 44 x 44 px.
2. THE Interfaz SHALL mostrar en las páginas `/aviso-legal` y `/privacidad`, antes del primer apartado del contenido y como texto (no solo con color o icono), un aviso que indique que el texto es un borrador orientativo generado con Kiro y que no sustituye el asesoramiento jurídico.
3. THE página `/privacidad` SHALL identificar al responsable del tratamiento (la Entidad) con su denominación, NIF, domicilio y correo de contacto, e indicar de forma visible que son datos ficticios de la demostración.
4. THE página `/privacidad` SHALL indicar, para el tratamiento de los datos del Donante: las finalidades (gestión de donaciones, emisión de Certificados y elaboración del Modelo_182), la base jurídica de cada una de ellas, que es la Obligación_Legal del artículo 6.1.c del RGPD (la Entidad debe emitir el certificado y declarar los donativos en el Modelo_182 según la Ley 49/2002), el plazo de conservación expresado en un número concreto de años junto con el hecho que lo inicia, y los destinatarios (como mínimo la Agencia Tributaria y el proveedor del Almacén_S3).
5. THE página `/privacidad` SHALL indicar los derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad, el medio concreto de contacto para ejercerlos, el plazo de respuesta de un mes y el derecho a reclamar ante la autoridad de control (Agencia Española de Protección de Datos).
6. THE página `/privacidad` SHALL indicar que los PDF de los Certificados se guardan en Amazon S3 en la región us-east-1 y que la Aplicación no usa cookies ni analítica de terceros.
7. THE página `/privacidad` SHALL mostrar el identificador de la Versión_de_Política vigente, que es el mismo que la Aplicación registra junto con la Aceptación_de_Política de un Donante nuevo.
8. THE Aplicación SHALL funcionar sin crear cookies en el navegador y sin cargar analítica de terceros, y por ello no mostrar banner de cookies.
9. THE página `/aviso-legal` SHALL identificar al titular del sitio con su denominación, NIF, domicilio y correo de contacto, todos ficticios e indicados como tales de forma visible, y SHALL indicar el objeto de la web (registro de donaciones y emisión de certificados fiscales de la Entidad).
10. WHEN la persona usuaria navega a `/aviso-legal` o a `/privacidad`, THE Interfaz SHALL actualizar el título del documento con el nombre de la página, mover el foco a su único encabezado de nivel 1 y estructurar los apartados con encabezados de nivel 2 sin saltos de jerarquía.
11. THE página `/privacidad` SHALL indicar que el tratamiento de los datos del Donante se basa en una Obligación_Legal y no en el consentimiento, que por ello no existe retirada del consentimiento, y que los derechos de supresión y oposición pueden limitarse mientras subsista la obligación legal de conservar los datos durante el plazo indicado.

### Requirement 15: Accesibilidad WCAG 2.1 AA [NÚCLEO]

**User Story:** Como persona con discapacidad usuaria de la ONG o donante, quiero usar la aplicación con teclado, lector de pantalla y buena legibilidad, para acceder en igualdad de condiciones.

#### Acceptance Criteria

1. THE Interfaz SHALL declarar `<html lang="es">` en la página base y marcar con el atributo `lang` con el código de idioma correspondiente cualquier fragmento de texto escrito en otro idioma.
2. THE Interfaz SHALL ofrecer en cada página un `<header>`, un `<nav>` con `aria-label` no vacío, un `<main id="contenido">` y un `<footer>`, con exactamente un `<h1>` por página y una jerarquía de encabezados sin saltos de nivel (cada encabezado es del mismo nivel que el anterior, un nivel inferior o hasta un nivel superior).
3. THE Interfaz SHALL ofrecer como primer elemento enfocable de cada página un enlace con el texto "Saltar al contenido" que, al activarse con Enter, mueva el foco a `#contenido` y sea visible mientras tiene el foco.
4. THE Interfaz SHALL permitir realizar todas las funciones de la Aplicación usando solo las teclas Tab, Mayús+Tab, Enter, Espacio, Escape y las flechas, con un orden de foco que coincida con el orden visual de lectura.
5. IF un elemento interactivo recibe el foco con el teclado, THEN THE Interfaz SHALL mostrar un anillo de foco de al menos 2 px de grosor con una relación de contraste de al menos 3:1 frente al color de fondo adyacente.
6. THE Interfaz SHALL usar una relación de contraste de al menos 4,5:1 para el texto normal (menor de 18 pt, o menor de 14 pt en negrita) y de al menos 3:1 para el texto grande y para los bordes e iconos de los componentes de interfaz.
7. THE Interfaz SHALL acompañar con un texto visible o con un icono con nombre accesible cualquier información transmitida con color (por ejemplo, estados de error, de éxito o de donante recurrente).
8. WHILE un diálogo modal está abierto, THE Interfaz SHALL mantener el foco del teclado dentro del diálogo y, WHEN la persona usuaria pulsa Escape, THE Interfaz SHALL cerrar el diálogo y devolver el foco al elemento que lo abrió.
9. THE Interfaz SHALL ofrecer en cada imagen informativa un texto alternativo no vacío que describa su contenido o función, y `alt=""` en cada imagen decorativa.
10. THE Interfaz SHALL mostrar cada tabla con un `<caption>` no vacío que describa su contenido, `<th scope="col">` en las cabeceras de columna y `<th scope="row">` en las cabeceras de fila cuando existan.
11. THE Interfaz SHALL usar enlaces (`<a>`) para navegar y botones (`<button>`) para ejecutar acciones, con un texto accesible descriptivo que incluya el nombre del Donante cuando la acción se refiera a un Donante concreto (por ejemplo, "Imprimir certificado de Ana Pérez") y sin textos genéricos como "Pulsa aquí" o "Más".
12. WHEN la persona usuaria navega a otra página de la Aplicación, THE Interfaz SHALL actualizar `document.title` con un título propio de esa página, distinto del de las demás páginas, y mover el foco al `<h1>` de la página en un plazo máximo de 1 segundo tras mostrarse el contenido.
13. WHEN la Interfaz muestra un mensaje de guardado correcto o de error, THE Interfaz SHALL anunciarlo en la Región_de_Estado en un plazo máximo de 1 segundo, sin mover el foco del teclado.
14. WHERE el sistema operativo indica `prefers-reduced-motion: reduce`, THE Interfaz SHALL desactivar todas las animaciones y transiciones, de modo que ninguna información dependa de un movimiento.

### Requirement 16: Formularios accesibles [NÚCLEO]

**User Story:** Como persona usuaria de lector de pantalla o de teclado, quiero formularios claros con errores comprensibles, para completarlos sin ayuda.

#### Acceptance Criteria

1. THE Interfaz SHALL asociar a cada campo de formulario una etiqueta `<label for>` visible en todo momento, también cuando el campo tiene el foco o contiene texto, de modo que ningún campo dependa del texto de marcador (placeholder) para identificarse.
2. THE Interfaz SHALL indicar cada campo obligatorio con el texto "obligatorio" dentro de su etiqueta, sin depender solo del color ni de un asterisco.
3. THE Interfaz SHALL declarar el atributo `autocomplete` con el valor estándar correspondiente en los campos de nombre y apellidos (`name`), razón social (`organization`), dirección (`address-line1`), código postal (`postal-code`), municipio (`address-level2`) y correo electrónico (`email`), cuando el formulario incluya alguno de ellos.
4. IF un campo del formulario no supera la validación, THEN THE Interfaz SHALL mostrar inmediatamente después del campo un mensaje de error en texto, que comience con la palabra "Error", asociarlo al campo con `aria-describedby`, marcar el campo con `aria-invalid="true"` y conservar el valor introducido.
5. WHEN la persona usuaria envía un formulario con uno o más errores, THE Interfaz SHALL mostrar el Resumen_de_Errores encima del formulario, mover el foco a él, indicar el número de errores y listar un enlace por cada campo con error, en el mismo orden en que aparecen los campos, de modo que al activar un enlace el foco pase al campo correspondiente.
6. WHEN la API devuelve un error de validación, THE Interfaz SHALL mostrar el mensaje de la API en el campo afectado cuando el error identifique un campo, o en el Resumen_de_Errores cuando no lo identifique, mover el foco al Resumen_de_Errores y conservar los valores introducidos.
7. THE Interfaz SHALL redactar cada mensaje de error en español, con un máximo de 140 caracteres, indicando qué ocurre y cómo corregirlo (por ejemplo, el formato esperado de una fecha o de un NIF), sin códigos de error, sin nombres de campos internos y sin términos técnicos como "null", "undefined", "excepción" o "payload".
8. WHEN la persona usuaria corrige un campo que tenía error y el nuevo valor supera la validación, THE Interfaz SHALL retirar el mensaje de error de ese campo, retirar su `aria-invalid="true"` y quitar su enlace del Resumen_de_Errores, y SHALL ocultar el Resumen_de_Errores si no queda ningún error.
9. WHEN la API confirma que un formulario se ha guardado correctamente, THE Interfaz SHALL anunciar un mensaje de confirmación en español en la Región_de_Estado, sin mover el foco a la Región_de_Estado.
10. IF el envío de un formulario falla por una causa distinta de la validación (la API no responde o devuelve un error del servidor), THEN THE Interfaz SHALL anunciar en la Región_de_Estado un mensaje en español que indique que los datos no se han guardado y que se puede volver a intentar, y SHALL conservar los valores introducidos en el formulario.

### Requirement 17: Diseño responsive [NÚCLEO]

**User Story:** Como persona usuaria de móvil o de escritorio, quiero que la aplicación se adapte a mi pantalla, para usarla desde cualquier dispositivo.

#### Acceptance Criteria

1. THE Interfaz SHALL mostrar todo el contenido y todas las funciones de cada página en cualquier ancho de ventana de 320 px a 1920 px, sin desplazamiento horizontal de la página (el ancho del documento no supera el ancho de la ventana) y sin texto ni controles recortados o solapados.
2. THE Interfaz SHALL seguir un diseño mobile-first en el que los estilos base se aplican a anchos inferiores a 640 px y la disposición se adapta en los puntos de ruptura `sm` (640 px), `md` (768 px) y `lg` (1024 px) de Tailwind, de modo que la página sea utilizable a 320 px sin depender de ninguno de ellos.
3. THE Interfaz SHALL ofrecer a cada botón, enlace de navegación, campo de formulario y casilla un área táctil de al menos 44 × 44 px, salvo los enlaces incluidos dentro de un párrafo de texto.
4. THE Interfaz SHALL expresar todos los tamaños de fuente en `rem`, sin ningún tamaño de fuente fijado en px.
5. WHEN la persona usuaria amplía el zoom del navegador o el tamaño del texto hasta el 200 % en una ventana de 1280 px de ancho, THE Interfaz SHALL mantener todo el contenido y todas las funciones disponibles, sin texto ni controles recortados o solapados y sin desplazamiento horizontal de la página.
6. WHILE el ancho de ventana es inferior a 640 px, THE Interfaz SHALL presentar cada tabla con una de estas dos opciones: (a) filas apiladas como tarjetas, en las que cada valor muestra el nombre de su columna, o (b) desplazamiento horizontal solo dentro del contenedor de la tabla, que debe poder enfocarse y manejarse con el teclado y tener un nombre accesible, sin desplazamiento horizontal de la página.

---

# MEJORAS

*Solo se implementan cuando el núcleo (Requisitos 1 a 17) funciona.*

### Requirement 18: Certificado anual por donante [MEJORA]

**User Story:** Como donante, quiero un único certificado con todas mis donaciones del año, para presentarlo con mi declaración del IRPF.

#### Acceptance Criteria

1. WHEN la persona usuaria elige un Donante y un Ejercicio (año de cuatro cifras) y solicita el Certificado_Anual, THE Interfaz SHALL mostrar el Certificado_Anual en una página propia con su Referencia_de_Certificado, asignada según los criterios 11 y 14 a 19 del Requisito 9 y la misma cada vez que se solicite el Certificado_Anual del mismo Donante y el mismo Ejercicio, y con todas las Donaciones de ese Donante cuya fecha esté entre el 1 de enero y el 31 de diciembre de ese Ejercicio, ordenadas por fecha ascendente y, a igual fecha, por orden de registro.
2. THE Certificado_Anual SHALL incluir el NIF y los datos de identificación del Donante (nombre y apellidos o razón social, y los tres campos del Domicilio_Fiscal: dirección, código postal y municipio), el NIF y los datos de identificación de la Entidad (denominación y domicilio), la mención expresa de que la Entidad está incluida entre las entidades beneficiarias del mecenazgo reguladas en el título III de la Ley 49/2002, el destino que la Entidad dará a las Donaciones tomado de la ficha de la Entidad, la mención expresa del carácter irrevocable de las donaciones, la fecha de emisión y un espacio para la firma y el sello de la Entidad, con el mismo contenido que el Certificado_Individual (Requisito 9).
3. THE Certificado_Anual SHALL incluir, para cada Donación listada, la fecha en formato dd/mm/aaaa y el importe en EUR con formato es-ES, y SHALL incluir el importe total del Ejercicio en EUR con formato es-ES y el Ejercicio al que se refiere.
4. FOR ALL Certificado_Anual, THE Aplicación SHALL mostrar un importe total igual a la suma exacta de los importes en Céntimos de las Donaciones listadas, sin diferencias de redondeo (propiedad de invariante).
5. IF el Donante no tiene Donaciones en el Ejercicio elegido, THEN THE Interfaz SHALL mostrar un mensaje que indique el nombre del Donante y el Ejercicio sin Donaciones, anunciarlo en la Región_de_Estado y no ofrecer la emisión ni la impresión del Certificado_Anual.
6. IF la Entidad no consta como acogida al Régimen_Fiscal_49_2002, THEN THE Interfaz SHALL no emitir el Certificado_Anual y SHALL mostrar un mensaje que explique que la ficha de la Entidad debe indicar la acogida a la Ley 49/2002.
7. IF el Donante elegido no existe o el Ejercicio no es un año válido de cuatro cifras, THEN THE Interfaz SHALL no mostrar el Certificado_Anual y SHALL mostrar un mensaje de error que indique qué dato debe corregirse, sin perder la selección ya hecha.
8. THE Interfaz SHALL ofrecer para el Certificado_Anual el botón de impresión y el comportamiento de impresión definidos para el Certificado_Individual (Requisito 10).
9. WHEN se vuelve a emitir el Certificado_Anual de un Donante y un Ejercicio con Donaciones modificadas, añadidas o eliminadas desde la primera emisión, THE Interfaz SHALL mostrar la misma Referencia_de_Certificado con el contenido actualizado.

### Requirement 19: Exportación del certificado a PDF en S3 con URL prefirmada [MEJORA]

**User Story:** Como persona responsable de la ONG, quiero descargar el certificado en PDF desde un almacenamiento seguro, para enviarlo al donante sin exponer sus datos.

#### Acceptance Criteria

1. WHEN la persona usuaria solicita el PDF de un Certificado_Individual o de un Certificado_Anual existente, THE Generador_PDF SHALL generar un PDF que contenga los mismos campos y valores que la versión en pantalla: NIF y datos de identificación del Donante (incluidos dirección, código postal y municipio por separado) y de la Entidad, mención de que la Entidad es beneficiaria del mecenazgo, fecha e importe de cada Donación incluida, carácter irrevocable de la Donación y la misma Referencia_de_Certificado asignada a la versión en pantalla, con importes en formato es-ES y fechas en formato dd/mm/aaaa.
2. WHEN el PDF está generado, THE API SHALL subirlo al Almacén_S3 con una clave opaca de la forma `certificados/<uuid>.pdf` que no contenga datos personales, y el nombre de archivo ofrecido en la descarga SHALL basarse solo en la Referencia_de_Certificado, sin datos personales.
3. WHEN el PDF está guardado en el Almacén_S3, THE API SHALL devolver una URL_Prefirmada con una validez de 300 segundos, contados desde su emisión.
4. THE API SHALL mantener el Almacén_S3 privado: no devolverá el nombre del bucket ni la URL pública de un objeto en ningún campo de sus respuestas salvo dentro de la propia URL_Prefirmada, y un objeto solicitado sin una URL_Prefirmada válida SHALL ser rechazado.
5. IF la URL_Prefirmada ha caducado (han pasado más de 300 segundos desde su emisión), THEN THE Interfaz SHALL ofrecer una acción para solicitar una nueva URL_Prefirmada del mismo PDF ya guardado, y THE API SHALL devolver esa nueva URL_Prefirmada con validez de 300 segundos, sin volver a generar ni a subir el PDF, en un máximo de 3 segundos.
6. IF las credenciales temporales de AWS faltan o han caducado, THEN THE API SHALL responder con código HTTP 503 y el código de error `STORAGE_UNAVAILABLE`, con un mensaje que indique que hay que renovar las credenciales del Learner_Lab, sin devolver ninguna URL_Prefirmada y sin modificar los datos del Donante, de las Donaciones ni del Certificado.
7. IF la subida a S3 falla, THEN THE Interfaz SHALL anunciar en la Región_de_Estado un mensaje de error que indique que el PDF no se ha guardado y que se puede reintentar, SHALL ofrecer un botón de reintento, y SHALL mantener disponibles la versión en pantalla y la versión imprimible del Certificado.
8. THE API SHALL excluir de sus registros (logs) las URL_Prefirmadas y las credenciales de AWS (clave de acceso, clave secreta y session token).
9. WHEN se elimina un Donante, THE API SHALL eliminar del Almacén_S3 todos los PDF generados para ese Donante, incluidas todas las versiones almacenadas de cada objeto, de modo que ninguno pueda descargarse después, ni siquiera con una URL_Prefirmada emitida antes.
10. WHEN el Generador_PDF y el Almacén_S3 están disponibles, THE API SHALL completar la generación, la subida y la devolución de la URL_Prefirmada en un máximo de 10 segundos desde que recibe la solicitud.
11. IF el Generador_PDF no puede generar el PDF, THEN THE API SHALL responder con un error que indique que no se pudo generar el PDF, sin subir ningún objeto al Almacén_S3 y sin devolver ninguna URL_Prefirmada, y THE Interfaz SHALL mantener disponibles la versión en pantalla y la versión imprimible del Certificado.
12. IF falla la eliminación de algún PDF del Almacén_S3 al eliminar un Donante, THEN THE API SHALL conservar el Donante y sus datos, SHALL responder con un error que indique que no se pudo completar el borrado y que se puede reintentar, y THE Interfaz SHALL anunciar ese error en la Región_de_Estado.
13. WHEN la persona usuaria solicita el PDF de un Certificado ya emitido, o reintenta tras un fallo de generación o de subida, THE API SHALL usar en el PDF la Referencia_de_Certificado ya guardada para ese Certificado y SHALL no consumir ningún número del Contador_de_Certificados.

### Requirement 20: Script de creación del bucket S3 [MEJORA]

**User Story:** Como desarrollador, quiero crear el bucket de certificados con un script repetible, para configurar la seguridad sin pasos manuales.

#### Acceptance Criteria

1. WHEN se ejecuta el Script_Bucket con un sufijo válido (de 3 a 30 caracteres, solo letras minúsculas, dígitos y guiones, que empiece y termine por letra o dígito) y con credenciales vigentes, THE Script_Bucket SHALL crear en us-east-1 el bucket `certificados-donaciones-<sufijo>`, y el repositorio SHALL incluir el Script_Bucket en `scripts/aws/` (`create-bucket.ps1` y `create-bucket.sh`, o `bucket.yaml` de CloudFormation).
2. THE Script_Bucket SHALL dejar activadas las cuatro opciones de Block Public Access del bucket (bloquear ACL públicas, ignorar ACL públicas, bloquear políticas públicas y restringir buckets públicos).
3. THE Script_Bucket SHALL dejar activado en el bucket el cifrado en reposo SSE-S3 (AES256) como cifrado por defecto de los objetos nuevos.
4. THE Script_Bucket SHALL dejar activado el versionado del bucket.
5. THE Script_Bucket SHALL aplicar al bucket una bucket policy que deniegue, para todas las entidades principales, todas las acciones sobre el bucket y sobre sus objetos cuando `aws:SecureTransport` sea igual a `false`.
6. WHEN se ejecuta el Script_Bucket sobre un bucket que ya existe en la misma cuenta, THE Script_Bucket SHALL terminar sin error, dejar la misma configuración de los criterios 2 a 5 y conservar sin cambios los objetos y versiones existentes (idempotencia).
7. THE Script_Bucket SHALL obtener las credenciales (clave de acceso, clave secreta y session token) de las variables de entorno, no contener ningún valor de credencial y no mostrar ninguno en su salida.
8. WHERE se usa CloudFormation, THE Script_Bucket SHALL no crear usuarios, grupos ni roles IAM.
9. THE README SHALL documentar cómo ejecutar el Script_Bucket, cómo asignar `S3_BUCKET` en `.env` con el nombre del bucket creado, y cómo eliminar al terminar el uso del Learner_Lab todas las versiones y marcadores de eliminación de los objetos y después el propio bucket.
10. IF el sufijo falta o no cumple el formato del criterio 1, las credenciales faltan o han caducado, o el nombre del bucket ya pertenece a otra cuenta, THEN THE Script_Bucket SHALL terminar con un error que indique la causa concreta, sin crear ni modificar ningún recurso.
11. WHEN el Script_Bucket termina correctamente, THE Script_Bucket SHALL mostrar el nombre del bucket y la región us-east-1, y haber completado la ejecución en un máximo de 120 segundos.

### Requirement 21: Histórico de donaciones por donante [MEJORA]

**User Story:** Como persona responsable de la ONG, quiero ver el historial completo de cada donante, para atenderle y emitir sus certificados.

#### Acceptance Criteria

1. WHEN la persona usuaria abre la ficha de un Donante, THE Interfaz SHALL mostrar el histórico con todas las Donaciones de ese Donante, indicando para cada una la fecha en formato dd/mm/aaaa, el importe en EUR con formato es-ES y dos decimales (por ejemplo, 1.234,56 EUR) y la forma de pago, ordenado por fecha descendente y, si dos Donaciones tienen la misma fecha, con la registrada más recientemente primero.
2. WHEN la persona usuaria abre la ficha de un Donante con al menos una Donación, THE Interfaz SHALL mostrar el total donado por cada Ejercicio con Donaciones, ordenados del Ejercicio más reciente al más antiguo, y el total acumulado del Donante, todos en EUR con formato es-ES y dos decimales.
3. THE Interfaz SHALL ofrecer en cada Donación del histórico un enlace al Certificado_Individual cuyo texto incluya la fecha de la Donación en formato dd/mm/aaaa y el nombre o razón social del Donante, y no incluya el NIF.
4. THE Interfaz SHALL ofrecer en cada Ejercicio con Donaciones un enlace al Certificado_Anual cuyo texto incluya el Ejercicio (cuatro cifras) y el nombre o razón social del Donante, y no incluya el NIF.
5. FOR ALL Donantes, THE total acumulado, calculado en Céntimos, SHALL ser igual a la suma de los totales por Ejercicio y a la suma de los importes de todas las Donaciones del histórico (propiedad de invariante).
6. IF el Donante no tiene Donaciones, THEN THE Interfaz SHALL mostrar un mensaje que indique que aún no hay Donaciones, mostrar un total acumulado de 0,00 EUR, no mostrar totales por Ejercicio ni enlaces a Certificados, y mostrar un enlace para registrar la primera Donación de ese Donante.
7. IF la carga del histórico falla, THEN THE Interfaz SHALL anunciar en la Región_de_Estado un mensaje de error que indique que no se pudo cargar el histórico, no mostrar totales parciales y ofrecer un botón para reintentar la carga.
8. IF el Donante solicitado no existe, THEN THE Interfaz SHALL mostrar un mensaje que indique que el Donante no se encuentra y un enlace al listado de Donantes, sin mostrar histórico ni totales.

### Requirement 22: Derechos RGPD del donante (extras) [MEJORA]

**User Story:** Como donante, quiero que la ONG pueda darme acceso a mis datos, entregármelos y borrarlos, para ejercer mis derechos RGPD.

#### Acceptance Criteria

1. WHEN la persona usuaria solicita la exportación de los datos de un Donante existente, THE API SHALL devolver con código HTTP 200 un fichero JSON en codificación UTF-8 que contenga el nombre o razón social, el NIF completo, el Domicilio_Fiscal en tres campos separados (dirección, código postal y municipio), la Naturaleza_Jurídica, el estado de la Aceptación_de_Política, la fecha y hora de la Aceptación_de_Política en formato ISO 8601, la Versión_de_Política y todas las Donaciones del Donante (fecha en formato ISO 8601, importe en Céntimos y forma de pago), y ningún dato de otros Donantes.
2. FOR ALL Donantes con datos válidos, THE JSON exportado SHALL producir, tras analizarlo y volver a serializarlo, un objeto con los mismos campos, los mismos valores, los mismos tipos (los importes como números enteros de Céntimos) y las Donaciones en el mismo orden que el objeto original (propiedad de ida y vuelta).
3. THE Interfaz SHALL mostrar en la ficha de cada Donante, como botones y con un área táctil mínima de 44 x 44 px, las acciones "Exportar datos de {nombre} (JSON)" y "Eliminar datos de {nombre}", donde {nombre} es el nombre o la razón social del Donante.
4. WHEN la persona usuaria activa "Eliminar datos de {nombre}", THE Aplicación SHALL aplicar el comportamiento de los criterios 3, 4 y 6 del Requisito 4 (confirmación explícita, eliminación del Donante con su Aceptación_de_Política y todas sus Donaciones, y devolución del foco al botón que abrió el diálogo) y, cuando existan PDF generados para ese Donante en el Almacén_S3, el del criterio 9 del Requisito 19.
5. WHEN la exportación termina correctamente, THE Interfaz SHALL iniciar la descarga del fichero JSON con un nombre que no contenga el nombre ni el NIF del Donante, y SHALL anunciar en la Región_de_Estado que la exportación se ha completado.
6. IF el identificador del Donante cuya exportación se solicita no existe, THEN THE API SHALL devolver código HTTP 404 y el código de error `DONOR_NOT_FOUND`, sin devolver ningún fichero.
7. IF la exportación falla por un error de la API o de la red, THEN THE Interfaz SHALL anunciar en la Región_de_Estado un mensaje de error que indique que la exportación no se ha completado y que se puede reintentar, SHALL mantener los datos del Donante sin cambios y no SHALL iniciar ninguna descarga.

---

# DESAFÍO

*Solo se implementa cuando el núcleo funciona.*

### Requirement 23: Simulador de deducción en el IRPF [DESAFÍO]

**User Story:** Como donante o persona responsable de la ONG, quiero estimar cuánto se deduce el donante en el IRPF, para valorar el efecto fiscal de sus donaciones.

#### Acceptance Criteria

1. THE Interfaz SHALL ofrecer la página `/simulador` (SimulatorPage), accesible desde un enlace de la navegación principal, que calcula la deducción en el navegador sin llamar a la API.
2. THE Interfaz SHALL pedir en `/simulador` únicamente el importe donado en el año (campo obligatorio) y una casilla "Soy donante recurrente" sin marcar por defecto, con un texto de ayuda asociado que explique que ser recurrente significa haber donado a la misma entidad en los tres últimos años seguidos con un importe igual o mayor cada año. THE Interfaz SHALL no pedir Donante, Ejercicio ni base liquidable.
3. WHEN la persona usuaria solicita el cálculo con un importe válido (formato es-ES, de 0,01 a 1.000.000,00 EUR, con un máximo de 2 decimales), THE Simulador_IRPF SHALL convertir el importe a Céntimos exactos y calcular la deducción con la función pura `calcDeduction(baseCents, recurrent)`, que devuelve la Base_de_Deducción, los dos tramos, la deducción total y el porcentaje efectivo.
4. THE Simulador_IRPF SHALL calcular el 80 % de la parte de la Base_de_Deducción que no excede de 250 EUR (25.000 Céntimos).
5. WHEN la casilla "Soy donante recurrente" no está marcada, THE Simulador_IRPF SHALL calcular el 40 % de la parte de la Base_de_Deducción que excede de 250 EUR (25.000 Céntimos).
6. WHEN la casilla "Soy donante recurrente" está marcada, THE Simulador_IRPF SHALL calcular el 45 % de la parte de la Base_de_Deducción que excede de 250 EUR (25.000 Céntimos).
7. THE Simulador_IRPF SHALL calcular los importes con aritmética de enteros en Céntimos, redondear cada tramo al Céntimo más próximo con la mitad redondeada hacia arriba (`pct(x, p) = floor((x * p + 50) / 100)`) y obtener la deducción total como la suma de los dos tramos ya redondeados.
8. WHEN el Simulador_IRPF calcula una deducción, THE Interfaz SHALL mostrar una tabla con `<caption>` y `<th scope>` que contiene el tramo del 80 %, el tramo del 40 % o del 45 % (con su Base_de_Deducción y su deducción) y el total, con importes en formato es-ES (por ejemplo 1.234,56 EUR), y SHALL mostrar el porcentaje efectivo (deducción total dividida entre Base_de_Deducción, con 2 decimales y coma decimal, por ejemplo 62,50 %).
9. THE Interfaz SHALL mostrar en `/simulador`, de forma visible, el aviso "Estimación orientativa con las reglas vigentes desde 2024. No sustituye el asesoramiento fiscal".
10. IF el importe está vacío, no es un número en formato es-ES, tiene más de 2 decimales o queda fuera del rango de 0,01 a 1.000.000,00 EUR, THEN THE Interfaz SHALL no calcular, no mostrar resultado, mostrar un Resumen_de_Errores enfocable con un enlace al campo, asociar al campo un mensaje de error con el formato y el rango válidos mediante `aria-invalid="true"` y `aria-describedby`, y conservar el valor introducido.
11. WHEN el Simulador_IRPF calcula una deducción, THE Interfaz SHALL anunciar el resultado (la deducción total con formato es-ES) en la Región_de_Estado.
12. FOR ALL Bases_de_Deducción mayores o iguales que 0, THE deducción calculada SHALL ser mayor o igual que 0 y menor o igual que la Base_de_Deducción (propiedad de invariante).
13. FOR ALL pares de Bases_de_Deducción A y B con A menor o igual que B y con el mismo valor de la casilla de recurrencia, THE deducción calculada para A SHALL ser menor o igual que la calculada para B (propiedad de monotonía).
14. FOR ALL Bases_de_Deducción mayores o iguales que 0 y menores o iguales que 250 EUR, THE deducción calculada SHALL ser igual al 80 % de la Base_de_Deducción redondeado al Céntimo más próximo con la mitad hacia arriba, con independencia de la casilla de recurrencia.
15. FOR ALL Bases_de_Deducción mayores o iguales que 0, THE deducción con la casilla de recurrencia marcada SHALL ser mayor o igual que la deducción con la casilla sin marcar, e igual a ella cuando la Base_de_Deducción no supera 250 EUR (propiedad de metamorfismo).

**Ampliación futura (fuera de esta versión; no son requisitos vigentes).** La versión implementada es solo de Interfaz y no consulta Donaciones. Quedan pendientes, para una ampliación posterior: (a) el endpoint `GET /api/donors/:id/irpf` y el cálculo por Donante y Ejercicio (entre 2000 y el año en curso) con el total de sus Donaciones_Cobradas; (b) la detección automática de la recurrencia a partir de las Donaciones registradas (totales de los tres Ejercicios, todos mayores que 0 y no decrecientes) y la explicación de por qué un Donante es o no recurrente; (c) el límite del 10 % de la base liquidable (art. 69 de la Ley del IRPF), con su campo opcional y su validación; (d) el aviso para Ejercicios anteriores a 2024; y (e) los mensajes para Donante persona jurídica o sin Donaciones en el Ejercicio.

### Requirement 24: Exportación CSV para el modelo 182 [DESAFÍO]

**User Story:** Como persona responsable de la ONG, quiero exportar los datos de donativos de un ejercicio, para preparar la declaración informativa del modelo 182.

#### Acceptance Criteria

1. WHEN la persona usuaria elige un Ejercicio válido y solicita la exportación, THE Exportador_182 SHALL generar un fichero CSV con una fila de encabezados seguida de exactamente una fila por Donante que tenga al menos una Donación en ese Ejercicio, ordenadas por NIF en orden ascendente, y la Interfaz SHALL ofrecer su descarga con un nombre que incluya el Ejercicio y ningún dato personal.
2. THE Exportador_182 SHALL incluir en cada fila, en este orden, el Ejercicio (4 dígitos), el NIF completo, los apellidos y nombre (o la razón social), el Código_de_Provincia (2 dígitos, "01" a "52", deducido de los dos primeros dígitos del campo código postal del Domicilio_Fiscal del Donante, sin analizar la dirección ni el municipio), la Naturaleza_Jurídica ("física" o "jurídica"), el importe total donado en el Ejercicio, el porcentaje de deducción aplicable y el indicador de recurrencia ("Sí" o "No"). El porcentaje de deducción aplicable de un Donante persona física es el porcentaje efectivo que resulta de aplicar la fórmula del Simulador_IRPF (Requisito 23.4 a 23.8) al importe total del Donante en el Ejercicio y a su indicador de recurrencia, con dos decimales. El de un Donante persona jurídica queda vacío, porque la deducción del IRPF solo corresponde a personas físicas. El Simulador_IRPF implementado no ofrece este cálculo por Donante (solo recibe un importe y la casilla de recurrencia, en la Interfaz), por lo que el Exportador_182 lo implementará en la API cuando se desarrolle este requisito.
3. THE Exportador_182 SHALL calcular el indicador de recurrencia de cada Donante, con independencia de su Naturaleza_Jurídica, con la regla de Donante_Recurrente del glosario: totales anuales del Ejercicio y de los dos Ejercicios anteriores mayores que 0 y no decrecientes, calculados con las Donaciones_Cobradas. Esta regla queda para cuando se implemente el Exportador_182: el Simulador_IRPF implementado no la aplica, porque la persona usuaria declara su recurrencia con una casilla (Requisito 23.2). Su detección automática figura como ampliación futura del Requisito 23.
4. THE Exportador_182 SHALL generar el CSV en UTF-8 con marca de orden de bytes (BOM), separador punto y coma, encabezados en español, e importes con dos decimales, coma decimal, sin separador de miles y sin símbolo de moneda. Los campos que contengan punto y coma, comillas dobles o saltos de línea irán entre comillas dobles, y las comillas dobles internas se duplicarán.
5. FOR ALL Ejercicios, THE suma de los importes de la columna de importe total donado del CSV, calculada en Céntimos enteros, SHALL ser igual a la suma de las Donaciones de ese Ejercicio en la Base_de_Datos, con una diferencia de 0 Céntimos (propiedad de invariante).
6. IF el Ejercicio elegido no tiene Donaciones, THEN THE Interfaz SHALL mostrar en la Región_de_Estado un mensaje que indique que no hay Donaciones en ese Ejercicio, no generar ni descargar ningún fichero y mantener seleccionado el Ejercicio elegido.
7. IF el valor de un campo de texto (NIF, apellidos y nombre, o razón social) empieza por `=`, `+`, `-`, `@`, tabulador o retorno de carro, THEN THE Exportador_182 SHALL prefijar el valor con una comilla simple para evitar la inyección de fórmulas en hojas de cálculo. Los campos de importe y porcentaje no se prefijan.
8. THE Interfaz SHALL mostrar, junto al botón de exportación y antes de la descarga, un texto que indique que el CSV es un fichero de apoyo y no el fichero oficial de presentación telemática, que los campos deben revisarse con el diseño de registro vigente de la Agencia Tributaria y que el fichero contiene NIF completos y debe guardarse con las mismas precauciones que cualquier dato personal.
9. THE documento `design.md` SHALL contrastar las columnas del CSV con el diseño de registro oficial del Modelo_182 antes de implementar el Exportador_182, y SHALL dejar documentadas las diferencias que se mantengan (por ejemplo, el significado del porcentaje de deducción y del indicador de recurrencia).
10. IF el Ejercicio introducido no es un número entero de 4 dígitos entre 2000 y el año de la fecha actual (ambos incluidos), THEN THE Interfaz SHALL mostrar un error de validación junto al campo, asociado a él y recogido en el Resumen_de_Errores, y no solicitar la exportación a la API.
11. IF el campo código postal de un Donante incluido en la exportación no produce un Código_de_Provincia entre "01" y "52", THEN THE Exportador_182 SHALL dejar vacío el Código_de_Provincia de esa fila, mantener la fila en el CSV, y la Interfaz SHALL mostrar en la Región_de_Estado un aviso con los Donantes afectados (nombre o razón social y NIF parcialmente oculto).
12. IF la generación del CSV falla, THEN THE Interfaz SHALL mostrar en la Región_de_Estado un mensaje de error que indique que no se ha podido generar el fichero y que se puede reintentar, no ofrecer ningún fichero parcial y conservar el Ejercicio elegido.
13. THE Exportador_182 SHALL incluir en el CSV, en las filas, importes y recuentos de los criterios 1 a 6, solo las Donaciones_Cobradas; un Donante cuyas Donaciones del Ejercicio son todas Donaciones_Pendientes_de_Cobro no genera fila.

---

# OPCIONAL

*Solo si da tiempo. No forma parte del alcance obligatorio ni condiciona la evaluación del núcleo.*

### Requirement 25: Plantilla CloudFormation con VPC y endpoint de S3 [OPCIONAL]

**User Story:** Como desarrollador, quiero una plantilla que despliegue la aplicación en una red privada, para que S3 solo sea accesible desde esa red.

#### Acceptance Criteria

1. WHERE se despliega la plantilla opcional, THE plantilla CloudFormation SHALL crear una VPC, una subred privada sin ruta hacia un Internet Gateway ni hacia un NAT Gateway, una instancia EC2 de tamaño micro o small con el perfil `LabInstanceProfile` indicado por nombre, y un VPC Gateway Endpoint de S3 asociado a la tabla de rutas de esa subred.
2. WHERE se despliega la plantilla opcional, THE plantilla SHALL añadir al Almacén_S3 una política que deniegue todo acceso cuyo `aws:SourceVpce` sea distinto del identificador del endpoint creado, y que conserve la denegación de todo tráfico sin HTTPS (`aws:SecureTransport` igual a false).
3. THE plantilla SHALL no crear NAT Gateway, usuarios IAM, grupos IAM, roles IAM ni políticas IAM propias.
4. THE plantilla SHALL desplegar todos sus recursos en la región us-east-1 y SHALL no incluir credenciales ni valores secretos.
5. IF el despliegue de la plantilla falla, THEN THE CloudFormation SHALL revertir la creación de la pila, no dejar ningún recurso creado por la plantilla y mostrar en los eventos de la pila el recurso que falló y su motivo.
6. THE README SHALL documentar los pasos para desplegar la plantilla, los recursos que crea, los pasos para eliminar la pila y comprobar que no quedan recursos con coste, y la advertencia de que el uso es opcional y no afecta al núcleo de la Aplicación.

---

# REQUISITOS NO FUNCIONALES TRANSVERSALES

Los requisitos no funcionales de accesibilidad, diseño responsive, protección de datos y seguridad están definidos como requisitos del núcleo: accesibilidad (15 y 16), responsive (17), protección de datos (5, 14 y 22) y seguridad (12 y 13). Los demás se concretan a continuación.

### Requirement 26: Rendimiento básico [NÚCLEO]

**User Story:** Como persona usuaria, quiero que la aplicación responda con rapidez, para trabajar con fluidez durante la demostración.

#### Acceptance Criteria

1. WHEN la API recibe una petición de lectura o escritura de datos (excepto la generación de PDF, la subida al Almacén_S3 y la exportación del CSV del Modelo_182, que tienen sus propios límites) con la Base_de_Datos local con hasta 1.000 Donantes y 10.000 Donaciones, THE API SHALL enviar la respuesta completa en un máximo de 500 ms, medido desde que recibe la petición hasta que termina de enviar la respuesta, en el equipo local de demostración y sin otras peticiones simultáneas.
2. WHEN la persona usuaria abre la página de un Certificado (con hasta 100 Donaciones en el Certificado_Anual, y con la Base_de_Datos con hasta 1.000 Donantes y 10.000 Donaciones), THE Interfaz SHALL mostrar el Certificado con todo su contenido legal visible en un máximo de 2 segundos, medido desde la navegación hasta que se muestra el contenido completo, con la API local.
3. WHEN la API genera el CSV del Modelo_182 para un Ejercicio con hasta 10.000 Donaciones, THE Exportador_182 SHALL tener el fichero completo y listo para su descarga en un máximo de 5 segundos, medido desde que la API recibe la petición.
4. WHILE la Interfaz espera una respuesta de la API durante más de 1 segundo, THE Interfaz SHALL mostrar un indicador de carga con texto visible ("Cargando…" o equivalente) y anunciarlo en la Región_de_Estado.
5. IF la API no responde en un plazo de 10 segundos, THEN THE Interfaz SHALL mostrar un mensaje de error comprensible que indique que el servidor no responde y ofrezca reintentar la acción, y SHALL conservar los datos que la persona usuaria había introducido en el formulario.

### Requirement 27: Pruebas y comprobaciones de calidad [NÚCLEO]

**User Story:** Como persona evaluadora, quiero ver pruebas automáticas y una lista de comprobación, para confiar en la validez del certificado y en la accesibilidad.

#### Acceptance Criteria

1. THE repositorio SHALL incluir pruebas con Vitest para el Validador_NIF, la conversión de importes a Céntimos, la generación del contenido del Certificado y los controladores de la API, con estas coberturas mínimas: (a) el Validador_NIF, al menos un NIF válido y uno no válido de cada tipo (DNI, NIE y CIF); (b) la conversión a Céntimos, al menos un importe con dos decimales, uno sin decimales, el mínimo de 0,01 EUR y el máximo de 1.000.000,00 EUR; (c) el contenido del Certificado, la presencia de NIF y datos de identificación del Donante (con dirección, código postal y municipio por separado) y de la Entidad, la mención de beneficiaria del mecenazgo, la fecha, el importe, el carácter irrevocable de la Donación y una Referencia_de_Certificado con el formato `CERT-AAAA-NNNNNN`; (d) cada controlador de la API, al menos un caso de éxito y un caso de entrada no válida, incluido el rechazo del alta de Donante con código `POLICY_ACK_REQUIRED` cuando falta la Aceptación_de_Política; (e) la asignación de la Referencia_de_Certificado, con casos de primera emisión, reemisión del mismo Certificado y cambio de Ejercicio; (f) el Token_de_Certificado, con casos de longitud mínima de 128 bits, unicidad en varias generaciones y respuesta 404 ante un token desconocido; (g) el cobro de Donaciones públicas, con casos de alta pública que responde `status: 'pending'` sin emitir certificado ni consumir número, consulta del token pendiente (200 `pending` sin datos personales), `PAYMENT_PENDING` (409) en el certificado de gestión de una Donación pendiente, cobro mediante `POST /api/donations/:id/collect` y emisión posterior con asignación de referencia en la primera consulta, y exclusión de las Donaciones pendientes en el Panel_de_Impacto.
2. THE repositorio SHALL incluir pruebas con Vitest de la función `calcDeduction` del Simulador_IRPF (`frontend/src/test/irpf.test.js`) con ejemplos y un barrido de importes que comprueben como mínimo que (a) la deducción calculada nunca es negativa ni superior a la Base_de_Deducción, (b) es monótona no decreciente, (c) con la casilla de recurrencia marcada nunca es menor y es igual hasta 250 EUR, y (d) el redondeo es el del Requisito 23.7; y pruebas de la página `/simulador` (`frontend/src/test/simulator.test.jsx`) con el caso del 40 %, el del 45 %, el importe inválido y axe. WHERE se implementa el Requisito 24, THE repositorio SHALL incluir además pruebas basadas en propiedades con fast-check para el Exportador_182 que comprueben como mínimo que el total exportado de cada Donante en un Ejercicio coincide con la suma de sus Donaciones_Cobradas de ese Ejercicio.
3. THE repositorio SHALL incluir pruebas basadas en propiedades con fast-check para el Validador_NIF y para el formato de importes y fechas (Requisitos 2 y 8), que comprueben como mínimo que (a) todo NIF generado con formato y dígito o letra de control correctos es aceptado, (b) todo NIF con el dígito o letra de control alterado es rechazado, (c) formatear un importe en es-ES y volver a convertirlo a Céntimos devuelve el valor original, (d) convertir una fecha de ISO 8601 a dd/mm/aaaa y de vuelta devuelve la fecha original, (e) para toda secuencia generada de solicitudes de certificados, con reemisiones repetidas y en cualquier orden, las referencias asignadas en cada Ejercicio son únicas y consecutivas desde 000001 (Requisito 9, criterio 18), y (f) para todo conjunto generado de Donaciones, la suma de los totales por mes del Panel_de_Impacto es igual al total del Ejercicio y la suma de los totales por forma de pago es igual al total recaudado (Requisito 30). Cada propiedad SHALL ejecutarse con al menos 100 casos generados.
4. THE repositorio SHALL usar solo datos ficticios en todas las pruebas, con NIF de formato válido pero inventados y sin datos personales reales de ninguna persona.
5. THE README SHALL incluir las instrucciones para arrancar la Aplicación y una lista de comprobación de accesibilidad y de diseño responsive con los pasos de: navegación con Tab y Mayús+Tab, contraste y foco visible, 320 px y zoom al 200 %, y resultado de axe sin errores graves. Cada paso SHALL indicar qué se comprueba y el resultado esperado.
6. WHEN se prueba cada página de la Interfaz con axe-core, THE Interfaz SHALL mostrar cero infracciones de impacto serio o crítico.
7. WHEN se ejecutan las pruebas de la API y de la Interfaz en modo de ejecución única, THE repositorio SHALL completar la ejecución con cero pruebas fallidas y sin modificar los datos de la Base_de_Datos de demostración.
8. IF alguna prueba falla durante la ejecución, THEN THE repositorio SHALL finalizar la ejecución indicando que ha fallado e identificando el nombre de cada prueba fallida.

### Requirement 28: Página pública de la entidad [NÚCLEO]

**User Story:** Como persona interesada en donar, quiero conocer la ONG (logo, misión y contacto) desde una página pública, para decidir si quiero donar.

#### Acceptance Criteria

1. WHEN una persona abre la ruta `/` sin autenticación, THE Interfaz SHALL mostrar la Página_Pública con el logo, la denominación, la misión, el correo de contacto y el teléfono de contacto de la Entidad, el enlace "Donar" y el Pie_Legal, con los datos de la ficha de la Entidad y en un máximo de 2 segundos desde la respuesta de la API.
2. THE Interfaz SHALL mostrar como logo una imagen SVG ficticia incluida en la propia Interfaz, con un texto alternativo que contenga la denominación de la Entidad, sin cargar ningún recurso de terceros.
3. THE Interfaz SHALL mostrar en la Página_Pública un enlace con el texto "Donar" que lleva a `/donar`, con un área pulsable de al menos 44 x 44 px.
4. THE Interfaz SHALL ofrecer en la ficha de la Entidad (Requisito 1) los campos "Misión" (de 1 a 500 caracteres), "Correo de contacto" y "Teléfono de contacto", cada uno con etiqueta visible, y THE API SHALL guardar estos tres datos junto con los cinco campos existentes de la ficha y devolverlos en la ficha actualizada.
5. IF la misión supera los 500 caracteres, el correo de contacto no tiene formato de correo válido o supera los 120 caracteres, o el teléfono de contacto no tiene entre 9 y 15 dígitos (admitiendo espacios y un `+` inicial), THEN THE API SHALL rechazar la petición con código HTTP 400, un mensaje en español por cada campo erróneo y la ficha guardada anteriormente sin cambios.
6. IF la ficha de la Entidad no tiene misión, correo de contacto o teléfono de contacto, THEN THE Interfaz SHALL mostrar en lugar del dato ausente un aviso que indique cuál falta, y SHALL seguir mostrando el resto de la Página_Pública sin error.
7. THE Página_Pública SHALL cumplir los Requisitos 15 y 17 con un único `<h1>` (la denominación de la Entidad), los elementos `<header>`, `<nav aria-label>`, `<main id="contenido">` y `<footer>`, el enlace "Saltar al contenido" como primer elemento enfocable, contraste de texto de al menos 4,5:1 y, a 320 px de ancho, ningún desplazamiento horizontal de la página.
8. THE Página_Pública SHALL funcionar sin cookies, sin `localStorage` ni `sessionStorage`, sin analítica ni recursos de terceros, y sin mostrar datos personales de ningún Donante.
9. IF la API no responde en 10 segundos o devuelve un error al cargar la ficha de la Entidad, THEN THE Interfaz SHALL mostrar un mensaje en español que indique que no se pudo cargar la información, anunciarlo en la Región_de_Estado y ofrecer un botón "Reintentar", sin dejar de mostrar el enlace "Donar" y el Pie_Legal.

### Requirement 29: Flujo público de donación y descarga del certificado [NÚCLEO]

**User Story:** Como persona donante, quiero registrarme, donar y descargar mi certificado desde la zona pública, para poder deducir mi donación en el IRPF sin depender de la ONG.

#### Acceptance Criteria

1. THE Interfaz SHALL ofrecer en `/donar`, sin autenticación, un formulario con los campos y las reglas de los Requisitos 3 (criterios 2, 3, 4 y 7) y 5 (criterios 1, 2 y 3) y, además, los campos obligatorios "Importe" (Requisito 6, criterios 5 y 9) y "Forma de pago" (Requisito 6, criterio 3), con la Aceptación_de_Política sin marcar por defecto y con el texto visible, inmediatamente antes del botón de envío, "Pago simulado: no se realizará ningún cargo real".
2. WHEN la persona envía el formulario de `/donar` con datos válidos y la Aceptación_de_Política marcada, THE API SHALL, en una única transacción, crear el Donante y la Donación con la fecha del día en la zona horaria Europe/Madrid (ignorando cualquier fecha enviada por el cliente), con `status = 'pending'` (Donación_Pendiente_de_Cobro) y con el Token_de_Certificado guardado en la columna `public_token` de la Donación, y responder con código HTTP 201 y el cuerpo `{ "status": "pending", "token": "..." }`, sin emitir ningún Certificado, sin devolver Referencia_de_Certificado y sin consumir ningún número del Contador_de_Certificados.
3. THE API SHALL generar cada Token_de_Certificado con un generador criptográfico, con al menos 128 bits de entropía, único y sin derivarlo de identificadores ni de datos personales, y THE Interfaz SHALL mostrar en la confirmación de `/donar` que la donación está pendiente de cobro y que el certificado se emitirá cuando la Entidad confirme el cobro, junto con el enlace "Ver mi certificado" a `/certificado/:token`, anunciar la confirmación en la Región_de_Estado y mover el foco al `<h1>` de la confirmación.
4. WHEN una persona abre `/certificado/:token` con el Token_de_Certificado de una Donación_Cobrada, THE API SHALL responder con código HTTP 200 y `{ "status": "issued", ... }` con el contenido del Certificado_Individual, asignando la Referencia_de_Certificado la primera vez que se consulta y devolviendo la misma en las consultas posteriores (Requisito 9, criterios 14 y 15), y THE Interfaz SHALL mostrar el Certificado_Individual con el contenido del Requisito 9 y los controles de impresión del Requisito 10, sin pedir autenticación, y SHALL ofrecer además el botón "Descargar PDF" WHERE existe la mejora del Requisito 19.
5. IF el Token_de_Certificado no corresponde a ningún certificado o no tiene el formato esperado, THEN THE API SHALL responder con código HTTP 404 y el código de error `CERTIFICATE_NOT_FOUND` con un mensaje genérico, sin revelar ningún dato del Donante, de la Donación ni de la Entidad, y THE Interfaz SHALL mostrar el mismo mensaje con un enlace a `/`.
6. IF el NIF ya está registrado como Donante, THEN THE API SHALL responder con código HTTP 409 y el código de error `DONOR_ALREADY_REGISTERED`, con un mensaje genérico que indique que se contacte con la Entidad (la Entidad registra a los Donantes recurrentes desde el área de gestión), sin revelar ningún dato del Donante existente y sin guardar ningún dato.
7. IF una misma dirección IP envía más de 10 peticiones por minuto a las rutas públicas de la API (creación de la donación pública y consulta del certificado por token), THEN THE API SHALL rechazar las peticiones adicionales con código HTTP 429, el código de error `RATE_LIMITED` en el formato de error común y la cabecera `Retry-After`, sin registrar la dirección IP en los registros (logs).
8. IF la Entidad no consta como acogida al Régimen_Fiscal_49_2002, THEN THE API SHALL rechazar la donación pública con código HTTP 409 y el código de error `ENTITY_NOT_ELIGIBLE`, sin crear Donante, Donación ni certificado, y THE Interfaz SHALL mostrar el motivo en un mensaje en español anunciado en la Región_de_Estado.
9. IF la API rechaza la petición por errores de validación (`INVALID_NIF`, `POLICY_ACK_REQUIRED`, `INVALID_AMOUNT`, `INVALID_PAYMENT_METHOD` u otros del Requisito 3) o falla por un error interno, THEN THE API SHALL no guardar el Donante ni la Donación ni consumir ningún número del Contador_de_Certificados, y THE Interfaz SHALL aplicar el Requisito 16 (Resumen_de_Errores enfocable, anuncio en la Región_de_Estado y conservación de los valores introducidos, salvo la casilla de Aceptación_de_Política).
10. WHEN una persona abre `/certificado/:token` con el Token_de_Certificado de una Donación_Pendiente_de_Cobro, THE API SHALL responder con código HTTP 200 y `{ "status": "pending", "donations": [{ "date", "dateEs", "amountEs" }] }`, con la fecha y el importe de la Donación y sin ningún dato personal del Donante ni de la Entidad, sin asignar ningún número del Contador_de_Certificados, y THE Interfaz SHALL mostrar en lugar del certificado un aviso, anunciado en la Región_de_Estado, que indique que la donación está pendiente de cobro y que el certificado se emitirá cuando la Entidad confirme el cobro, sin controles de impresión ni descarga.
11. WHEN la persona usuaria pulsa en `/donaciones` el botón "Marcar como cobrada la donación de {nombre}" de una Donación_Pendiente_de_Cobro, THE Interfaz SHALL enviar `POST /api/donations/:id/collect`, THE API SHALL cambiar el estado de la Donación a `paid` (Donación_Cobrada) y responder con código HTTP 200 y la Donación actualizada, y THE Interfaz SHALL anunciar en la Región_de_Estado que la donación del Donante se ha marcado como cobrada y que ya se puede emitir su certificado. Repetir la operación sobre una Donación ya cobrada SHALL dejarla cobrada sin otro cambio (idempotencia).
12. THE Interfaz SHALL mostrar en el listado de `/donaciones` una columna "Estado" con el texto "Pendiente de cobro" o "Cobrada" en cada Donación, y SHALL ofrecer el botón de cobro del criterio 11 solo en las Donaciones_Pendientes_de_Cobro y el enlace al certificado de gestión solo en las Donaciones_Cobradas.
13. IF `POST /api/donations/:id/collect` recibe un identificador que no es un número entero positivo o que no corresponde a ninguna Donación, THEN THE API SHALL responder con código HTTP 404 y el código de error `DONATION_NOT_FOUND`, sin modificar ningún dato.
14. FOR ALL Donaciones registradas desde la zona pública, THE API SHALL emitir el Certificado y asignar la Referencia_de_Certificado solo después de que la Donación sea una Donación_Cobrada, de modo que mientras la Donación sea pendiente de cobro el Contador_de_Certificados no avance (propiedad de invariante).

### Requirement 30: Panel de impacto de la ONG [NÚCLEO]

**User Story:** Como persona responsable de la ONG, quiero ver un cuadro de mando con el impacto de las donaciones, para conocer la evolución de la recaudación y comunicarla.

#### Acceptance Criteria

1. WHEN la persona usuaria abre `/panel`, THE API SHALL calcular en Céntimos enteros, contando solo las Donaciones_Cobradas (las Donaciones_Pendientes_de_Cobro no suman en ningún dato del panel), y THE Interfaz SHALL mostrar con formato es-ES el total recaudado, el número de Donaciones, el número de Donantes (Donantes con al menos una Donación_Cobrada) y la donación media (total recaudado dividido entre el número de Donaciones, redondeada al Céntimo más próximo, y 0,00 EUR si no hay Donaciones).
2. THE Panel_de_Impacto SHALL mostrar el total recaudado por Ejercicio, el total recaudado por cada uno de los 12 meses del Ejercicio seleccionado (con 0,00 EUR en los meses sin Donaciones) y el total recaudado por forma de pago.
3. WHEN la persona usuaria cambia el Ejercicio en el selector del Panel_de_Impacto, THE Interfaz SHALL actualizar los totales por mes en un máximo de 1 segundo, anunciar el cambio en la Región_de_Estado y mantener el foco en el selector; el valor inicial del selector SHALL ser el Ejercicio más reciente con Donaciones.
4. THE Panel_de_Impacto SHALL mostrar las 5 últimas Donaciones_Cobradas, ordenadas por fecha descendente y, a igualdad de fecha, por fecha de alta descendente, con nombre o razón social del Donante, NIF parcialmente oculto (formato `12345***Z`), fecha en formato dd/mm/aaaa e importe en formato es-ES, y SHALL no mostrar ningún otro dato personal.
5. THE Interfaz SHALL presentar cada gráfico de barras con un título, una tabla equivalente con `<caption>` y `<th scope>`, el valor de cada barra en texto visible, barras con contraste de al menos 3:1 frente al fondo y sin transmitir información solo con el color, y SHALL adaptarlo a 320 px de ancho sin desplazamiento horizontal de la página.
6. FOR ALL conjuntos de Donaciones, la suma de los totales por mes de un Ejercicio SHALL ser igual al total de ese Ejercicio, y la suma de los totales por forma de pago y la suma de los totales por Ejercicio SHALL ser iguales al total recaudado (propiedad de invariante).
7. IF no existe ninguna Donación_Cobrada, THEN THE Interfaz SHALL mostrar en lugar de los gráficos un mensaje en español que indique que todavía no hay donaciones, con un enlace al registro de Donaciones, y anunciarlo en la Región_de_Estado.
8. IF la API no responde en 10 segundos o devuelve un error al cargar el Panel_de_Impacto, THEN THE Interfaz SHALL anunciar en la Región_de_Estado un mensaje en español que indique que no se pudo cargar el panel y mostrar un botón "Reintentar", sin mostrar datos parciales.
9. WHEN la API recibe la petición de datos del Panel_de_Impacto con la Base_de_Datos con hasta 1.000 Donantes y 10.000 Donaciones, THE API SHALL enviar la respuesta completa en un máximo de 500 ms, medido según el Requisito 26 (criterio 1).
