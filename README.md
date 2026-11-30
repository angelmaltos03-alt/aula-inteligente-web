# AULA INTELIGENTE — aplicación web pública

**Sitio:** https://angelmaltos03-alt.github.io/aula-inteligente-web/

La aplicación se publica como sitio estático en GitHub Pages. El motor de lectura, extracción de rúbricas, identificación del alumno, importación de asistencia y evaluación se ejecuta en el navegador del docente. **La versión web ya no depende de Render ni de una API propia.**

## Procesamiento local

- El texto pegado se analiza directamente en la pestaña, sin petición de red.
- El lector de documentos trabaja en el navegador con PDF, DOCX, PPTX, TXT, MD e imágenes compatibles.
- El archivo XLSX se abre localmente y se procesa leyendo su estructura XML.
- La identificación del alumno y la evaluación de evidencias usan el motor de reglas del proyecto.
- El modo Normal y el modo Duro conservan la lógica de puntuación existente.
- La búsqueda de coincidencias prepara frases de búsqueda. Solo se comparte una frase con Google o Bing cuando el docente abre el enlace.
- Los datos académicos viven en memoria temporal de la pestaña. No se escriben en localStorage, sessionStorage, una base de datos ni el servidor.

Las bibliotecas de lectura se descargan desde sus CDNs públicos cuando se necesitan. Esas descargas corresponden al código de las bibliotecas y sus modelos de idioma; los documentos y archivos de alumnos se procesan en el navegador y no se envían a una API de AULA INTELIGENTE.

## Reglas institucionales

- Ponderación fija: 50% rúbrica, 20% asistencia y 30% actividades.
- Parciales: P1 S1–S3; P2 S4–S7; P3 S8–S11.
- Cada tres retardos equivalen a una falta; los justificantes se excluyen del denominador.
- Los puntos extra se muestran por separado y el resultado final se limita a 10.
- La rúbrica conserva sus puntos originales y se normaliza internamente a 100 para calcular el componente.

## Sesión y privacidad

Cada carga nueva de la página inicia una sesión vacía. Al recargar, cerrar la pestaña o pulsar **Finalizar sesión y borrar**, se elimina la información temporal no exportada. Exporta tus reportes antes de finalizar.

El sitio es público y no tiene cuentas ni contraseña docente. Esto no implica que los documentos se publiquen: los archivos se procesan localmente en la pestaña. No abras búsquedas externas con frases que contengan datos personales.

## Publicación

El workflow `.github/workflows/deploy-pages.yml` publica `index.html` automáticamente al actualizar la rama `main`. La fuente de GitHub Pages debe estar configurada como **GitHub Actions**.

El repositorio contiene la interfaz pública. No subas listas reales de alumnos, trabajos, asistencias ni documentos con datos personales.


## Evaluación local con modelo abierto

AULA ofrece Qwen3.5 mediante WebLLM/WebGPU para evaluar criterios con evidencia textual verificada, sin API de pago. La primera descarga del modelo puede requerir varios GB y un navegador compatible. La falta de bibliografía no se etiqueta automáticamente como plagio; se muestra como incidencia de citación para revisión docente.


## Herramientas académicas añadidas

La versión incluye seis módulos complementarios, todos conectados con el modelo Qwen3.5 ejecutado en el navegador:

- **Comparador de similitud:** compara las entregas asignadas mediante secuencias de texto compartidas y muestra los fragmentos coincidentes. Una coincidencia es una alerta de revisión, no una declaración automática de plagio.
- **Evidencia verificable:** conserva la cita textual exacta y el bloque de origen utilizado para cada criterio de evaluación.
- **Tutor IA individual:** usa la actividad, la retroalimentación y el trabajo del alumno para explicar conceptos y proponer ejercicios.
- **Generador de actividades:** crea instrucciones, productos y una rúbrica de 4 a 6 criterios con 50 puntos originales.
- **Modo examen:** genera versiones A/B, mezcla reactivos y opciones y califica automáticamente preguntas objetivas.
- **Banco de evidencias:** permite guardar ejemplos etiquetados por el docente, exportarlos/importarlos en JSON y utilizarlos como referencias de calibración para criterios con el mismo nombre.

Los alumnos, documentos, intentos de examen y el banco importado permanecen en memoria durante la sesión. Exporta los resultados o el banco antes de cerrar o recargar la página. La anonimización del banco es básica y debe revisarse antes de compartir un respaldo.


## Interfaz y formato NEMAX

La navegación principal se presenta en una barra lateral vertical (menú compacto en pantallas estrechas). El generador de actividades crea una vista previa imprimible basada en el formato **Rúbrica específica de actividad NEMAX** recibido del Instituto Universitario del Norte: datos docentes/académicos, objetivos, habilidades, entrega, instrucciones, tabla No./Concepto/Criterios/Puntuación (Valor/Obtiene) con total de 50 puntos, observaciones y firma docente. También muestra el encuadre 50/20/30 indicado en la segunda página de la plantilla. La impresión permite guardar como PDF desde el navegador.

El diseño del modo examen queda pendiente de incorporar el formato institucional que proporcione el docente.
