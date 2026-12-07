# AULA INTELIGENTE
## Aplicación web pública multiplataforma

**Aplicación pública:** https://angelmaltos03-alt.github.io/aula-inteligente-web/  
**Repositorio:** https://github.com/angelmaltos03-alt/aula-inteligente-web  
**Repositorio de desarrollo:** https://github.com/angelmaltos03-alt/aula-inteligente

AULA INTELIGENTE es una herramienta docente para organizar actividades, rúbricas, asistencias, entregas, evaluaciones y retroalimentación. Su objetivo es ayudar al docente a revisar evidencias de los estudiantes con criterios explícitos, mantener las ponderaciones institucionales y producir comentarios claros que puedan compartirse con el alumno.

La aplicación pública se ejecuta como sitio estático en **GitHub Pages**. El navegador realiza la lectura de documentos y el procesamiento académico. La versión pública no depende de Render, de un servidor API propio, de claves de OpenAI ni de créditos de inferencia.

---

## 1. ¿Cómo se organiza AULA?

La navegación principal se presenta en una barra lateral vertical. En pantallas pequeñas se convierte en un menú desplegable.

| Módulo | Para qué sirve |
|---|---|
| **0 · Temario y dosificación** | Leer un temario, antología o planeación y organizar sus contenidos en sesiones semanales durante cuatro meses. |
| **Resumen** | Consultar el estado de la sesión y el avance general. |
| **1 · Actividad** | Registrar materia, grupo, modalidad, parcial, consigna, rúbrica y penalizaciones. |
| **2 · Asistencias Excel** | Importar el libro de asistencia del grupo y obtener asistencias, faltas, retardos, justificantes y puntos extra. |
| **3 · Trabajos** | Cargar las entregas, identificar al alumno, revisar evidencias y evaluar. |
| **4 · Calificaciones** | Consultar resultados, puntuaciones y retroalimentación para el alumno. |
| **5 · Similitud** | Comparar entregas y localizar fragmentos de texto coincidentes para revisión docente. |
| **6 · Evidencia** | Consultar fragmentos del trabajo que sustentan los criterios de evaluación. |
| **7 · Tutor IA** | Dar orientación formativa a partir de la actividad, el trabajo y la retroalimentación disponibles. |
| **8 · Generador** | Crear actividades y rúbricas NEMAX con propuestas pedagógicas, instrucciones y criterios editables. |
| **9 · Modo examen** | Generar exámenes, versiones A/B y oportunidades; exportar el examen y la clave docente a Word. |
| **10 · Banco** | Guardar, importar y exportar ejemplos de evidencias académicas como referencias para la calibración docente. |

Los módulos complementarios se cargan desde `public/features.js` y `public/syllabus.js`.

## 2. Flujo de trabajo recomendado

1. **Registrar la actividad.** Indicar materia, grupo, modalidad y parcial. Pegar la consigna o cargar el documento.
2. **Revisar la extracción.** Comprobar nombre de la actividad, objetivos, instrucciones, criterios de la rúbrica y penalizaciones. Aprobar las penalizaciones que realmente correspondan.
3. **Importar asistencias.** Cargar el Excel del grupo o usar el registro manual de sesiones disponible en la interfaz.
4. **Cargar trabajos.** Incorporar los archivos de los alumnos. AULA intenta extraer el nombre del estudiante y el contenido del documento.
5. **Evaluar y revisar.** Consultar puntuaciones, evidencias, observaciones y alertas. La decisión final corresponde al docente.
6. **Compartir resultados.** Copiar o exportar la retroalimentación y las calificaciones antes de cerrar la sesión.

La retroalimentación está pensada para que el docente pueda copiarla al sistema académico institucional (por ejemplo, DMAX), de modo que el estudiante conozca sus aciertos, áreas de mejora, evaluación y asistencia.

## 3. Reglas de evaluación institucionales

Las ponderaciones predeterminadas son:

| Componente | Ponderación |
|---|---:|
| Rúbrica de la actividad | 50% |
| Asistencia | 20% |
| Actividades de clase | 30% |
| **Total** | **100%** |

La rúbrica de actividad conserva sus valores originales (normalmente 50 puntos) y el motor normaliza el resultado para aplicar el componente correspondiente.

### Parciales y sesiones

| Parcial | Sesiones consideradas |
|---|---|
| Primer parcial | S1–S3 |
| Segundo parcial | S4–S7 |
| Tercer parcial | S8–S11 |

El cálculo de asistencia del parcial se basa en las sesiones que pertenecen a ese parcial. Si el alumno tiene asistencia en todas las sesiones aplicables, obtiene el 100% de asistencia de ese parcial; las faltas y retardos reducen el resultado según las reglas configuradas.

Reglas registradas:
- Tres retardos equivalen a una falta.
- Los justificantes se identifican por separado y se excluyen del denominador de asistencia conforme a la regla institucional.
- El Excel del grupo es la fuente para asistencias, faltas, retardos, justificantes y puntos extra cuando se importa.
- La asistencia corresponde al alumno y al grupo/modalidad, no a cada materia por separado. Si un mismo grupo comparte asistencia para dos materias, se utiliza el mismo registro del grupo.
- Los puntos extra se muestran como componente separado y la calificación final se limita a 10.

### Modo Normal y Modo Duro

- **Normal:** utiliza una interpretación más flexible de la evidencia y reconoce desarrollo parcial cuando existe sustento en el trabajo.
- **Duro:** aplica la evaluación más estricta respecto de los criterios y la evidencia solicitada.
- El modo seleccionado debe revisarse antes de evaluar; el docente conserva la decisión final y puede revisar los casos dudosos.

Las penalizaciones se extraen de la consigna, pero deben revisarse y aprobarse. No se deben aplicar automáticamente solo porque el texto haya sido detectado.

## 4. Lectura de documentos y archivos

La aplicación utiliza lectores en el navegador para los formatos admitidos por cada módulo:

- **PDF:** extracción de texto; para documentos escaneados puede intervenir OCR cuando la ruta de lectura y los recursos requeridos estén disponibles.
- **Word DOCX:** extracción del texto y lectura de imágenes insertadas cuando el lector correspondiente puede procesarlas.
- **PowerPoint PPTX:** extracción del texto de las diapositivas.
- **Excel XLSX:** lectura de hojas, encabezados, sesiones y datos de asistencia/puntos extra.
- **TXT y Markdown:** lectura directa.
- **Imágenes:** OCR cuando el formato y los datos de idioma necesarios están disponibles.
- **Word antiguo DOC:** convertir a DOCX antes de cargarlo si el lector no lo admite.

La aplicación puede tardar en la primera lectura si necesita descargar una biblioteca o datos de idioma. La lectura de documentos escaneados depende de la calidad de imagen, orientación, resolución y legibilidad de la escritura manual.

### Identificación del alumno

Al cargar trabajos, AULA busca el nombre del estudiante en el documento para facilitar la asignación de la entrega. La extracción puede fallar si el nombre está ausente, escrito a mano de forma ilegible, dentro de una imagen borrosa o en un lugar no reconocido. El docente debe confirmar la identidad antes de calificar.

## 5. Evaluador con modelo abierto

AULA incorpora una opción experimental de evaluación con **Qwen3.5 mediante WebLLM y WebGPU**, ejecutada en el navegador.

- Modelos disponibles: Qwen3.5 2B y Qwen3.5 4B cuantizados.
- En pantallas táctiles/móviles se selecciona inicialmente 2B como opción más ligera.
- La primera descarga del modelo requiere conexión, varios GB de espacio y un dispositivo/navegador compatible.
- La disponibilidad de WebGPU no garantiza que todos los teléfonos puedan cargar el modelo: depende de la memoria y capacidad gráfica.
- El modelo propone puntuaciones, justificaciones y fragmentos de evidencia.
- El sistema verifica que los fragmentos propuestos existan en el texto extraído. La ausencia de evidencia verificable debe pasar a revisión docente.
- Qwen3.5 es una alternativa abierta y experimental; no debe considerarse equivalente a GPT-4.1-mini sin pruebas de calibración con trabajos reales previamente calificados.

La interfaz y los lectores de documentos pueden utilizarse aunque el equipo no pueda ejecutar el modelo local, pero las funciones que dependen de la inferencia IA requieren WebGPU compatible.

## 6. Herramientas académicas complementarias

Estas herramientas se encuentran en `public/features.js`:

### Comparador de similitud entre trabajos
Compara entregas cargadas y muestra secuencias de texto compartidas. Una coincidencia es una señal para investigar, no una declaración automática de plagio. Los textos comunes, instrucciones compartidas y citas pueden producir coincidencias legítimas.

### Evidencia verificable por criterio
Presenta el fragmento del trabajo que sustenta la evaluación de un criterio, para facilitar la revisión y la justificación de los puntos.

### Tutor IA por alumno
Utiliza el contexto disponible de la actividad, el trabajo y la retroalimentación para explicar conceptos y sugerir pasos de mejora o práctica.

### Generador automático de actividades / rúbricas NEMAX
Construye actividades directamente en el navegador, sin depender de IA generativa ni de que Qwen esté preparado. Utiliza asignatura, temas, producto y complejidad para crear los cuatro campos pedagógicos, instrucciones, pasos, requisitos, materiales y una rúbrica de cinco criterios que suma exactamente 50 puntos. La vista imprimible conserva el formato institucional NEMAX, con observaciones y firma docente.

#### Productos esperados disponibles

El selector distingue siete productos. Cada uno tiene una plantilla y cuatro propuestas pedagógicas iniciales —objetivo general, aprendizaje esperado, objetivo específico y habilidades a desarrollar— que se cargan como texto editable:

| Producto esperado | Enfoque de la actividad |
|---|---|
| **Investigación técnica** | Delimitar un tema, consultar fuentes confiables, analizar información técnica y presentar conclusiones sustentadas. |
| **Estudio de caso** | Interpretar una situación, identificar el problema, analizar causas y consecuencias y justificar alternativas de solución. |
| **Presentación** | Sintetizar y jerarquizar información para comunicarla mediante diapositivas y recursos visuales. |
| **Exposición** | Preparar y explicar oralmente los conceptos, procedimientos y aplicaciones, además de responder preguntas. |
| **Mapa conceptual o comparativo** | Organizar conceptos y relaciones mediante jerarquías, conectores, categorías o criterios de comparación. |
| **Proyecto aplicado** | Diseñar una propuesta o solución para una necesidad o problema, considerando alcance, acciones, recursos y resultados. |
| **Reporte escrito** | Comunicar el análisis mediante un documento académico organizado, con introducción, desarrollo y conclusiones. |

Al cambiar de producto, las propuestas se actualizan solo cuando el campo sigue vacío o conserva el texto predeterminado anterior; se respetan las modificaciones del docente. El botón **Restablecer propuestas predeterminadas del producto** recupera las cuatro propuestas del producto seleccionado. El docente también puede borrar deliberadamente un campo. La generación no debe convertir esos campos vacíos en textos automáticos no solicitados.

Las instrucciones, pasos, requisitos, materiales y la rúbrica se adaptan al producto elegido y a la complejidad. La rúbrica tiene cinco criterios de 10 puntos cada uno (50 puntos en total).

### Modo examen
Permite generar versiones A/B, mezclar reactivos y opciones y calificar preguntas objetivas. El docente debe revisar el examen generado antes de aplicarlo y confirmar que corresponda al temario y al formato institucional vigente.

### Banco de evidencias académicas
Permite guardar ejemplos etiquetados por el docente, exportarlos/importarlos en JSON y utilizarlos como referencias de calibración para criterios con el mismo nombre. Antes de compartir un archivo del banco, revisa y elimina datos personales o información identificable.

## 7. Temario y dosificación

El módulo `public/syllabus.js` permite cargar o pegar un temario, antología o planeación para extraer los temas y proponer una distribución entre los tres parciales.

Los formatos indicados en la interfaz incluyen PDF, DOCX, Excel XLSX/XLS/CSV, TXT, Markdown, PowerPoint y texto pegado. La lectura de cada formato depende de que el navegador disponga de la biblioteca y los recursos correspondientes.

La propuesta de dosificación es una ayuda para el docente. Debe verificarse con el programa oficial, la duración del cuatrimestre y el avance real del grupo antes de generar actividades o exámenes.

## Carga directa del PDF del temario en Rúbrica y Examen

Los módulos **Generador de rúbricas / actividades NEMAX** y **Modo examen** incluyen cada uno su propio campo para cargar el PDF del programa o temario de clase. No es necesario abrir primero el módulo general de dosificación.

Al pulsar **Leer PDF del temario**, el sistema:
1. Extrae el texto del PDF en el navegador y analiza asignatura, clave, objetivos, unidades, temas y subtemas.
2. Recupera actividades bajo conducción académica e independientes, además de los criterios de evaluación y sus porcentajes.
3. Solicita evidencia textual para cada dato administrativo. Asignatura, carrera, academia, docente, cuatrimestre, sección, turno, fecha, lugar, nivel y duración se completan solo si el dato puede respaldarse con el texto fuente; los demás quedan vacíos.
4. Identifica los fines de aprendizaje y objetivos del curso cuando aparecen expresamente, pero no inventa ni redacta los cuatro campos de la actividad.
5. Muestra los temas y fragmentos de origen para que el docente pueda revisar la extracción.
6. El docente selecciona los temas, el producto esperado y la complejidad. El lector no cambia esas decisiones automáticamente.
7. El generador NEMAX construye los cuatro campos pedagógicos, instrucciones, pasos y una rúbrica de cinco criterios (10 puntos cada uno) mediante plantillas locales; no llama a Qwen.

El ejemplo de programa de **Metrología y Normalización** contiene los datos de asignatura, clave AI-0801, octavo cuatrimestre, fines de aprendizaje, cinco unidades temáticas, actividades de aprendizaje bajo conducción de un académico e independientes, y criterios de evaluación. El lector está diseñado para buscar esas secciones, sin depender de que otro programa use exactamente los mismos títulos.

**Importante sobre las ponderaciones:** los porcentajes de evaluación que se extraen del PDF se muestran como información propia del programa académico. No reemplazan la ponderación de evaluación predeterminada de AULA: 50% rúbrica, 20% asistencia y 30% actividades de clase. El docente debe revisar la información extraída antes de generar y aplicar una actividad o examen.

El cargador directo admite PDF. Los PDF con texto seleccionable son más rápidos; los escaneos manuscritos o de baja calidad pueden requerir revisión manual. La extracción, identificación de datos, selección de temas y distribución local se realizan en el navegador y no requieren preparar Qwen3.5. Las bibliotecas de PDF/OCR pueden descargarse desde CDN. Qwen se mantiene para las funciones que sí dependen de inferencia con el modelo local, como la generación de exámenes.

## 8. Compatibilidad multiplataforma

La interfaz está diseñada para:
- Computadora y laptop: barra lateral vertical y panel de trabajo amplio.
- Tablet/iPad: navegación adaptable, formularios reorganizados y vistas de documentos ajustadas.
- Teléfono: menú desplegable, formularios de una columna en pantallas estrechas, controles táctiles y tablas desplazables.

Se incorporó configuración **PWA** para permitir añadir AULA a la pantalla de inicio y abrirla en modo independiente cuando el navegador lo soporte.

### Instalar en iPhone o iPad
1. Abrir el sitio en Safari.
2. Pulsar Compartir.
3. Elegir **Añadir a pantalla de inicio**.
4. Confirmar con **Añadir**.

### Instalar en Android
1. Abrir el sitio en Chrome.
2. Abrir el menú del navegador.
3. Elegir **Instalar aplicación** o **Añadir a pantalla de inicio**.

### Requisitos de la IA local
La evaluación con Qwen3.5 requiere un navegador con WebGPU, por ejemplo versiones compatibles de Safari, Chrome o Edge, además de memoria suficiente. Si el modelo 4B no puede cargarse, probar 2B. El rendimiento en móviles depende mucho del dispositivo.

## 9. Privacidad y almacenamiento

- La información académica de la sesión se mantiene en memoria temporal de la pestaña.
- No se usa una base de datos de alumnos ni almacenamiento permanente para los datos de la sesión.
- Recargar, cerrar la pestaña o pulsar **Finalizar sesión y borrar** elimina los datos temporales que no se hayan exportado.
- El service worker almacena recursos estáticos de la aplicación para facilitar la carga; no está diseñado para guardar listas, trabajos, asistencias ni calificaciones.
- Las bibliotecas, modelos de IA y datos de OCR pueden descargarse de proveedores externos/CDN. Esto no significa que los archivos de alumnos se envíen a esos proveedores.
- Las búsquedas externas solo se realizan cuando el docente abre el enlace de búsqueda generado. No incluir datos personales de estudiantes en esas búsquedas.
- No subir listas reales, trabajos, asistencias ni documentos con datos personales a los repositorios públicos.

**Importante:** exporta calificaciones, reportes y el banco de evidencias que necesites conservar antes de recargar o cerrar la aplicación.

## 10. Arquitectura y archivos principales

### Repositorio de desarrollo (fuente) `aula-inteligente`

| Archivo | Responsabilidad |
|---|---|
| `public/index.html` | Interfaz, navegación, lógica principal del navegador, lectura y evaluación. |
| `public/features.js` | Comparador, evidencias, tutor, generador, examen y banco de evidencias. |
| `public/syllabus.js` | Temario y dosificación. |
| `public/ai-worker.js` | Worker de WebLLM para el modelo local. |
| `public/manifest.webmanifest` | Nombre, icono y configuración instalable de la PWA. |
| `public/app-icon.svg` | Icono de la aplicación. |
| `public/sw.js` | Caché de recursos estáticos y soporte de carga de la aplicación. |
| `.github/workflows/deploy-pages.yml` | Publicación automática de la carpeta `public` en el repositorio web. |
| `server.js`, `package.json` | Entorno Node.js de referencia/desarrollo local; no es requisito del sitio público. |

### Este repositorio: publicación `aula-inteligente-web`

Contiene la copia estática que GitHub Pages sirve desde la raíz del repositorio: `index.html`, `features.js`, `syllabus.js`, `ai-worker.js`, `manifest.webmanifest`, `app-icon.svg` y `sw.js`.

## 11. Publicación y actualización

El repositorio de desarrollo publica los archivos estáticos mediante GitHub Actions:

1. Se modifica el código en `aula-inteligente`, rama `main`.
2. El workflow copia los archivos de `public/` al artefacto de GitHub Pages.
3. GitHub Pages publica la versión del repositorio `aula-inteligente-web`.
4. El sitio queda disponible en la URL pública.

Los cambios de interfaz, módulos, manifiesto, icono y service worker están incluidos en los disparadores del workflow. Si la publicación no aparece, revisar la pestaña **Actions** del repositorio de desarrollo y del repositorio público.

### Ejecutar la versión Node.js de referencia

En un entorno con Node.js 22:

```bash
npm install
npm start
```

Esto inicia el servidor definido en `server.js`. La ruta pública de GitHub Pages no necesita este servidor ni Render.

## 12. Historial de mejoras

### 5 de diciembre de 2026 — Corrección de lectura PDF y catálogo INSUNTE
- Se corrigió un fragmento duplicado al final de `readCourseSyllabusPdf()` que dejaba `features.js` con un error de sintaxis e impedía ejecutar correctamente las funciones de lectura del temario.
- El lector PDF ahora intenta cargar PDF.js desde cdnjs, jsDelivr y unpkg. Si el PDF tiene texto seleccionable, extrae el contenido página por página; si es un escaneo, intenta OCR en español e inglés.
- Se agregó progreso de lectura por etapas y mensajes diferenciados para: archivo inválido, CDN inaccesible, PDF protegido, falta de texto seleccionable, error de OCR y modelo IA sin preparar.
- Se admite la validación del archivo por extensión y MIME `application/pdf`; el lector también comprueba la firma interna `%PDF-`.
- El service worker pasa a `aula-shell-v3`, elimina cachés anteriores y usa red primero para HTML, JavaScript, CSS y manifiesto, evitando que una versión vieja del lector permanezca activa.
- El registro del service worker usa `updateViaCache: "none"` para solicitar una versión actualizada de sus recursos.
- En el Generador NEMAX y en Modo examen, Carrera y Cuatrimestre ahora son selectores. El cuatrimestre ofrece del 1.º al 9.º.
- El Turno se selecciona como Ejecutivo Sabatino o Ejecutivo Dominical. Ambos selectores comparten el catálogo institucional general de 11 programas universitarios: Administración de Empresas, Arquitectura, Ciencias de la Comunicación, Contaduría Pública, Criminología, Derecho, Ingeniería Industrial Administrador, Ingeniería Industrial en Manufactura, Ingeniería Industrial y de Sistemas, Negocios Internacionales y Psicología Humanista.
- La página oficial de inscripción enumera los 11 programas y ofrece los turnos Ejecutivo Dominical y Ejecutivo Sabatino. La página institucional de campus Torreón presenta una oferta más acotada; por eso la interfaz identifica el catálogo como institucional general y advierte que la apertura de cada programa por campus y modalidad debe confirmarse con Control Escolar. No se debe interpretar el selector como garantía de grupo abierto.
- El selector de cuatrimestre de asistencia manual y sus validaciones admiten del 1.º al 9.º cuatrimestre, igual que los selectores de generación de rúbricas y exámenes.
- Cuando el PDF contiene un cuatrimestre escrito como ordinal (por ejemplo, "OCTAVO CUATRIMESTRE"), AULA intenta convertirlo al número correspondiente. No inventa la carrera si el documento no la identifica; el docente debe seleccionarla.
- Se validó el PDF de ejemplo `METROLOGÍA Y NORMALIZACIÓN.pdf`: PDF 1.7, tres páginas, sin contraseña y con texto seleccionable. Su encabezado identifica el octavo cuatrimestre y la clave AI-0801.

**Fuentes institucionales del catálogo:** [Inscripción Universidad Presencial – catálogo de 11 carreras y turnos](https://insunte.edu.mx/es/producto/incorporacion-universidad/), [La Institución – oferta por campus](https://insunte.edu.mx/es/la-institucion/), [Ingeniería Industrial y de Sistemas – horarios](https://insunte.edu.mx/es/universidad/ingenieria-industrial-de-sistemas/), [Administración de Empresas – horarios](https://insunte.edu.mx/es/universidad/administracion-empresas/) y [Contaduría Pública – horarios](https://insunte.edu.mx/es/universidad/licenciatura-en-contaduria-publica/).

### 5 de diciembre de 2026 — Optimización de velocidad del lector de temarios
- El análisis usa un extracto distribuido por el documento, con un límite de contexto para evitar enviar texto excesivo al modelo.
- La respuesta de Qwen3.5 es más compacta: genera una propuesta por campo pedagógico y evita citas repetidas para cada subtema.
- El presupuesto máximo de salida se ajusta al tamaño del temario; documentos cortos solicitan menos tokens y documentos largos conservan un margen mayor.
- Se mantiene una sola pasada de análisis y se preservan los campos administrativos con evidencia textual, los temas y las actividades.
### 5 de diciembre de 2026 — Extracción automática de ficha y diseño de actividad desde el temario
- El lector identifica asignatura, clave, carrera, academia, docente, cuatrimestre/semestre, sección, turno, fecha, lugar, nivel y duración únicamente cuando existe evidencia textual verificable en el PDF. Si no encuentra el dato o no puede respaldarlo con una cita del documento, deja el campo vacío.
- Los fines de aprendizaje del programa se conservan como fuente. A partir de esos fines, las unidades, temas y actividades, el modelo propone por separado objetivo general, aprendizaje esperado, objetivo específico y habilidades a desarrollar.
- Las propuestas pedagógicas se adaptan al producto esperado que el docente selecciona (por ejemplo, investigación técnica, estudio de caso, presentación, mapa, proyecto o reporte). El lector no reemplaza el producto seleccionado.
- El docente puede revisar y escoger las propuestas desde listas, modificarlas y conservar cualquier dato que haya escrito manualmente.
- La duración no se rellena con un valor por defecto: solo se completa cuando el PDF contiene evidencia de ese dato.

### 5 de diciembre de 2026 — Carga directa del PDF del temario en Rúbrica y Examen
- Se confirmó el cargador independiente de PDF dentro del Generador de actividades/rúbricas NEMAX y del Modo examen.
- Se corrigió el manejador asíncrono de lectura del PDF para que la extracción y el análisis del temario puedan completarse sin error de sintaxis.
- Después de leer el PDF, el docente puede seleccionar unidades y temas, revisar fragmentos de origen y pasar los temas elegidos directamente a la rúbrica o al examen.
- La generación recibe el texto fuente y los temas seleccionados como contexto para evitar incorporar contenidos ajenos al programa.
- Los porcentajes que aparezcan en el temario se muestran como referencia y no sustituyen las ponderaciones institucionales 50/20/30.

### 30 de noviembre de 2026 — Adaptación multiplataforma y PWA
- Se reorganizó la navegación para que en teléfonos utilice un menú vertical desplegable.
- Se mejoraron los puntos de quiebre para computadora, tablet y teléfono.
- Se ajustaron formularios, controles táctiles, tablas, vistas previas NEMAX y documentos de examen para pantallas estrechas.
- Se añadieron metadatos de instalación, manifiesto PWA e icono.
- Se añadió service worker para recursos estáticos de la aplicación.
- Se selecciona Qwen3.5 2B inicialmente en dispositivos táctiles y se muestra un aviso de compatibilidad WebGPU.
- Se actualizó el workflow para publicar los nuevos archivos de instalación y caché.

### Mejoras funcionales ya integradas
- Evaluación con reglas institucionales 50/20/30 y parciales S1–S11.
- Extracción de rúbricas y penalizaciones.
- Lectura de archivos y OCR cuando los recursos lo permiten.
- Identificación de alumnos en entregas.
- Importación de asistencia y puntos extra.
- Modo Normal y modo Duro.
- Evidencia verificable, similitud, tutor IA, generador de actividades, modo examen y banco de evidencias.
- Lectura de temarios y propuesta de dosificación.

## 13. Criterios de uso responsable

AULA es una herramienta de apoyo, no sustituye la revisión del docente. El docente debe:
- Confirmar la identidad del alumno y la materia/grupo correctos.
- Revisar la extracción de rúbricas, instrucciones y penalizaciones.
- Validar evidencias, calificaciones y retroalimentación antes de publicarlas.
- Tratar las alertas de similitud como indicios que requieren investigación.
- No afirmar plagio solo por falta de bibliografía o por una coincidencia textual aislada.
- Revisar los exámenes y actividades generados antes de entregarlos a los estudiantes.

---

**Proyecto docente:** AULA INTELIGENTE  
**Publicación:** GitHub Pages  
**Motor de IA local:** Qwen3.5 / WebLLM / WebGPU  
**Datos académicos:** sesión temporal en el navegador

## Lectura local de temarios y generación automática de actividades

El botón **Leer PDF del temario** extrae y organiza texto, unidades, temas, clave de asignatura, cuatrimestre, fines de aprendizaje, objetivos y actividades mediante reglas ejecutadas dentro del navegador. Esta etapa no llama a Qwen3.5 ni requiere preparar el modelo. PDF.js conserva los saltos de línea del documento para mejorar la identificación de títulos, unidades y subtemas. Los datos administrativos o pedagógicos que no aparecen expresamente en el documento se mantienen vacíos; no se inventan ni se completan por inferencia.

El docente selecciona **Producto esperado** y **Complejidad** en el formulario. Al pulsar **Generar actividad automáticamente**, el generador toma los temas detectados o escritos y construye los cuatro campos: objetivo general, aprendizaje esperado, objetivo específico y habilidades a desarrollar. También prepara instrucciones, pasos, requisitos, materiales y una rúbrica de cinco criterios de 10 puntos cada uno. La redacción se adapta al producto: investigación técnica, estudio de caso, presentación y exposición, mapa conceptual o comparativo, proyecto aplicado o reporte escrito. La complejidad modifica el nivel de desempeño esperado. Todo se genera mediante reglas y plantillas locales; no se envían los contenidos a un modelo generativo.

La barra porcentual del lector muestra el avance de extracción por páginas, OCR cuando sea necesario y clasificación local; no representa una estimación de tiempo restante.


## Generador automático de actividades NEMAX sin IA

El módulo **Generador de rúbricas / actividades NEMAX** construye las actividades directamente en el navegador mediante plantillas instruccionales determinísticas. No necesita Qwen, WebGPU, créditos, conexión con un servidor de IA ni preparación del modelo local. Toma la asignatura, los temas escritos o seleccionados desde el PDF del temario, el producto esperado y la complejidad para redactar automáticamente objetivo general, aprendizaje esperado, objetivo específico, habilidades, instrucciones, pasos, requisitos, materiales y una rúbrica de cinco criterios que suma exactamente 50 puntos. Las plantillas se adaptan a investigación técnica, estudio de caso, presentación y exposición, mapa conceptual o comparativo, proyecto aplicado y reporte escrito. La lectura del PDF continúa siendo local y separada; los datos administrativos ausentes no se inventan. Los demás módulos que usan Qwen local conservan su funcionamiento.


### Optimización del contexto de examen local

El generador de exámenes envía a Qwen un contexto compacto: asignatura, clave, nivel, propósito formativo y temas seleccionados. No vuelve a mandar el texto íntegro del PDF ni duplica la lista de temas ya incluida en la consigna. Los temas escritos se limitan a una selección compacta para evitar superar la ventana de contexto de 4,096 tokens de Qwen3.5. El límite de salida se calcula de acuerdo con la cantidad de preguntas y el tamaño estimado de la solicitud. La primera y segunda oportunidad siguen generándose por separado y conservan sus versiones A/B.


El examen también realiza reintentos automáticos cuando el motor detecta que el prompt excede la ventana de contexto: reduce progresivamente la lista de temas y los datos secundarios del programa, conservando los temas prioritarios. La aplicación versiona explícitamente el script para evitar reutilizar una copia anterior en caché.


### Selección de temas por parcial, unidad y tema

La lectura del PDF organiza las unidades y sus temas en tres grupos: Primer parcial (S1–S3), Segundo parcial (S4–S7) y Tercer parcial (S8–S11). La distribución sugerida sigue la secuencia de unidades del temario. El docente puede seleccionar o desmarcar todo un parcial, una unidad completa o temas individuales dentro de cada unidad. Las selecciones se reflejan en los contadores y solo los temas seleccionados se incorporan al generador NEMAX o al examen.

### Generación ágil de exámenes ordinarios
- La primera oportunidad se genera por defecto para que el docente obtenga el primer examen sin esperar a que termine también la segunda versión.
- La segunda oportunidad puede generarse después. Si se conserva el mismo tema y asignatura en la sesión, el generador usa la primera como referencia para evitar reactivos repetidos.
- El modo **Ágil** reduce el texto de las preguntas, opciones y explicaciones, y ajusta el presupuesto de salida del modelo local. El modo **Detallado** conserva explicaciones más amplias.
- Las versiones A y B siguen creándose localmente mediante mezcla de reactivos y opciones, sin una segunda inferencia de IA.

### Generación de exámenes con respuesta progresiva
- El generador usa la API de chat de WebLLM en modo streaming y actualiza el estado conforme recibe texto.
- Para Qwen3.5 desactiva el razonamiento interno durante la generación de reactivos, ya que el examen requiere salida estructurada y directa.
- Mantiene el formato JSON restringido cuando está disponible y conserva una alternativa con validación JSON local si el motor no puede iniciar el grammar matcher.

### Recuperación de respuesta JSON del examen
- El lector de exámenes extrae objetos JSON completos aunque Qwen añada texto fuera del objeto o más de un bloque de respuesta.
- Corrige comas finales accidentales y solo acepta el objeto que contiene la lista de preguntas; la limpieza y validación de reactivos permanece activa.

### Reparación de JSON incompleto en exámenes
- Si Qwen termina un examen con llaves o corchetes de cierre faltantes, el parser intenta equilibrar la estructura JSON antes de procesarla.
- Si el objeto raíz no puede recuperarse, rescata los reactivos individuales completos que sí incluyan pregunta, opciones y respuesta correcta.
- Los reactivos rescatados pasan por la limpieza y el mínimo de preguntas válidas antes de mostrarse.

### Exportación editable a Word
- El generador NEMAX permite descargar la rúbrica de actividad como archivo DOCX editable, conservando su estructura de tablas.
- El generador de exámenes permite descargar la versión y oportunidad seleccionadas como DOCX editable, con el encabezado institucional y los logotipos originales.
- La exportación se realiza en el navegador; requiere conexión para cargar JSZip si todavía no está en caché.


## Actualización del módulo Temario y dosificación — diciembre de 2026

El módulo ahora organiza el contenido extraído localmente, sin esperar una inferencia de Qwen3.5. La propuesta cubre cuatro meses con una sesión semanal:
- Sin fecha de inicio: 16 sesiones estimadas, cuatro por mes.
- Con fecha de inicio: calcula las sesiones semanales reales dentro del periodo de cuatro meses.
- El día puede configurarse como sábado, domingo o una vez por semana con día flexible.
- El contenido extraído se distribuye en orden entre las sesiones. La aprobación se bloquea si se desmarca alguna sesión, para evitar aprobar una dosificación incompleta.
- Se puede mover una sesión entre los tres parciales y exportar la propuesta completa en CSV.

La extracción del archivo sigue dependiendo del lector de cada formato y de la disponibilidad de sus bibliotecas/OCR. El análisis y la distribución de los contenidos, una vez extraído el texto, son locales y no requieren preparar Qwen3.5.


## Sugerencias predeterminadas por producto esperado — diciembre de 2026

En el módulo Generador NEMAX, el selector distingue siete productos: investigación técnica, estudio de caso, presentación, exposición, mapa conceptual o comparativo, proyecto aplicado y reporte escrito.

Al seleccionar un producto, AULA precarga cuatro propuestas generales editables: objetivo general, aprendizaje esperado, objetivo específico y habilidades a desarrollar. El docente puede modificarlas, sustituirlas o borrar cualquiera de ellas antes de generar la actividad. Al cambiar de producto, las sugerencias se actualizan únicamente en los campos que sigan vacíos o con el texto predeterminado anterior; no se sobrescriben redacciones personalizadas. El botón «Restablecer propuestas predeterminadas del producto» permite recuperar las cuatro sugerencias del producto actual.

La generación conserva exactamente el contenido escrito por el docente en esos cuatro campos, incluso cuando alguno se deja vacío. Las instrucciones, pasos, requisitos y criterios de la rúbrica continúan adaptándose al producto esperado seleccionado.

## Corrección de propuestas predeterminadas NEMAX — 7 de diciembre de 2026

Se corrigió la separación entre el catálogo de propuestas pedagógicas y las plantillas de instrucciones/rúbricas de cada producto. Antes, las claves duplicadas de Presentación y Exposición reemplazaban sus objetos de cuatro campos y podían producir el texto literal `undefined`.

Ahora los siete productos disponibles incluyen textos válidos para objetivo general, aprendizaje esperado, objetivo específico y habilidades a desarrollar. **Presentación** y **Exposición** cuentan con reglas independientes para instrucciones, entregables y rúbricas. Al cambiar de producto, solo se actualizan los campos vacíos o que conservan la propuesta anterior; las redacciones personalizadas se mantienen. También se puede restablecer el conjunto de propuestas del producto actual.

Se validó programáticamente que los siete productos entregan los cuatro campos pedagógicos y que la generación construye una rúbrica de 50 puntos sin devolver los literales `undefined`, `null` o `indefinido`. La revisión programática no sustituye una prueba visual completa en todos los navegadores.