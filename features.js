let evidenceBank = [];

function aulaGetCalibrationExamples(criterion){
  const target = norm(criterion?.name || "");
  if (!target) return [];
  return evidenceBank.flatMap(sample => (sample.criteria || [])
    .filter(item => norm(item.name || "") === target)
    .map(item => ({
      teacher_label: sample.level || "Referencia docente",
      teacher_note: sample.teacherNote || "",
      points: Number(item.points) || 0,
      maximum_points: Number(item.maxPoints) || 0,
      percentage: Number(item.maxPoints) > 0 ? Math.round(Number(item.points) / Number(item.maxPoints) * 100) : 0,
      evidence_excerpt: String(item.sourceExcerpt || item.evidence || "").slice(0, 420)
    })))
    .slice(0, 2);
}

(function(){
"use strict";
const featureState = { similarity:[], exam:null, examVariant:"A", attempts:[], generated:null, uploadedSyllabi:{activity:null,exam:null} };
const featureStop = new Set(("a al algo algunos ante antes como con contra cual cuando de del desde donde durante e el ella ellas ellos en entre era es esa esas ese eso esos esta estaba estaban estas este esto estos fue fueron ha hacia hasta hay la las le les lo los mas más me mi mis mucha muchas mucho muchos muy nada ni no nos o otra otras otro otros para pero poco por porque que quien se se sea segun sin sobre son su sus te tiene toda todas todo todos tras tu tus un una unas uno unos y ya actividad actividades alumno alumnos docente materia grupo entrega trabajo instituto universidad objetivo rubrica rúbrica evaluacion evaluación").split(/\s+/));
const $f = id => document.getElementById(id);
const escapeF = value => esc(value == null ? "" : String(value));
const asArray = value => Array.isArray(value) ? value : [];
const makeId = prefix => prefix + "-" + (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2));
const activeFeatureStudents = () => typeof activeStudents === "function" ? activeStudents() : [];
const resultForStudent = student => typeof getPartialResult === "function" ? getPartialResult(student.id, Number(db.activity.partial) || 3) : null;
const localModelReady = () => typeof localLLMEngine !== "undefined" && !!localLLMEngine;
const downloadText = (filename, content, type) => {
  const blob = new Blob([content], {type:type || "text/plain;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
};
const updateSelect = (id, html) => { const el=$f(id); if(el) el.innerHTML=html; };
const ensureModel = () => {
  if (!localModelReady()) throw new Error("Primero prepara Qwen3.5 en el Panel docente. Estas herramientas usan la misma IA local.");
};
const FEATURE_TUTOR_SYSTEM = "Eres un tutor académico universitario en español. Acompaña al estudiante con paciencia, claridad y exigencia. Usa la consigna, rúbrica, retroalimentación y fragmentos del trabajo proporcionados. No inventes contenido que no esté en el contexto. No redactes el trabajo completo para que lo entregue como propio; guía con explicaciones, pasos, preguntas y ejercicios. Distingue hechos de sugerencias. Devuelve únicamente JSON válido.";
const FEATURE_GENERATOR_SYSTEM = "Eres diseñador instruccional universitario del Instituto Universitario del Norte. Diseña una actividad NEMAX con el temario, los temas seleccionados y las decisiones del docente. OBLIGATORIO: redacta siempre desde cero los cuatro campos pedagógicos y devuelve los cuatro completos: objective (objetivo general de la actividad), learningOutcome (aprendizaje esperado), objectiveSpecific (objetivo específico con desempeño observable) y skills (habilidades concretas). Nunca los dejes vacíos, nunca respondas que ya vienen en el PDF y nunca te limites a copiarlos literalmente del documento. Usa los fines de aprendizaje, objetivos del curso, unidades y temas del PDF como fundamento; convierte el contenido del curso en resultados claros para la actividad. Los cuatro campos deben ser diferentes y complementarios, no repeticiones entre sí. Alinea cada uno con preferred_product y complexity. Básica: alcance introductorio y aplicación guiada. Intermedia: análisis y aplicación autónoma. Avanzada: integración, argumentación y resolución de problemas complejos. Respeta el producto esperado elegido (investigación técnica, estudio de caso, presentación, exposición, mapa conceptual o comparativo, proyecto aplicado o reporte escrito); no lo sustituyas. Genera instrucciones, pasos, entregables y una rúbrica coherente con esos cuatro campos. Si el docente proporcionó información adicional, úsala como contexto, pero formula una redacción pedagógica nueva y completa. No agregues datos administrativos ausentes. La rúbrica tendrá de 4 a 6 criterios observables y verificables cuyos puntos sumen exactamente 50. Devuelve únicamente JSON válido.";
const FEATURE_EXAM_SYSTEM = "Eres un especialista en evaluación universitaria. Genera preguntas claras en español, con una sola respuesta correcta y distractores plausibles. Evita ambigüedades, preguntas capciosas y respuestas que dependan de información no incluida en el temario. En opción múltiple entrega cuatro opciones distintas y correct_answer debe coincidir literalmente con una. En verdadero/falso usa Verdadero o Falso. Devuelve únicamente JSON válido.";
const nav = document.querySelector(".tabs");
nav.insertAdjacentHTML("beforeend",
  '<button class="tab" data-tab="similarity">5 · Similitud</button>'+
  '<button class="tab" data-tab="verifiedEvidence">6 · Evidencia</button>'+
  '<button class="tab" data-tab="tutor">7 · Tutor IA</button>'+
  '<button class="tab" data-tab="generator">8 · Generador</button>'+
  '<button class="tab" data-tab="exam">9 · Modo examen</button>'+
  '<button class="tab" data-tab="evidenceBank">10 · Banco</button>'
);
const featureMarkup = [
'<section id="similarity" class="panel"><div class="card">',
'<h1>Comparador de similitud entre trabajos</h1><p class="sub">Compara las entregas cargadas del grupo actual y localiza fragmentos compartidos. Los documentos se procesan en este navegador.</p>',
'<div class="row"><div class="grow"><span class="pill" id="similarityFileCount">0 trabajos listos</span><p class="muted">Se comparan archivos asignados a alumnos distintos. Los textos demasiado cortos se marcan como no concluyentes.</p></div><button class="primary" id="runSimilarity">Analizar similitud</button></div>',
'<div class="notice">Una coincidencia textual no demuestra plagio ni identifica quién copió a quién. Portadas, instrucciones comunes, bibliografía y plantillas pueden generar coincidencias. Revisa los fragmentos y escucha a los estudiantes antes de tomar una decisión.</div>',
'<div id="similaritySummary" class="muted">Carga al menos dos trabajos y ejecuta el análisis.</div><div id="similarityResults"></div>',
'</div></section>',
'<section id="verifiedEvidence" class="panel"><div class="card">',
'<h1>Evidencia verificable por criterio</h1><p class="sub">Consulta qué fragmento exacto utilizó la IA para justificar cada puntuación. Cada cita se contrasta con el bloque original que recibió el modelo.</p>',
'<div class="notice good">Un criterio sin cita textual verificada no debe considerarse demostrado automáticamente. La calificación sigue siendo una propuesta que debes revisar.</div>',
'<div class="row"><div class="grow"><span class="pill" id="verifiedEvidenceCount">0 fragmentos verificados</span></div><button class="secondary" id="refreshVerifiedEvidence">Actualizar evidencias</button></div>',
'<div id="verifiedEvidenceList"></div></div></section>',
'<section id="tutor" class="panel"><div class="card">',
'<h1>Tutor IA por alumno</h1><p class="sub">El tutor utiliza la actividad, la rúbrica, el resultado y el trabajo del alumno para explicar qué mejorar y proponer ejercicios personalizados.</p>',
'<div class="fields"><div class="field"><label for="tutorStudent">Alumno</label><select id="tutorStudent"><option value="">Selecciona un alumno</option></select></div><div class="field"><label for="tutorFocus">Criterio a reforzar (opcional)</label><select id="tutorFocus"><option value="">Diagnóstico general</option></select></div>',
'<div class="field wide"><label for="tutorQuestion">¿Qué quieres que explique o practiquen?</label><textarea id="tutorQuestion" rows="3" placeholder="Ej. No entiendo cómo aplicar el modelo de intervención en un caso real."></textarea></div></div>',
'<div class="actions"><button class="primary" id="runTutor">Iniciar tutoría personalizada</button><span class="muted" id="tutorStatus">Requiere el modelo local preparado y un alumno seleccionado.</span></div>',
'<div id="tutorResponse"></div></div></section>',
'<section id="generator" class="panel"><div class="card">',
'<h1>Generador de rúbricas / actividades NEMAX</h1><p class="sub">Genera el documento institucional completo que se entrega al alumno. En este formato, la rúbrica es la actividad: objetivo general y específico, habilidades, instrucciones, producto y criterios de evaluación sobre 50 puntos.</p>',
'<div class="fields"><div class="field"><label for="genSubject">Asignatura</label><input id="genSubject" placeholder="Ej. Desarrollo Organizacional"></div><div class="field"><label for="genTopic">Temas / unidades de la actividad</label><textarea id="genTopic" rows="2" placeholder="Carga los temas del parcial aprobado o escribe los temas."></textarea></div>',
'<div class="field"><label for="genPartial">Parcial de referencia</label><select id="genPartial"><option value="0">Temario completo</option><option value="1">Primer parcial · S1–S3</option><option value="2">Segundo parcial · S4–S7</option><option value="3">Tercer parcial · S8–S11</option></select></div><div class="field"><button type="button" class="secondary" id="loadGenSyllabus">Cargar temas aprobados del parcial</button><span class="muted" id="genSyllabusStatus"></span></div>',
'<div class="field wide"><label for="genCourseSyllabusPdf">PDF del temario de clase (para esta actividad/rúbrica)</label><input id="genCourseSyllabusPdf" type="file" accept=".pdf,application/pdf"><button type="button" class="secondary" id="readGenCourseSyllabus">Leer PDF del temario</button><span class="muted" id="genCourseSyllabusStatus">Sube el programa de la asignatura, antología o temario en PDF. Se extraerán unidades, objetivos y actividades.</span><div id="genCourseSyllabusProgress" hidden style="margin:10px 0 14px;padding:12px;border:1px solid var(--line,#d1d5db);border-radius:10px;background:var(--surface,#fff)"><div id="genCourseSyllabusProgressLabel" style="font-size:13px;font-weight:600">Preparando lectura local...</div><div role="progressbar" aria-label="Progreso de lectura del temario" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="genCourseSyllabusProgressTrack" style="height:10px;margin-top:8px;background:var(--soft,#e5e7eb);border-radius:999px;overflow:hidden"><div id="genCourseSyllabusProgressBar" style="height:100%;width:0%;border-radius:999px;background:var(--primary,#2563eb);transition:width .25s ease"></div></div><div style="display:flex;justify-content:space-between;gap:12px;margin-top:6px"><small id="genCourseSyllabusProgressDetail" class="muted">Procesamiento local en el navegador.</small><strong id="genCourseSyllabusProgressValue" style="font-size:13px">0%</strong></div></div><div id="genCourseSyllabusPreview"></div></div>',
'<div class="field"><label for="genTeacher">Docente</label><input id="genTeacher" placeholder="Nombre del docente"></div><div class="field"><label for="genAcademy">Academia</label><select id="genAcademy"><option value="">Selecciona academia</option><option value="Ciencias Económico-Administrativas">Ciencias Económico-Administrativas</option><option value="Ciencias Sociales y Humanidades">Ciencias Sociales y Humanidades</option><option value="Arquitectura y Diseño">Arquitectura y Diseño</option><option value="Ingenierías y Tecnología">Ingenierías y Tecnología</option></select></div>',
'<div class="field"><label for="genCareer">Carrera INSUNTE</label><select id="genCareer"><option value="">Selecciona carrera</option></select></div><div class="field"><label for="genTerm">Cuatrimestre</label><select id="genTerm"><option value="">Selecciona cuatrimestre</option><option value="1">1.º Cuatrimestre</option><option value="2">2.º Cuatrimestre</option><option value="3">3.º Cuatrimestre</option><option value="4">4.º Cuatrimestre</option><option value="5">5.º Cuatrimestre</option><option value="6">6.º Cuatrimestre</option><option value="7">7.º Cuatrimestre</option><option value="8">8.º Cuatrimestre</option><option value="9">9.º Cuatrimestre</option></select></div>',
'<div class="field"><label for="genSection">Sección</label><select id="genSection"><option value="">Selecciona sección</option><option value="A">A</option><option value="B">B</option><option value="C">C</option><option value="D">D</option><option value="E">E</option></select></div><div class="field"><label for="genShift">Turno</label><select id="genShift"><option value="">Selecciona modalidad</option><option value="sabatino">Ejecutivo Sabatino</option><option value="dominical">Ejecutivo Dominical</option></select><small class="muted">Catálogo institucional de 11 programas. La apertura por campus y modalidad debe confirmarse con Control Escolar.</small></div>',
'<div class="field"><label for="genDueDate">Fecha de entrega</label><input id="genDueDate" type="date"></div><div class="field"><label for="genDeliveryPlace">Lugar de entrega</label><input id="genDeliveryPlace" placeholder="Ej. Plataforma / aula"></div>',
'<div class="field"><label for="genLevel">Nivel / semestre</label><input id="genLevel" placeholder="Ej. Licenciatura, 4.º semestre"></div><div class="field"><label for="genDuration">Duración estimada</label><select id="genDuration"><option value="" selected>Sin especificar</option><option>60 minutos</option><option>90 minutos</option><option>2 horas</option><option>Una semana</option><option>Dos semanas</option></select></div>',
'<div class="field"><label for="genProduct">Producto esperado</label><select id="genProduct"><option>Investigación técnica</option><option>Estudio de caso</option><option>Presentación</option><option>Exposición</option><option>Mapa conceptual o comparativo</option><option>Proyecto aplicado</option><option>Reporte escrito</option></select><small class="muted">Al elegir el producto se cargarán propuestas generales para los cuatro campos pedagógicos. Puedes editarlas o borrarlas antes de generar. No requiere IA local.</small></div><div class="field"><label for="genDifficulty">Complejidad</label><select id="genDifficulty"><option>Básica</option><option selected>Intermedia</option><option>Avanzada</option></select></div>',
'<div class="field wide"><label for="genObjective">Objetivo general</label><textarea id="genObjective" rows="2" placeholder="Se formulará con base en el temario y el producto esperado."></textarea></div>',
'<div class="field wide"><label for="genLearning">Aprendizaje esperado</label><textarea id="genLearning" rows="2" placeholder="Qué demostrará o comprenderá el estudiante al finalizar."></textarea></div>',
'<div class="field wide"><label for="genSpecificObjective">Objetivo específico</label><textarea id="genSpecificObjective" rows="2" placeholder="Desempeño concreto que debe demostrar el alumno."></textarea></div>',
'<div class="field wide"><label for="genSkills">Habilidades a desarrollar</label><textarea id="genSkills" rows="2" placeholder="Ej. Análisis, investigación, resolución de problemas..."></textarea></div></div>',
'<div class="feature-button-row"><button type="button" class="secondary" id="resetGenDefaults">Restablecer propuestas predeterminadas del producto</button><span class="muted" id="genDefaultsStatus"></span></div><button class="primary" id="generateActivity">Generar actividad automáticamente</button><span class="muted" id="generatorStatus">No requiere IA local. Se construye con los temas del curso, producto y complejidad seleccionados.</span><div id="generatedActivityPreview"></div>',
'<div class="notice">La rúbrica generada suma 50 puntos originales y se normaliza internamente para la ponderación institucional. Revisa los criterios y ajusta la actividad antes de guardarla.</div>',
'</div></section>',
'<section id="exam" class="panel"><div class="card">',
'<h1>Modo examen</h1><p class="sub">Genera exámenes por tema, crea versiones A y B con orden y opciones mezcladas, permite responderlos y califica automáticamente las preguntas objetivas.</p>',
'<div class="fields"><div class="field"><label for="examCareer">Carrera INSUNTE</label><select id="examCareer"><option value="">Selecciona carrera</option></select></div><div class="field"><label for="examSubject">Asignatura</label><input id="examSubject" placeholder="Ej. Metrología y normalización"></div>',
'<div class="field"><label for="examTypeLabel">Examen tipo</label><input id="examTypeLabel" placeholder="Ej. Tercer parcial"></div><div class="field"><label for="examTeacher">Docente</label><input id="examTeacher" value="ING. JOSE ANGEL SIFUENTES MALTOS"></div>',
'<div class="field"><label for="examTerm">Cuatrimestre</label><select id="examTerm"><option value="">Selecciona cuatrimestre</option><option value="1">1.º Cuatrimestre</option><option value="2">2.º Cuatrimestre</option><option value="3">3.º Cuatrimestre</option><option value="4">4.º Cuatrimestre</option><option value="5">5.º Cuatrimestre</option><option value="6">6.º Cuatrimestre</option><option value="7">7.º Cuatrimestre</option><option value="8">8.º Cuatrimestre</option><option value="9">9.º Cuatrimestre</option></select></div><div class="field"><label for="examGroup">Grupo</label><input id="examGroup" placeholder="Ej. IIS 4.º"></div><div class="field"><label for="examShift">Turno</label><select id="examShift"><option value="">Selecciona modalidad</option><option value="sabatino">Ejecutivo Sabatino</option><option value="dominical">Ejecutivo Dominical</option></select></div>',
'<div class="field"><label for="examPeriod">Periodo</label><input id="examPeriod" placeholder="Ej. Septiembre - diciembre 2026"></div><div class="field"><label for="examDate">Fecha</label><input id="examDate" type="date"></div>',
'<div class="field wide"><label for="examTopic">Temas del examen</label><textarea id="examTopic" rows="3" placeholder="Carga desde la dosificación aprobada o pega los temas."></textarea></div>',
'<div class="field wide"><label for="examCourseSyllabusPdf">PDF del temario de clase (para este examen)</label><input id="examCourseSyllabusPdf" type="file" accept=".pdf,application/pdf"><button type="button" class="secondary" id="readExamCourseSyllabus">Leer PDF del temario</button><span class="muted" id="examCourseSyllabusStatus">Sube el programa de la asignatura para extraer temas, subtemas y objetivos del examen.</span><div id="examCourseSyllabusProgress" hidden style="margin:10px 0 14px;padding:12px;border:1px solid var(--line,#d1d5db);border-radius:10px;background:var(--surface,#fff)"><div id="examCourseSyllabusProgressLabel" style="font-size:13px;font-weight:600">Preparando lectura local...</div><div role="progressbar" aria-label="Progreso de lectura del temario" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="examCourseSyllabusProgressTrack" style="height:10px;margin-top:8px;background:var(--soft,#e5e7eb);border-radius:999px;overflow:hidden"><div id="examCourseSyllabusProgressBar" style="height:100%;width:0%;border-radius:999px;background:var(--primary,#2563eb);transition:width .25s ease"></div></div><div style="display:flex;justify-content:space-between;gap:12px;margin-top:6px"><small id="examCourseSyllabusProgressDetail" class="muted">Procesamiento local en el navegador.</small><strong id="examCourseSyllabusProgressValue" style="font-size:13px">0%</strong></div></div><div id="examCourseSyllabusPreview"></div></div>',
'<div class="field"><label for="examPartial">Parcial / unidad</label><select id="examPartial"><option value="0">Temario completo</option><option value="1">Primer parcial</option><option value="2">Segundo parcial</option><option value="3">Tercer parcial</option></select></div><div class="field"><label for="examOpportunityMode">Examen ordinario</label><select id="examOpportunityMode"><option value="first" selected>Solo primera oportunidad</option><option value="second">Solo segunda oportunidad</option><option value="both">Generar primera y segunda oportunidad</option></select></div><div class="field"><label for="examSpeed">Velocidad de generación</label><select id="examSpeed"><option value="fast" selected>Ágil · reactivos concisos</option><option value="detailed">Detallado · explicaciones ampliadas</option></select></div>',
'<div class="field wide"><button type="button" class="secondary" id="loadExamSyllabus">Cargar temas aprobados desde dosificación</button><span id="examSyllabusStatus" class="muted">También puedes escribir o pegar los temas.</span></div>',
'<div class="field"><label for="examCount">Número de preguntas</label><select id="examCount"><option value="5">5</option><option value="8" selected>8</option><option value="10">10</option><option value="15">15</option><option value="20">20</option></select></div><div class="field"><label for="examType">Tipo de reactivos</label><select id="examType"><option value="multiple">Opción múltiple</option><option value="truefalse">Verdadero / falso</option><option value="mixed" selected>Mixto</option></select></div>',
'<div class="field"><label for="examDuration">Duración</label><select id="examDuration"><option>20 minutos</option><option selected>40 minutos</option><option>60 minutos</option><option>90 minutos</option></select></div><div class="field"><label for="examDifficulty">Dificultad</label><select id="examDifficulty"><option>Básica</option><option selected>Intermedia</option><option>Avanzada</option></select></div></div>',
'<button class="primary" id="generateExam">Crear examen A/B con IA local</button> <span class="muted" id="examStatus"></span><div id="examWorkArea" hidden>',
'<div class="row" style="margin:16px 0"><div class="grow"><b id="examTitle"></b><div class="muted" id="examMeta"></div></div><label>Oportunidad <select id="examOpportunitySelect" style="width:auto"><option value="first">Primera</option><option value="second">Segunda</option></select></label><label>Versión <select id="examVariantSelect" style="width:auto"><option value="A">A</option><option value="B">B</option></select></label><button class="secondary" id="printExam">Imprimir versión</button><button class="secondary" id="exportExamWord">Descargar examen Word (.docx)</button><button class="secondary" id="exportExamKeyWord">Descargar clave docente Word (.docx)</button></div>',
'<div id="examPrintArea" class="exam-paper"></div><div id="examKeyWordArea" hidden></div><details><summary>Clave de respuestas para el docente</summary><div id="examAnswerKey"></div></details>',
'<div class="card"><h2>Aplicar examen / simulador</h2><div class="field"><label for="examStudentName">Nombre del estudiante</label><input id="examStudentName" placeholder="Nombre completo"></div><div id="examAttemptQuestions"></div><button class="primary" id="gradeExamAttempt">Calificar respuestas objetivas</button><div id="examAttemptResult"></div></div>',
'<div class="actions"><button class="secondary" id="exportExamAttempts">Exportar resultados CSV</button><button class="secondary" id="exportExamKey">Exportar clave CSV</button></div>',
'</div><div class="notice">El modo examen califica automáticamente opción múltiple y verdadero/falso. Es un simulador supervisado, no un sistema de examen remoto seguro ni de vigilancia; las respuestas y resultados viven únicamente en esta sesión.</div>',
'</div></section>',
'<section id="evidenceBank" class="panel"><div class="card">',
'<h1>Banco de evidencias académicas</h1><p class="sub">Conserva ejemplos de trabajos que tú hayas validado como excelentes, satisfactorios o en desarrollo. En futuras evaluaciones, los ejemplos del mismo criterio podrán usarse como referencias de calibración.</p>',
'<div class="fields"><div class="field"><label for="bankSourceFile">Trabajo evaluado para guardar</label><select id="bankSourceFile"><option value="">Selecciona una entrega revisada</option></select></div><div class="field"><label for="bankLevel">Valoración docente del ejemplo</label><select id="bankLevel"><option value="Excelente">Excelente</option><option value="Satisfactorio" selected>Satisfactorio</option><option value="En desarrollo">En desarrollo</option></select></div>',
'<div class="field wide"><label for="bankTeacherNote">Nota para recordar por qué es un buen ejemplo (opcional)</label><textarea id="bankTeacherNote" rows="2" placeholder="Ej. Explica el concepto, lo aplica al caso y fundamenta la decisión."></textarea></div></div>',
'<div class="row"><label style="display:flex;align-items:center;gap:8px"><input type="checkbox" id="bankAnonymize" checked> Sustituir el nombre completo detectado del alumno antes de guardar</label></div>',
'<button class="primary" id="saveEvidenceSample">Guardar ejemplo validado</button><span class="muted" id="bankSaveStatus"></span>',
'<div class="notice">Este banco permanece en memoria durante la sesión. Exporta un respaldo JSON para conservarlo y vuelve a importarlo cuando lo necesites. La anonimización básica sustituye el nombre leído, pero debes revisar el contenido antes de compartirlo.</div>',
'<div class="row"><div class="grow"><h2>Ejemplos disponibles · <span id="bankCount">0</span></h2></div><button class="secondary" id="exportEvidenceBank">Exportar banco JSON</button><label class="secondary" style="display:inline-block">Importar JSON <input type="file" id="importEvidenceBank" accept=".json,application/json" style="display:none"></label></div>',
'<div id="evidenceBankList"></div></div></section>'
].join("");
document.querySelector("main").insertAdjacentHTML("beforeend", featureMarkup);

const GENERATOR_PEDAGOGICAL_DEFAULTS={
 "Investigación técnica":{
  objective:"Desarrollar una investigación técnica sobre un tema de la asignatura mediante la búsqueda, selección y análisis de información confiable, para comprender sus fundamentos y reconocer sus aplicaciones.",
  learningOutcome:"Al finalizar la actividad, el estudiante identificará información técnica pertinente, distinguirá fuentes confiables, organizará los hallazgos y explicará los conceptos principales del tema investigado.",
  objectiveSpecific:"Delimitar el tema de investigación, consultar fuentes técnicas o académicas pertinentes, analizar la información obtenida y presentar conclusiones sustentadas.",
  skills:"Búsqueda y selección de información, lectura crítica, análisis, síntesis, argumentación, redacción técnica y citación de fuentes."
 },
 "Estudio de caso":{
  objective:"Analizar una situación o problemática relacionada con los contenidos de la asignatura mediante la identificación de hechos, causas y consecuencias, para fundamentar alternativas de solución.",
  learningOutcome:"Al finalizar la actividad, el estudiante interpretará la información de un caso, relacionará los hechos con los conceptos de la asignatura y justificará una conclusión o alternativa de solución.",
  objectiveSpecific:"Identificar el problema central del caso, distinguir hechos de supuestos, aplicar conceptos del curso, comparar posibles alternativas y justificar la solución propuesta.",
  skills:"Observación, análisis crítico, identificación de problemas, razonamiento, toma de decisiones, argumentación y resolución de problemas."
 },
 "Presentación":{
  objective:"Organizar y comunicar información relevante de la asignatura mediante una presentación visual clara y estructurada que facilite la comprensión de los contenidos.",
  learningOutcome:"Al finalizar la actividad, el estudiante sintetizará los contenidos principales, establecerá una secuencia lógica de ideas y elaborará apoyos visuales que comuniquen la información con claridad.",
  objectiveSpecific:"Seleccionar y jerarquizar la información, estructurar las diapositivas por apartados, incorporar recursos gráficos pertinentes y señalar las fuentes consultadas.",
  skills:"Síntesis de información, organización de ideas, comunicación visual, diseño de recursos digitales, creatividad, pensamiento crítico y selección de fuentes."
 },
 "Exposición":{
  objective:"Fortalecer la comprensión y comunicación de los contenidos de la asignatura mediante la explicación oral organizada de conceptos, procedimientos y aplicaciones.",
  learningOutcome:"Al finalizar la actividad, el estudiante explicará los contenidos con sus propias palabras, relacionará conceptos relevantes y responderá preguntas utilizando argumentos claros y pertinentes.",
  objectiveSpecific:"Preparar y desarrollar una exposición con introducción, desarrollo y conclusión, explicar los conceptos principales, utilizar apoyos pertinentes y responder preguntas sobre el tema.",
  skills:"Comunicación oral, dominio conceptual, expresión verbal, argumentación, escucha activa, manejo del tiempo, seguridad al presentar y respuesta a preguntas."
 },
 "Mapa conceptual o comparativo":{
  objective:"Representar y relacionar los conceptos fundamentales de la asignatura mediante una organización visual que permita reconocer jerarquías, características, semejanzas y diferencias.",
  learningOutcome:"Al finalizar la actividad, el estudiante clasificará conceptos, establecerá relaciones entre ellos y distinguirá semejanzas y diferencias mediante conectores, categorías o criterios pertinentes.",
  objectiveSpecific:"Seleccionar los conceptos esenciales, organizarlos jerárquicamente o por criterios de comparación y elaborar un mapa o cuadro que muestre relaciones correctas y comprensibles.",
  skills:"Identificación de conceptos, clasificación, jerarquización, comparación, síntesis, pensamiento lógico y comunicación visual."
 },
 "Proyecto aplicado":{
  objective:"Integrar los conocimientos de la asignatura en el diseño de una propuesta o solución aplicable a una necesidad, situación o problema del contexto académico, técnico o profesional.",
  learningOutcome:"Al finalizar la actividad, el estudiante analizará una necesidad, formulará una propuesta fundamentada y establecerá acciones, recursos y evidencias para valorar su aplicación.",
  objectiveSpecific:"Definir el problema y el alcance del proyecto, establecer un objetivo, diseñar una propuesta basada en los contenidos del curso y describir cómo se evaluarán sus resultados.",
  skills:"Diagnóstico, planeación, aplicación de conocimientos, diseño de propuestas, creatividad, gestión de recursos, solución de problemas y evaluación de resultados."
 },
 "Reporte escrito":{
  objective:"Comunicar de manera ordenada y fundamentada la comprensión y el análisis de los contenidos de la asignatura mediante la elaboración de un documento académico.",
  learningOutcome:"Al finalizar la actividad, el estudiante organizará información relevante, explicará los conceptos principales y desarrollará conclusiones coherentes con el propósito del reporte.",
  objectiveSpecific:"Estructurar un documento con introducción, desarrollo y conclusiones, explicar los temas solicitados con precisión e identificar las fuentes de información utilizadas.",
  skills:"Redacción académica, comprensión lectora, organización de información, análisis, síntesis, argumentación, pensamiento crítico y uso de referencias."
 }
};
let previousGeneratorDefaults=null;
function loadGeneratorProductDefaults(force=false){
 const product=$f("genProduct")?.value||"Investigación técnica";
 const next=GENERATOR_PEDAGOGICAL_DEFAULTS[product]||GENERATOR_PEDAGOGICAL_DEFAULTS["Reporte escrito"];
 const fields={objective:"genObjective",learningOutcome:"genLearning",objectiveSpecific:"genSpecificObjective",skills:"genSkills"};
 Object.entries(fields).forEach(([key,id])=>{
  const input=$f(id);
  if(!input)return;
  const current=input.value.trim();
  const previous=previousGeneratorDefaults?.[key];
  const invalidLiteral=/^(?:undefined|null|indefinido)$/i.test(current);
  const suggested=String(next?.[key]??"");
  if(force||!current||invalidLiteral||(previous!==undefined&&current===previous))input.value=suggested;
 });
 previousGeneratorDefaults={...next};
 const status=$f("genDefaultsStatus");
 if(status)status.textContent="Propuestas generales cargadas para «"+product+"». Puedes editarlas, reemplazarlas o borrar cualquier campo.";
}
$f("genProduct")?.addEventListener("change",()=>loadGeneratorProductDefaults(false));
$f("resetGenDefaults")?.addEventListener("click",()=>loadGeneratorProductDefaults(true));
loadGeneratorProductDefaults(true);

const style = document.createElement("style");
style.textContent = "\n.nemax-document{background:#fff;color:#171717;border:1px solid #cbd2dc;border-radius:10px;margin:16px 0;padding:18px;font-family:Arial,sans-serif}\n.nemax-official-logo{display:block;width:285px;height:auto;max-height:76px;object-fit:contain;margin:0 auto 10px}\n.nemax-page{max-width:920px;margin:0 auto 20px;padding:8px}\n.nemax-page-two{border-top:1px dashed #aab2c0;padding-top:24px}\n.nemax-document table{width:100%;border-collapse:collapse;min-width:0;margin:0 0 14px;table-layout:fixed}\n.nemax-document th,.nemax-document td{border:1px solid #515151;padding:8px 7px;text-align:left;vertical-align:middle;font-size:12px;color:#111;text-transform:none}\n.nemax-document th{background:#e2e2e2;font-weight:800;text-align:center}\n.nemax-document .nemax-title{background:#d5d5d5;font-size:16px;text-align:center;letter-spacing:.03em}\n.nemax-document .nemax-subtitle{font-size:13px;text-align:center;background:#ededed}\n.nemax-header th:nth-child(1){width:22%}.nemax-header td:nth-child(2){width:43%}.nemax-header th:nth-child(3){width:17%}.nemax-header td:nth-child(4){width:18%}\n.nemax-header tr:nth-child(n+3) td{min-height:32px}\n.nemax-instructions th{width:26%;height:68px}.nemax-instructions td{height:68px;white-space:pre-wrap}\n.nemax-rubric th{text-align:center}\n.nemax-rubric th:nth-child(1){width:7%}.nemax-rubric th:nth-child(2){width:22%}.nemax-rubric th:nth-child(3){width:47%}.nemax-rubric th:nth-child(4),.nemax-rubric th:nth-child(5){width:12%}\n.nemax-rubric tbody td{height:74px;vertical-align:top}\n.nemax-rubric .nemax-no,.nemax-rubric .nemax-points,.nemax-rubric .nemax-obtained{text-align:center;vertical-align:middle}\n.nemax-observations th{text-align:left}.nemax-signature{text-align:center;margin:30px 0 10px;font-size:12px;font-weight:700}\n.nemax-weight{max-width:620px;margin:14px 0 28px!important}.nemax-weight th{width:70%;text-align:left}.nemax-weight td{text-align:center;font-weight:800}\n.nemax-note{margin:24px 0;padding:14px;border:1px solid #555;font-size:13px}\n@media print{\n @page{size:letter;margin:12mm}\n body *{visibility:hidden!important}\n #generatedNEMAX,#generatedNEMAX *{visibility:visible!important}\n #generatedNEMAX{position:absolute!important;left:0!important;top:0!important;width:100%!important;border:0!important;margin:0!important;padding:0!important}\n #generatedNEMAX .nemax-page{break-after:page;page-break-after:always;margin:0!important;padding:0!important;max-width:none!important}\n #generatedNEMAX .nemax-page:last-child{break-after:auto;page-break-after:auto}\n #generatedNEMAX table{break-inside:auto}\n #generatedNEMAX tr{break-inside:avoid;page-break-inside:avoid}\n}\n" + ".feature-output{margin-top:14px}.feature-card{background:#f8faff;border:1px solid #e1e8f5;border-radius:12px;padding:14px;margin:12px 0}.feature-good{border-left:4px solid #16865c}.feature-warn{border-left:4px solid #c08a25}.feature-bad{border-left:4px solid #c43d50}.feature-quote{white-space:pre-wrap;overflow-wrap:anywhere;background:#fff;border:1px solid #e4e9f2;border-radius:8px;padding:10px;margin:8px 0;font-size:13px}.feature-tags{display:flex;gap:7px;flex-wrap:wrap;margin:8px 0}.feature-stat{font-size:20px;font-weight:800}.feature-question{border:1px solid #e4e9f2;border-radius:11px;padding:12px;margin:10px 0}.exam-paper{background:#fff;color:#111;border:1px solid #e4e9f2;border-radius:10px;padding:30px 34px;font-family:Arial,sans-serif;max-width:900px;margin:0 auto}.exam-official-head{position:relative;min-height:112px;padding:4px 0 14px 0;text-align:center;border-bottom:0}.exam-official-logo{position:absolute;left:0;top:4px;width:285px;height:auto;max-height:76px;object-fit:contain;object-position:left center}.exam-institution{font-size:23px;font-weight:900;margin-top:42px;letter-spacing:.01em}.exam-division{font-size:15px;font-weight:800;margin-top:4px}.exam-identification{margin:12px 0 24px 8%;line-height:1.85;font-size:15px;font-weight:700}.exam-identification>div{min-height:25px}.exam-version{float:right;font-weight:800;border:1px solid #333;padding:1px 7px}.exam-student-line,.exam-data-line{font-size:14px;font-weight:500;margin:17px 0}.exam-student-line{display:flex;align-items:flex-end;gap:8px}.exam-student-line .exam-fill{flex:1;border-bottom:1px solid #111;min-width:120px;height:20px}.exam-data-line{display:flex;align-items:flex-end;gap:7px;flex-wrap:wrap}.exam-fill{display:inline-block;border-bottom:1px solid #111;min-width:110px;height:18px;vertical-align:bottom}.exam-fill-wide{flex:1;min-width:150px}.exam-fill-short{min-width:95px}.exam-rules{border:1px solid #aaa;padding:10px;margin:22px 0;font-size:12px}.exam-question-list{margin-top:16px}.exam-key-item{border:1px solid #d5dbe5;border-radius:8px;padding:10px;margin:8px 0;background:#fff}.exam-key-item>div{margin-top:5px}.exam-key-paper{font-family:Arial,sans-serif;color:#111;background:#fff;padding:24px;max-width:900px;margin:0 auto}.exam-key-paper .exam-key-heading{text-align:center;border-bottom:2px solid #222;padding:12px 0;margin-bottom:18px;font-size:15px}.exam-question{margin:0 0 20px;break-inside:avoid;page-break-inside:avoid}.exam-question-title{font-size:14px;font-weight:700;margin-bottom:8px}.exam-options{padding-left:20px}.exam-option{font-size:13px;margin:5px 0}.exam-answer{font-size:13px;color:#526078}.feature-button-row{display:flex;gap:8px;flex-wrap:wrap}.feature-empty{padding:20px;text-align:center;color:#63708a;background:#f8faff;border-radius:10px}@media(max-width:700px){.feature-fields{grid-template-columns:1fr}}@media print{body *{visibility:hidden!important}#examPrintArea,#examPrintArea *{visibility:visible!important}#examPrintArea{position:absolute!important;left:0!important;top:0!important;width:100%!important;border:0!important;box-shadow:none!important}.exam-paper{padding:0!important}.exam-paper .exam-instructions{margin-bottom:20px}}";
document.head.appendChild(style);
nav.querySelectorAll('.tab[data-tab]').forEach(button => {
  if (["similarity","verifiedEvidence","tutor","generator","exam","evidenceBank"].includes(button.dataset.tab)) {
    button.addEventListener("click", () => {
      tab(button.dataset.tab);
      if (button.dataset.tab === "similarity") renderSimilarityAvailability();
      if (button.dataset.tab === "verifiedEvidence") renderVerifiedEvidence();
      if (button.dataset.tab === "tutor") renderTutorSelectors();
      if (button.dataset.tab === "evidenceBank") renderEvidenceBank();
    });
  }
});
function bind(id,event,handler){const el=$f(id);if(el)el.addEventListener(event,handler);}

const INSUNTE_CAREERS_BY_SHIFT={
 sabatino:["Administración de Empresas","Arquitectura","Ciencias de la Comunicación","Contaduría Pública","Criminología","Derecho","Ingeniería Industrial Administrador","Ingeniería Industrial en Manufactura","Ingeniería Industrial y de Sistemas","Negocios Internacionales","Psicología Humanista"],
 dominical:["Administración de Empresas","Arquitectura","Ciencias de la Comunicación","Contaduría Pública","Criminología","Derecho","Ingeniería Industrial Administrador","Ingeniería Industrial en Manufactura","Ingeniería Industrial y de Sistemas","Negocios Internacionales","Psicología Humanista"]
};
const ACADEMIC_TERM_LABELS={"1":"1.º Cuatrimestre","2":"2.º Cuatrimestre","3":"3.º Cuatrimestre","4":"4.º Cuatrimestre","5":"5.º Cuatrimestre","6":"6.º Cuatrimestre","7":"7.º Cuatrimestre","8":"8.º Cuatrimestre","9":"9.º Cuatrimestre"};
function normalizeAcademicText(value){
 return String(value||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
}
function academicTermNumber(value){
 const text=normalizeAcademicText(value);
 const digit=text.match(/\b([1-9])\b/);
 if(digit)return Number(digit[1]);
 const words=[["primero",1],["primer",1],["primera",1],["segundo",2],["segunda",2],["tercero",3],["tercer",3],["tercera",3],["cuarto",4],["cuarta",4],["quinto",5],["quinta",5],["sexto",6],["sexta",6],["septimo",7],["septima",7],["octavo",8],["octava",8],["noveno",9],["novena",9],["uno",1],["dos",2],["tres",3],["cuatro",4],["cinco",5],["seis",6],["siete",7],["ocho",8],["nueve",9]];
 for(const [word,number] of words)if(new RegExp("\\b"+word+"\\b").test(text))return number;
 return 0;
}
function setAcademicTermFromText(id,value){
 const element=$f(id);if(!element||element.tagName!=="SELECT"||element.value)return;
 const number=academicTermNumber(value);
 if(number)element.value=String(number);
}
function selectedOptionText(id){
 const element=$f(id);
 return element?.selectedOptions?.[0]?.textContent?.trim()||"";
}
function setShiftFromText(id,value){
 const element=$f(id);if(!element||element.value||!value)return;
 const text=normalizeAcademicText(value);
 if(/\b(sabatino|sabado|sabatina)\b/.test(text))element.value="sabatino";
 else if(/\b(dominical|domingo)\b/.test(text))element.value="dominical";
}
const INSUNTE_ACADEMY_CAREERS={
 "Ciencias Económico-Administrativas":["Administración de Empresas","Contaduría Pública","Negocios Internacionales"],
 "Ciencias Sociales y Humanidades":["Ciencias de la Comunicación","Criminología","Derecho","Psicología Humanista"],
 "Arquitectura y Diseño":["Arquitectura"],
 "Ingenierías y Tecnología":["Ingeniería Industrial Administrador","Ingeniería Industrial en Manufactura","Ingeniería Industrial y de Sistemas"]
};
function academyForCareer(career){
 return Object.keys(INSUNTE_ACADEMY_CAREERS).find(academy=>INSUNTE_ACADEMY_CAREERS[academy].includes(career))||"";
}
function populateInsunteCareerSelect(careerId,shiftId,academyId){
 const select=$f(careerId);if(!select)return;
 const current=select.value,shift=$f(shiftId)?.value||"";
 const academy=$f(academyId)?.value||"";
 const shiftCareers=INSUNTE_CAREERS_BY_SHIFT[shift]||INSUNTE_CAREERS_BY_SHIFT.sabatino;
 const careers=shiftCareers.filter(name=>!academy||INSUNTE_ACADEMY_CAREERS[academy]?.includes(name));
 select.innerHTML='<option value="">Selecciona carrera</option>'+careers.map(name=>'<option value="'+escapeF(name)+'">'+escapeF(name)+'</option>').join("");
 if(careers.includes(current))select.value=current;
 else select.value="";
}
function setInsunteCareerFromText(id,value){
 const select=$f(id);if(!select||select.value||!value)return;
 const text=normalizeAcademicText(value),careers=INSUNTE_CAREERS_BY_SHIFT.sabatino;
 let match=careers.find(name=>{const normalized=normalizeAcademicText(name);return normalized===text||(normalized.length>5&&text.includes(normalized));});
 if(!match){
  if(text.includes("manufactura"))match="Ingeniería Industrial en Manufactura";
  else if(text.includes("sistema"))match="Ingeniería Industrial y de Sistemas";
  else if(text.includes("contad"))match="Contaduría Pública";
  else if(text.includes("administracion"))match="Administración de Empresas";
  else if(text.includes("negocio"))match="Negocios Internacionales";
  else if(text.includes("psicologia"))match="Psicología Humanista";
  else if(text.includes("derecho"))match="Derecho";
  else if(text.includes("arquitectura"))match="Arquitectura";
  else if(text.includes("comunicacion"))match="Ciencias de la Comunicación";
  else if(text.includes("criminologia"))match="Criminología";
  else if(text.includes("administrador"))match="Ingeniería Industrial Administrador";
 }
 if(match&&careers.includes(match))select.value=match;
 else if(String(value).trim()&&!["ingenieria","licenciatura","universidad","insunte"].includes(text)){select.add(new Option(String(value),String(value)));select.value=String(value);}
}
function initializeInsunteAcademicSelectors(){
 populateInsunteCareerSelect("genCareer","genShift","genAcademy");
 populateInsunteCareerSelect("examCareer","examShift");
 bind("genAcademy","change",()=>populateInsunteCareerSelect("genCareer","genShift","genAcademy"));
 bind("genShift","change",()=>populateInsunteCareerSelect("genCareer","genShift","genAcademy"));
 bind("genCareer","change",()=>{
  const academy=academyForCareer($f("genCareer").value);
  if(academy)$f("genAcademy").value=academy;
 });
 bind("examShift","change",()=>populateInsunteCareerSelect("examCareer","examShift"));
}
initializeInsunteAcademicSelectors();


function syllabusTopicsFor(partial){
 return window.AULA_SYLLABUS?.getTopics(Number(partial)||0)||[];
}
function loadSyllabusIntoField(fieldId,partialId,statusId){
 const topics=syllabusTopicsFor($f(partialId)?.value||0);
 if(!topics.length){if($f(statusId))$f(statusId).textContent="Aprueba primero una dosificación y selecciona temas.";return false;}
 $f(fieldId).value=topics.map(topic=>topic.title+(topic.subtopics?.length?": "+topic.subtopics.join(", "):"")).join("\n");
 if($f(statusId))$f(statusId).textContent=topics.length+" temas cargados desde el temario aprobado.";
 return true;
}

bind("loadGenSyllabus","click",()=>loadSyllabusIntoField("genTopic","genPartial","genSyllabusStatus"));
bind("loadExamSyllabus","click",()=>loadSyllabusIntoField("examTopic","examPartial","examSyllabusStatus"));

const COURSE_SYLLABUS_SYSTEM="Eres lector académico de temarios universitarios. Responde en JSON breve. Extrae asignatura, clave, carrera, academia, docente, nivel, cuatrimestre, sección, turno, fecha, lugar y duración solo si aparecen literalmente en el texto. Para cada dato extraído incluye una cita exacta *_source_evidence; si no existe evidencia, devuelve ambos campos vacíos. No infieras datos administrativos. Conserva todos los títulos, numeración, unidades, temas y subtemas. Recupera de forma concisa fines de aprendizaje, actividades guiadas e independientes y criterios de evaluación con porcentajes. A partir del temario y del producto elegido por el docente, formula una propuesta breve y distinta para objetivo general, aprendizaje esperado, objetivo específico y habilidades. No cambies el producto ni inventes información ausente. Sugiere el parcial de cada tema solo como recomendación. Devuelve una sola propuesta por campo educativo y JSON válido.";
function syllabusReadError(error){
 if(error instanceof Error&&error.message)return error.message;
 if(typeof error==="string"&&error.trim())return error;
 if(error&&typeof error==="object"){
  const fields=["name","message","reason","details","status","statusText"];
  const details=fields.filter(key=>error[key]!==undefined&&error[key]!==null).map(key=>key+": "+String(error[key]));
  if(details.length)return details.join(" · ");
  try{return JSON.stringify(error);}catch(_){}
 }
 return "Error interno sin mensaje. Comprueba si el PDF está protegido, dañado o vacío; intenta volver a exportarlo como PDF.";
}
function sampleCourseSyllabusSource(text,maxChars=10500){
 const source=String(text||"").trim();if(source.length<=maxChars)return source;
 const lines=source.split(/\r?\n/);const blocks=[];let block="";
 for(const line of lines){
  const parts=line.length>700?line.match(/.{1,700}/g)||[line]:[line];
  for(const part of parts){
   if(block.length+part.length+1>700){if(block)blocks.push(block);block=part;}
   else block+=(block?"\n":"")+part;
  }
 }
 if(block)blocks.push(block);
 const chosen=new Set([0,1,blocks.length-2,blocks.length-1]);
 for(let i=1;i<=10;i++)chosen.add(Math.round((blocks.length-1)*i/11));
 let result=[...chosen].filter(i=>i>=0&&i<blocks.length).sort((a,b)=>a-b).map(i=>blocks[i]).join("\n\n");
 if(result.length>maxChars)result=result.slice(0,maxChars);
 return result+"\n\n[Extracto distribuido a lo largo del documento para conservar unidades y secciones.]";
}

function cleanCourseLine(value){return String(value||"").replace(/\u00a0/g," ").replace(/[ \t]+/g," ").replace(/[•▪●◦]/g,"•").trim();}
function courseTextLines(source){
 const expanded=String(source||"").replace(/\r/g,"\n").replace(/([^\n])\s+(UNIDAD(?:\s+TEMÁTICA)?\s+(?:N[ÚU]M(?:ERO)?\.?\s*)?(?:[IVXLCDM]+|\d+)\b)/gi,"$1\n$2").replace(/([^\n])\s+(\d{1,2}\.\d{1,2}\s+[A-ZÁÉÍÓÚÑ])/g,"$1\n$2");
 return expanded.split(/\n+/).map(cleanCourseLine).filter(line=>line.length>1);
}
function courseLabelValue(lines,labels){
 const regex=new RegExp("^\\s*(?:"+labels.join("|")+")\\s*(?:[:：=\\-–]\\s*|\\s{1,})(.+?)\\s*$","i"),exact=new Set(labels.map(value=>norm(value)));
 for(let i=0;i<lines.length;i++){const line=lines[i],match=line.match(regex);if(match&&match[1]&&!/^(no especificado|n\/a|por definir)$/i.test(match[1].trim()))return match[1].trim();if(exact.has(norm(line))){const next=lines[i+1]||"";if(next&&!/^(?:ASIGNATURA|MATERIA|CARRERA|ACADEMIA|DOCENTE|PROFESOR|SECCIÓN|SECCION|TURNO|CUATRIMESTRE|SEMESTRE|NIVEL|FECHA|LUGAR)\b/i.test(next))return next.trim();}}
 return "";
}
function courseHeadingRemainder(line,aliases){const value=norm(line),alias=aliases.find(item=>value===norm(item)||value.startsWith(norm(item)+" "));if(!alias)return null;const colon=String(line).match(/[:：]\s*(.+)$/);if(colon)return colon[1].trim();const at=String(line).toLocaleLowerCase("es-MX").indexOf(alias.toLocaleLowerCase("es-MX"));return at>=0?String(line).slice(at+alias.length).replace(/^[\s:：\-–]+/,"").trim():"";}
function isCourseSectionBoundary(line){
 const value=cleanCourseLine(line);if(!value)return true;
 if(/^(?:UNIDAD(?:\s+TEMÁTICA)?|BLOQUE|MÓDULO|CONTENIDO TEMÁTICO|TEMARIO|OBJETIVOS?|FINES DE APRENDIZAJE|APRENDIZAJE ESPERADO|ACTIVIDADES(?:\s+BAJO|\s+INDEPENDIENTES|\s+GUIADAS)?|CRITERIOS DE EVALUACIÓN|EVALUACIÓN|BIBLIOGRAFÍA|REFERENCIAS|COMPETENCIAS|HABILIDADES)\b/i.test(value))return true;
 return value.length<=90&&/^[A-ZÁÉÍÓÚÑ0-9\s.:,;()\-–]+$/.test(value)&&/[A-ZÁÉÍÓÚÑ]/.test(value);
}
function extractCourseSection(lines,aliases,maxChars=900){
 for(let i=0;i<lines.length;i++){const remainder=courseHeadingRemainder(lines[i],aliases);if(remainder===null)continue;const collected=[];if(remainder)collected.push(remainder);for(let j=i+1;j<lines.length&&collected.join(" ").length<maxChars;j++){if(isCourseSectionBoundary(lines[j]))break;collected.push(lines[j].replace(/^[-•▪●◦]\s*/,"").trim());}const value=collected.join(" ").replace(/\s+/g," ").trim();if(value)return value.slice(0,maxChars);}
 return "";
}
function extractCourseSectionItems(lines,aliases){
 for(let i=0;i<lines.length;i++){const remainder=courseHeadingRemainder(lines[i],aliases);if(remainder===null)continue;const values=[];if(remainder)values.push(remainder);for(let j=i+1;j<lines.length&&j<i+35;j++){if(isCourseSectionBoundary(lines[j]))break;values.push(lines[j]);}return [...new Set(values.flatMap(value=>String(value).split(/\s*[•▪●◦]\s*|\s*;\s*/)).map(value=>value.replace(/^\s*(?:\d+[.)]|\-)\s*/,"").trim()).filter(value=>value.length>3))].slice(0,20);}
 return [];
}
function detectCourseSubject(lines){
 const labeled=courseLabelValue(lines,["ASIGNATURA","MATERIA","NOMBRE DE LA ASIGNATURA","NOMBRE DE MATERIA"]);if(labeled)return labeled;
 const excluded=/instituto|universidad|insunte|programa educativo|plan de estudios|datos generales|contenido temático|temario|objetivo|academia|docente|profesor|cuatrimestre|licenciatura|carrera|unidad|semestre/i;
 for(const line of lines.slice(0,26)){const candidate=cleanCourseLine(line);if(candidate.length<7||candidate.length>110||excluded.test(candidate))continue;const letters=(candidate.match(/[A-Za-zÁÉÍÓÚÑáéíóúñ]/g)||[]).length,upper=(candidate.match(/[A-ZÁÉÍÓÚÑ]/g)||[]).length;if(letters>=6&&(upper/letters>.62||/^[A-ZÁÉÍÓÚÑ0-9\s&(),.-]+$/.test(candidate)))return candidate;}
 return "";
}
function extractCourseUnits(lines){
 const units=[];let current=null,lastTopic=null;
 const unitPattern=/^(?:UNIDAD(?:\s+TEMÁTICA)?|BLOQUE|MÓDULO)\s*(?:N[ÚU]M(?:ERO)?\.?\s*)?([IVXLCDM]+|\d+)?\s*[:.)\-–]?\s*(.*)$/i,subtopicPattern=/^(\d{1,2})\.(\d{1,2})(?:\.(\d{1,2}))?\s*[-.)]?\s*(.+)$/,mainNumberPattern=/^(\d{1,2})[.)\-–]\s+(.{4,})$/;
 for(const line of lines){
  const u=line.match(unitPattern);
  if(u){const number=String(u[1]||units.length+1),title=String(u[2]||"Unidad "+number).replace(/^[.:\-–\s]+/,"").trim()||"Unidad "+number;current={number,title,topics:[]};units.push(current);lastTopic=null;continue;}
  const sub=line.match(subtopicPattern);
  if(sub){const n=String(sub[1]);if(!current||String(current.number)!==n){current={number:n,title:"Unidad "+n,topics:[]};units.push(current);}current.topics.push({title:n+"."+sub[2]+" "+String(sub[4]||"").trim(),description:"",sourceEvidence:line,suggestedPartial:1,selected:true,unitTitle:current.title,unitNumber:current.number});lastTopic=current.topics[current.topics.length-1];continue;}
  const main=line.match(mainNumberPattern);
  if(main){const title=main[2].trim(),letters=title.match(/[A-Za-zÁÉÍÓÚÑáéíóúñ]/g)||[],upper=title.match(/[A-ZÁÉÍÓÚÑ]/g)||[];if(letters.length&&upper.length/letters.length>.55){current={number:String(main[1]),title,topics:[]};units.push(current);lastTopic=null;continue;}}
  if(current&&lastTopic&&line.length>12&&!isCourseSectionBoundary(line)&&!/^(?:PÁGINA\s+\d+|INSTITUTO|UNIVERSIDAD)\b/i.test(line)){
   if(/^[•▪●◦\-–]/.test(line)){const title=line.replace(/^[•▪●◦\-–]\s*/,"").trim();if(title)current.topics.push({title,description:"",sourceEvidence:line,suggestedPartial:1,selected:true,unitTitle:current.title,unitNumber:current.number});lastTopic=current.topics[current.topics.length-1]||lastTopic;}
   else if(lastTopic.description.length<260)lastTopic.description=(lastTopic.description+" "+line).trim().slice(0,260);
  }
 }
 units.forEach(unit=>{if(!unit.topics.length)unit.topics.push({title:unit.title,description:"",sourceEvidence:unit.title,suggestedPartial:1,selected:true,unitTitle:unit.title,unitNumber:unit.number});});
 if(!units.length){const items=extractCourseSectionItems(lines,["CONTENIDO TEMÁTICO","CONTENIDO","TEMAS Y SUBTEMAS","TEMARIO"]);if(items.length)units.push({number:"1",title:"Contenido temático",topics:items.map(title=>({title,description:"",sourceEvidence:title,suggestedPartial:1,selected:true,unitTitle:"Contenido temático",unitNumber:"1"}))});}
 const unique=units.filter((unit,index)=>units.findIndex(other=>String(other.number)===String(unit.number)&&norm(other.title)===norm(unit.title))===index);
 unique.forEach((unit,index)=>{const partial=Math.min(3,Math.floor(index*3/Math.max(1,unique.length))+1);unit.topics.forEach(topic=>{topic.suggestedPartial=partial;topic.unitTitle=unit.title;topic.unitNumber=unit.number;});});return unique;
}
function parseCourseSyllabusLocally(file,source){
 const lines=courseTextLines(source),rawCode=(String(source).match(/\b[A-ZÁÉÍÓÚÑ]{1,5}\s*[-–]\s*\d{3,5}\b|\b[A-ZÁÉÍÓÚÑ]{2,5}\d{3,5}\b/)||[])[0]||"",term=String(source).match(/\b(?:primer|segundo|tercer|cuarto|quinto|sexto|séptimo|septimo|octavo|noveno|[1-9]\s*[.º°o]?)\s*cuatrimestre\b/i);
 const objective=extractCourseSection(lines,["Objetivo general","Objetivo de la asignatura","Objetivo del curso"],650),learning=extractCourseSection(lines,["Aprendizaje esperado","Resultados de aprendizaje","Resultado de aprendizaje"],650),specific=extractCourseSection(lines,["Objetivo específico","Objetivos específicos"],650),skills=extractCourseSection(lines,["Habilidades a desarrollar","Competencias a desarrollar","Competencias"],650),purpose=extractCourseSection(lines,["Fines de aprendizaje","Propósito de aprendizaje","Propósito de la asignatura","Finalidad del curso"],850);
 const units=extractCourseUnits(lines);if(!units.length)throw new Error("El PDF se pudo leer, pero no se reconocieron unidades ni temas. Verifica que el apartado de contenidos esté incluido y tenga numeración o viñetas.");
 const durationRaw=courseLabelValue(lines,["Duración estimada","Duración de la actividad","Tiempo estimado"]),durationOptions=["60 minutos","90 minutos","2 horas","Una semana","Dos semanas"],duration=durationOptions.find(value=>norm(value)===norm(durationRaw))||"";
 const dateRaw=courseLabelValue(lines,["Fecha de entrega","Fecha límite de entrega"]),date=dateRaw.match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})\b/),dueDate=date?date[3]+"-"+String(date[2]).padStart(2,"0")+"-"+String(date[1]).padStart(2,"0"):"";
 const criteria=lines.filter(line=>/%/.test(line)&&/(evaluación|asistencia|actividad|examen|rúbrica|trabajo|participación|proyecto|práctica)/i.test(line)).slice(0,20).map(line=>{const match=line.match(/(\d+(?:[.,]\d+)?)\s*%/);return {name:line.replace(/[:：\-–]?\s*\d+(?:[.,]\d+)?\s*%.*/,"").trim()||line,weight_percent:match?Number(match[1].replace(",",".")):null};});
 return {
  fileName:file.name,sourceText:source,sourceExcerpt:sampleCourseSyllabusSource(source,10500),analysisMethod:"Extracción local sin IA",
  subject:detectCourseSubject(lines),courseCode:rawCode.replace(/\s+/g,""),
  career:courseLabelValue(lines,["Carrera","Programa educativo","Programa académico"]),academy:courseLabelValue(lines,["Academia","Área académica"]),teacher:courseLabelValue(lines,["Docente","Profesor","Catedrático","Titular"]),
  section:courseLabelValue(lines,["Sección"]),shift:courseLabelValue(lines,["Turno","Modalidad"]),dueDate,deliveryPlace:courseLabelValue(lines,["Lugar de entrega","Lugar de aplicación"]),durationRecommendation:duration,
  productRecommendation:"",complexityRecommendation:"",objectiveOptions:objective?[objective]:[],learningOutcomeOptions:learning?[learning]:[],specificObjectiveOptions:specific?[specific]:[],skillsOptions:skills?[skills]:[],
  subjectEvidence:detectCourseSubject(lines),academicLevel:courseLabelValue(lines,["Nivel académico","Nivel","Semestre"]),
  term:term?term[0].replace(/\s+/g," ").replace(/^./,first=>first.toLocaleUpperCase("es-MX")):courseLabelValue(lines,["Cuatrimestre"]),
  learningPurpose:purpose,units,guidedActivities:extractCourseSectionItems(lines,["Actividades bajo conducción académica","Actividades guiadas","Actividades con docente"]),
  independentActivities:extractCourseSectionItems(lines,["Actividades independientes","Actividades autónomas","Actividades fuera del aula"]),courseAssessmentCriteria:criteria,
  notes:["Clasificación realizada localmente en el navegador. No se utilizó IA; los datos ausentes se dejan vacíos."]
 };
}
async function readCourseSyllabusPdf(file,onProgress=null){
 if(!file)throw new Error("Selecciona el PDF del temario.");
 if((file.name.split(".").pop()||"").toLowerCase()!=="pdf"&&file.type!=="application/pdf")throw new Error("Este cargador acepta PDF. Convierte el archivo a PDF antes de subirlo.");
 if(typeof onProgress==="function")onProgress("1/3 · Revisando el archivo PDF...",2,"Validación local del archivo.");
 let extracted;
 try{extracted=await extractTextInBrowser(file,message=>{if(typeof onProgress!=="function")return;let percent=6,detail="Extrayendo información del documento en el navegador.";const page=String(message||"").match(/página\s+(\d+)\s+de\s+(\d+)/i);if(/cargando el lector pdf/i.test(message))percent=7;else if(/extrayendo texto del pdf/i.test(message)&&page)percent=10+Math.round(62*Number(page[1])/Math.max(1,Number(page[2])));else if(/reconociendo texto con ocr/i.test(message)&&page){percent=74+Math.round(12*Number(page[1])/Math.max(1,Number(page[2])));detail="OCR local; avance por página.";}else if(/ocr/i.test(message))percent=72;onProgress(message,percent,detail);});}
 catch(error){throw new Error("Falló la extracción del PDF: "+syllabusReadError(error));}
 const source=String(extracted||"").trim();if(source.length<50)throw new Error("El PDF se abrió, pero no contiene suficiente texto legible. Si es un escaneo, revisa su nitidez o vuelve a exportarlo con texto seleccionable.");
 if(typeof onProgress==="function")onProgress("3/3 · Texto extraído. Identificando asignatura, unidades y objetivos sin IA...",82,"Análisis local por reglas y patrones; Qwen no interviene.");
 const result=parseCourseSyllabusLocally(file,source);
 if(typeof onProgress==="function")onProgress("3/3 · Clasificando los datos y preparando los campos...",96,"Revisión local de metadatos, temas y secciones.");return result;
}

function courseSyllabusPartialGroups(syllabus){
 const groups=[1,2,3].map(partial=>({
  partial,
  title:["","Primer parcial","Segundo parcial","Tercer parcial"][partial],
  sessions:["","Sesiones S1–S3","Sesiones S4–S7","Sesiones S8–S11"][partial],
  units:(syllabus.units||[]).map((unit,unitIndex)=>({
   unit,unitIndex,
   topics:(unit.topics||[]).map(topic=>({topic,index:syllabus.units.flatMap(item=>item.topics||[]).indexOf(topic)}))
    .filter(item=>(Number(item.topic.suggestedPartial)||1)===partial)
  })).filter(entry=>entry.topics.length)
 }));
 return groups;
}
function syncCourseSyllabusSelectionControls(slot){
 const syllabus=featureState.uploadedSyllabi[slot],target=$f((slot==="activity"?"gen":"exam")+"CourseSyllabusPreview");
 if(!syllabus||!target)return;
 const allTopics=(syllabus.units||[]).flatMap(unit=>unit.topics||[]);
 target.querySelectorAll("[data-course-syllabus]").forEach(input=>{
  const topic=allTopics[Number(input.dataset.courseIndex)];
  if(topic)input.checked=!!topic.selected;
 });
 target.querySelectorAll("[data-course-partial]").forEach(input=>{
  const partial=Number(input.dataset.coursePartialIndex);
  const items=allTopics.filter(topic=>(Number(topic.suggestedPartial)||1)===partial);
  const selected=items.filter(topic=>topic.selected).length;
  input.checked=items.length>0&&selected===items.length;
  input.indeterminate=selected>0&&selected<items.length;
  const count=target.querySelector('[data-course-partial-count="'+partial+'"]');
  if(count)count.textContent=selected+" de "+items.length+" temas seleccionados";
 });
 target.querySelectorAll("[data-course-unit]").forEach(input=>{
  const unit=syllabus.units[Number(input.dataset.courseUnitIndex)],items=unit?.topics||[];
  const selected=items.filter(topic=>topic.selected).length;
  input.checked=items.length>0&&selected===items.length;
  input.indeterminate=selected>0&&selected<items.length;
  const count=target.querySelector('[data-course-unit-count="'+Number(input.dataset.courseUnitIndex)+'"]');
  if(count)count.textContent=selected+"/"+items.length+" temas";
 });
 const selected=allTopics.filter(topic=>topic.selected).length;
 const total=target.querySelector("[data-course-total-count]");
 if(total)total.textContent=selected+" de "+allTopics.length+" temas seleccionados";
}
function renderCourseSyllabusPdfPreview(slot){
 const syllabus=featureState.uploadedSyllabi[slot],target=$f((slot==="activity"?"gen":"exam")+"CourseSyllabusPreview");
 if(!target)return;if(!syllabus){target.innerHTML="";return;}
 const topics=syllabus.units.flatMap(unit=>unit.topics);
 const partialGroups=courseSyllabusPartialGroups(syllabus);
 const detected=[["Carrera",syllabus.career],["Academia",syllabus.academy],["Docente",syllabus.teacher],["Cuatrimestre",syllabus.term],["Turno",syllabus.shift],["Nivel / semestre",syllabus.academicLevel],["Sección",syllabus.section],["Fecha de entrega",syllabus.dueDate],["Lugar de entrega",syllabus.deliveryPlace],["Duración",syllabus.durationRecommendation]].filter(([,value])=>String(value||"").trim());
 const metadata=detected.length?'<div class="feature-card"><b>Datos localizados en el PDF</b><ul>'+detected.map(([label,value])=>'<li><b>'+escapeF(label)+':</b> '+escapeF(value)+'</li>').join("")+'</ul></div>':'<p class="muted">No se localizaron datos administrativos explícitos. Los campos correspondientes permanecerán vacíos.</p>';
 const evaluation=syllabus.courseAssessmentCriteria.length?'<div class="feature-card"><b>Criterios de evaluación identificados</b><ul>'+syllabus.courseAssessmentCriteria.map(item=>'<li>'+escapeF(item.name||"Criterio")+(item.weight_percent!==null&&item.weight_percent!==undefined?" · "+escapeF(item.weight_percent)+"%":"")+'</li>').join("")+'</ul><small class="muted">Referencia tomada del PDF; no sustituye las ponderaciones institucionales de AULA (50/20/30).</small></div>':"";
 const explicit=[["Objetivo general",syllabus.objectiveOptions],["Aprendizaje esperado",syllabus.learningOutcomeOptions],["Objetivo específico",syllabus.specificObjectiveOptions],["Habilidades / competencias",syllabus.skillsOptions]].filter(([,values])=>values?.length);
 const groupsHtml=partialGroups.map(group=>{
  const unitHtml=group.units.map(({unit,unitIndex,topics:unitTopics})=>{
   const selectedInGroup=unitTopics.filter(item=>item.topic.selected).length;
   return '<div class="feature-card course-unit-group"><div class="row"><label class="grow course-unit-heading"><input type="checkbox" data-course-unit="true" data-course-unit-index="'+unitIndex+'" '+(unit.topics.length&&unit.topics.every(topic=>topic.selected)?"checked":"")+'> <b>Unidad '+escapeF(unit.number)+'. '+escapeF(unit.title)+'</b></label><small class="muted" data-course-unit-count="'+unitIndex+'">'+unit.topics.filter(topic=>topic.selected).length+"/"+unit.topics.length+' temas</small></div>'+
    unitTopics.map(({topic,index})=>'<label class="course-topic-choice"><input type="checkbox" data-course-syllabus="true" data-course-index="'+index+'" '+(topic.selected?"checked":"")+'> <span><b>'+escapeF(topic.title)+'</b>'+(topic.description?'<small class="muted">'+escapeF(topic.description)+'</small>':"")+(topic.sourceEvidence?'<details><summary>Fragmento detectado</summary><div class="feature-quote">'+escapeF(topic.sourceEvidence)+'</div></details>':"")+'</span></label>').join("")+
   '</div>';
  }).join("");
  const partialTopics=group.units.flatMap(entry=>entry.topics.map(item=>item.topic));
  const selected=partialTopics.filter(topic=>topic.selected).length;
  return '<section class="feature-card course-partial-group"><div class="row"><div class="grow"><b>'+group.title+'</b><small class="muted">'+group.sessions+' · '+group.units.length+' unidades</small></div><label><input type="checkbox" data-course-partial="true" data-course-partial-index="'+group.partial+'" '+(partialTopics.length&&selected===partialTopics.length?"checked":"")+'> Seleccionar todo el parcial</label></div><small class="muted" data-course-partial-count="'+group.partial+'">'+selected+' de '+partialTopics.length+' temas seleccionados</small>'+
   (unitHtml||'<p class="muted">No se detectaron unidades asignadas a este parcial.</p>')+'</section>';
 }).join("");
 target.innerHTML='<div class="feature-card"><div class="row"><div class="grow"><b>'+escapeF(syllabus.subject||"Temario leído")+'</b><div class="muted">'+escapeF(syllabus.fileName)+' · '+escapeF(syllabus.courseCode)+' · '+escapeF(syllabus.term||syllabus.academicLevel)+'</div></div><span class="pill">'+topics.length+' temas</span></div>'+
  '<div class="notice">Lectura local sin IA. Revisa la distribución sugerida por parciales. Puedes seleccionar o desmarcar un parcial completo, una unidad completa o temas individuales. El generador utilizará solamente los temas que dejes seleccionados.</div>'+metadata+
  (syllabus.learningPurpose?'<p><b>Fines de aprendizaje detectados:</b> '+escapeF(syllabus.learningPurpose)+'</p>':"")+
  (explicit.length?'<div class="feature-card"><b>Campos pedagógicos escritos en el PDF</b>'+explicit.map(([label,values])=>'<p><b>'+escapeF(label)+':</b> '+escapeF(values[0])+'</p>').join("")+'</div>':"")+
  '<div class="row"><div class="grow"><b>Temas organizados por parcial</b><small class="muted">La asignación es una sugerencia automática basada en la secuencia de unidades; puedes cambiar la selección.</small></div><b data-course-total-count>'+topics.filter(topic=>topic.selected).length+' de '+topics.length+' temas seleccionados</b></div>'+
  groupsHtml+
  (syllabus.guidedActivities.length?'<details><summary>Actividades bajo conducción académica ('+syllabus.guidedActivities.length+')</summary><ul>'+syllabus.guidedActivities.map(x=>'<li>'+escapeF(x)+'</li>').join("")+'</ul></details>':"")+
  (syllabus.independentActivities.length?'<details><summary>Actividades independientes ('+syllabus.independentActivities.length+')</summary><ul>'+syllabus.independentActivities.map(x=>'<li>'+escapeF(x)+'</li>').join("")+'</ul></details>':"")+evaluation+
  '<button type="button" class="secondary" data-use-course-syllabus="true">Usar temas seleccionados en '+(slot==="activity"?"la rúbrica":"el examen")+'</button></div>';
 target.querySelectorAll("[data-course-syllabus]").forEach(input=>input.addEventListener("change",()=>{
  const topic=topics[Number(input.dataset.courseIndex)];
  if(topic)topic.selected=input.checked;
  syncCourseSyllabusSelectionControls(slot);
 }));
 target.querySelectorAll("[data-course-unit]").forEach(input=>input.addEventListener("change",()=>{
  const unit=syllabus.units[Number(input.dataset.courseUnitIndex)];
  (unit?.topics||[]).forEach(topic=>{topic.selected=input.checked;});
  syncCourseSyllabusSelectionControls(slot);
 }));
 target.querySelectorAll("[data-course-partial]").forEach(input=>input.addEventListener("change",()=>{
  const partial=Number(input.dataset.coursePartialIndex);
  syllabus.units.forEach(unit=>(unit.topics||[]).forEach(topic=>{
   if((Number(topic.suggestedPartial)||1)===partial)topic.selected=input.checked;
  }));
  syncCourseSyllabusSelectionControls(slot);
 }));
 target.querySelector("[data-use-course-syllabus]")?.addEventListener("click",()=>applyCourseSyllabusToForm(slot));
 syncCourseSyllabusSelectionControls(slot);
}
function selectedCourseSyllabus(slot,partial=0){
 const syllabus=featureState.uploadedSyllabi[slot];
 if(!syllabus)return [];
 return syllabus.units.flatMap(unit=>unit.topics).filter(topic=>topic.selected&&(Number(partial)===0||topic.suggestedPartial===Number(partial)));
}
function courseSyllabusContext(slot,partial=0){
 const syllabus=featureState.uploadedSyllabi[slot];
 if(!syllabus)return null;
 const topics=selectedCourseSyllabus(slot,partial);
 return {
  source_file:syllabus.fileName,subject:syllabus.subject,course_code:syllabus.courseCode,
  academic_level:syllabus.academicLevel,term:syllabus.term,
  learning_purpose:syllabus.learningPurpose,
  selected_topics:topics.map(topic=>({unit:topic.unitTitle,unit_number:topic.unitNumber,title:topic.title,description:topic.description,source_evidence:topic.sourceEvidence})),
  guided_activities:syllabus.guidedActivities,
  independent_activities:syllabus.independentActivities,
  course_assessment_criteria:syllabus.courseAssessmentCriteria,
  source_excerpt:syllabus.sourceExcerpt
 };
}
function applyCourseSyllabusToForm(slot){
 const syllabus=featureState.uploadedSyllabi[slot];
 const prefix=slot==="activity"?"gen":"exam";
 const partial=Number($f(prefix+"Partial")?.value||0);
 const topics=selectedCourseSyllabus(slot,partial);
 if(!topics.length)return alert("Selecciona por lo menos un tema. Si elegiste un parcial, verifica que tenga temas marcados para ese parcial.");
 const topicText=topics.map(topic=>topic.unitNumber+". "+topic.unitTitle+" — "+topic.title+(topic.description?": "+topic.description:"")).join("\n");
 $f(prefix+"Topic").value=topicText;
 if(!$f(prefix+"Subject").value.trim()&&syllabus.subject)$f(prefix+"Subject").value=syllabus.subject;
 if(slot==="activity"){
  const setIfBlank=(id,value)=>{const el=$f(id);if(el&&value&&!String(el.value||"").trim())el.value=value;};
  setInsunteCareerFromText("genCareer",syllabus.career);
  populateInsunteCareerSelect("genCareer","genShift","genAcademy");
  if(syllabus.academy&&$f("genAcademy")){
   const academyOption=Array.from($f("genAcademy").options).find(option=>option.value.toLowerCase()===syllabus.academy.toLowerCase()||option.textContent.trim().toLowerCase()===syllabus.academy.toLowerCase());
   if(academyOption)$f("genAcademy").value=academyOption.value;
  }
  setAcademicTermFromText("genTerm",syllabus.term);
  setShiftFromText("genShift",syllabus.shift);
  populateInsunteCareerSelect("genCareer","genShift","genAcademy");
  setIfBlank("genTeacher",syllabus.teacher);setIfBlank("genSection",syllabus.section);setIfBlank("genDueDate",syllabus.dueDate);setIfBlank("genDeliveryPlace",syllabus.deliveryPlace);setIfBlank("genLevel",syllabus.academicLevel);
  if(syllabus.durationRecommendation&&$f("genDuration"))$f("genDuration").value=syllabus.durationRecommendation;
  if(syllabus.complexityRecommendation&&$f("genDifficulty"))$f("genDifficulty").value=syllabus.complexityRecommendation;
  // Los cuatro campos pedagógicos se generan después con Qwen; el lector solo extrae el temario.
 }else{
  setInsunteCareerFromText("examCareer",syllabus.career);
  setAcademicTermFromText("examTerm",syllabus.term);
  setShiftFromText("examShift",syllabus.shift);
  populateInsunteCareerSelect("examCareer","examShift");
 }
 $f(prefix+"CourseSyllabusStatus").textContent=topics.length+" temas incorporados desde "+syllabus.fileName+".";
}
function inferCourseSyllabusPercent(message){
 const text=String(message||"");if(/revisando el archivo/i.test(text))return 2;if(/cargando el lector pdf/i.test(text))return 7;
 const page=text.match(/página\s+(\d+)\s+de\s+(\d+)/i);
 if(/extrayendo texto del pdf/i.test(text)&&page)return 10+Math.round(62*Number(page[1])/Math.max(1,Number(page[2])));
 if(/reconociendo texto con ocr/i.test(text)&&page)return 74+Math.round(12*Number(page[1])/Math.max(1,Number(page[2])));
 if(/texto extraído/i.test(text))return 82;if(/clasificando/i.test(text))return 96;return 5;
}
function setCourseSyllabusProgress(slot,message,percent,detail=""){
 const prefix=slot==="activity"?"gen":"exam",panel=$f(prefix+"CourseSyllabusProgress");if(!panel)return;
 const value=Number.isFinite(Number(percent))?Math.max(0,Math.min(100,Math.round(Number(percent)))):inferCourseSyllabusPercent(message);panel.hidden=false;
 const label=$f(prefix+"CourseSyllabusProgressLabel"),valueLabel=$f(prefix+"CourseSyllabusProgressValue"),track=$f(prefix+"CourseSyllabusProgressTrack"),bar=$f(prefix+"CourseSyllabusProgressBar"),detailLabel=$f(prefix+"CourseSyllabusProgressDetail");
 if(label)label.textContent=String(message||"Procesando temario...");if(valueLabel)valueLabel.textContent=value+"%";if(track)track.setAttribute("aria-valuenow",String(value));if(bar)bar.style.width=value+"%";if(detailLabel)detailLabel.textContent=detail||"Lectura y clasificación local en el navegador; no requiere IA.";
}
async function handleCourseSyllabusPdf(slot){
 const prefix=slot==="activity"?"gen":"exam",file=$f(prefix+"CourseSyllabusPdf").files?.[0];
 const button=$f(slot==="activity"?"readGenCourseSyllabus":"readExamCourseSyllabus"),status=$f(prefix+"CourseSyllabusStatus");
 if(!file)return alert("Selecciona el PDF del temario.");
 button.disabled=true;status.textContent="Iniciando lectura local del PDF...";setCourseSyllabusProgress(slot,"Preparando lectura local...",0,"No se requiere que Qwen3.5 esté cargado.");
 try{
  const syllabus=await readCourseSyllabusPdf(file,(message,percent,detail)=>{status.textContent=message;setCourseSyllabusProgress(slot,message,percent,detail);});
  featureState.uploadedSyllabi[slot]=syllabus;renderCourseSyllabusPdfPreview(slot);applyCourseSyllabusToForm(slot);
  status.textContent="Temario leído sin IA: "+syllabus.units.length+" unidades y "+syllabus.units.reduce((sum,unit)=>sum+unit.topics.length,0)+" temas. Revisa la distribución por parciales y selecciona unidades o temas antes de incorporarlos.";
  setCourseSyllabusProgress(slot,"3/3 · Lectura y clasificación terminadas",100,"Extracción local completa; no se realizó ninguna llamada al modelo.");
 }catch(error){const message="No se pudo procesar el temario: "+syllabusReadError(error);status.textContent=message;setCourseSyllabusProgress(slot,"Lectura detenida",null,message);}
 finally{button.disabled=false;}
}
bind("readGenCourseSyllabus","click",()=>handleCourseSyllabusPdf("activity"));
bind("readExamCourseSyllabus","click",()=>handleCourseSyllabusPdf("exam"));

function currentPartialResult(student){return resultForStudent(student);}
function getFileStudentName(item){return activeFeatureStudents().find(student=>student.id===item.studentId)?.name || item.file?.name || "Alumno sin identificar";}
function getEvidenceFiles(){
  return files.map((item,index)=>({item,index,student:activeFeatureStudents().find(student=>student.id===item.studentId)}))
    .filter(entry=>entry.student && currentPartialResult(entry.student));
}
function renderSimilarityAvailability(){
  const assigned=files.filter(item=>item.studentId);
  $f("similarityFileCount").textContent=assigned.length+" trabajos asignados";
  if(!assigned.length)$f("similaritySummary").textContent="Todavía no hay trabajos asignados.";
}
function similarityTokens(text,studentName){
  let value=String(text||"");
  if(studentName)value=value.split(studentName).join(" ");
  return norm(value).split(/\s+/).filter(token=>token.length>2&&!featureStop.has(token));
}
function makeShingles(tokens,size){
  const out=new Set();
  for(let i=0;i<=tokens.length-size;i++)out.add(tokens.slice(i,i+size).join(" "));
  return out;
}
function compareDocumentPair(left,right){
  const a=similarityTokens(left.text,left.student), b=similarityTokens(right.text,right.student);
  const shingleSize=Math.min(a.length,b.length)<20?3:5;
  const sa=makeShingles(a,shingleSize), sb=makeShingles(b,shingleSize);
  let shared=[];
  for(const phrase of sa)if(sb.has(phrase))shared.push(phrase);
  const union=sa.size+sb.size-shared.length;
  const jaccard=union?shared.length/union:0;
  const containment=Math.min(sa.size,sb.size)?shared.length/Math.min(sa.size,sb.size):0;
  const enough=Math.min(a.length,b.length)>=35 && Math.min(sa.size,sb.size)>=10;
  const high=enough&&shared.length>=10&&(jaccard>=.28||containment>=.72);
  const medium=enough&&shared.length>=6&&(jaccard>=.15||containment>=.5);
  const phrases=shared.sort((x,y)=>y.length-x.length).slice(0,6);
  return {left,right,jaccard,containment,sharedCount:shared.length,phrases,enough,level:high?"Coincidencia alta":medium?"Coincidencia para revisar":enough?"Coincidencia baja":"Texto insuficiente",high,medium};
}
function renderSimilarityReports(reports){
  const target=$f("similarityResults");
  if(!reports.length){target.innerHTML='<div class="feature-empty">No se encontraron pares comparables.</div>';return;}
  target.innerHTML=reports.map(report=>{
    const tone=report.high?"feature-bad":report.medium?"feature-warn":"feature-good";
    const title=escapeF(report.left.student)+" ↔ "+escapeF(report.right.student);
    const phrases=report.phrases.length?report.phrases.map(phrase=>'<li>'+escapeF(phrase)+'</li>').join(""):"No se detectaron secuencias compartidas suficientes.";
    return '<div class="feature-card '+tone+'"><div class="row"><div class="grow"><b>'+title+'</b><div class="muted">'+escapeF(report.left.item.file.name)+' · '+escapeF(report.right.item.file.name)+'</div></div><span class="pill">'+escapeF(report.level)+'</span></div><div class="feature-tags"><span class="pill">Jaccard: '+Math.round(report.jaccard*100)+'%</span><span class="pill">Contención: '+Math.round(report.containment*100)+'%</span><span class="pill">'+report.sharedCount+' secuencias comunes</span></div><details><summary>Ver fragmentos coincidentes</summary><ul>'+phrases+'</ul></details><p class="muted">La similitud es una señal para revisión, no una conclusión de plagio.</p></div>';
  }).join("");
}
bind("runSimilarity","click",async()=>{
  const entries=files.map((item,index)=>({item,index,student:getFileStudentName(item)})).filter(entry=>entry.item.studentId);
  const uniqueStudents=new Set(entries.map(entry=>entry.item.studentId));
  if(entries.length<2||uniqueStudents.size<2)return alert("Asigna trabajos de por lo menos dos alumnos distintos.");
  const button=$f("runSimilarity");button.disabled=true;$f("similarityResults").innerHTML='<div class="feature-empty">Extrayendo texto y comparando secuencias...</div>';
  const ready=[];
  try{
    for(let i=0;i<entries.length;i++){
      const entry=entries[i];
      $f("similaritySummary").textContent="Leyendo "+(i+1)+"/"+entries.length+": "+entry.item.file.name;
      const textValue=entry.item.analysisText || (await extractTextInBrowser(entry.item.file)).trim();
      entry.item.analysisText=textValue;
      ready.push({...entry,text:textValue});
    }
    const reports=[];
    for(let i=0;i<ready.length;i++)for(let j=i+1;j<ready.length;j++){
      if(ready[i].item.studentId===ready[j].item.studentId)continue;
      reports.push(compareDocumentPair(ready[i],ready[j]));
    }
    reports.sort((a,b)=>(b.high-a.high)||(b.medium-a.medium)||b.jaccard-a.jaccard);
    featureState.similarity=reports;
    renderSimilarityReports(reports);
    const flagged=reports.filter(report=>report.high||report.medium).length;
    $f("similaritySummary").textContent=reports.length+" comparaciones completadas · "+flagged+" pares con coincidencias que merecen revisión.";
  }catch(error){$f("similaritySummary").textContent="No se pudo completar el análisis: "+error.message;}
  finally{button.disabled=false;}
});
function renderVerifiedEvidence(){
  const cards=[];
  let verifiedCount=0;
  activeFeatureStudents().forEach(student=>{
    const result=currentPartialResult(student);
    if(!result)return;
    const criterionCards=(result.criterionScores||[]).map(criterion=>{
      const sources=asArray(criterion.verifiedEvidence);
      verifiedCount+=sources.length;
      const sourceHtml=sources.length?sources.map(source=>
        '<div class="feature-card feature-good"><div class="feature-tags"><span class="pill">Bloque '+escapeF(source.chunk_id||"sin ID")+'</span><span class="pill">Cita verificada</span></div><b>Fragmento citado por la IA</b><div class="feature-quote">'+escapeF(source.quote)+'</div><details><summary>Ver bloque de origen</summary><div class="feature-quote">'+escapeF(source.source_excerpt||"El bloque original no se conservó en este resultado.")+'</div></details></div>'
      ).join(""):'<div class="feature-card feature-warn"><b>Sin fragmento textual verificado</b><p class="muted">Este criterio no conserva una cita verificable. Requiere revisión docente antes de publicar la nota.</p></div>';
      return '<div class="line"><div class="row"><div class="grow"><b>'+escapeF(criterion.name)+'</b><div class="muted">'+Number(criterion.originalEarnedPoints??criterion.points??0).toFixed(2)+'/'+Number(criterion.originalMaxPoints??criterion.maxPoints??0).toFixed(2)+' pts originales · confianza '+Math.round(Number(criterion.confidence||0)*100)+'%</div></div><span class="pill">'+(criterion.needsReview?"Revisar":"Con evidencia")+'</span></div>'+sourceHtml+'</div>';
    }).join("");
    cards.push('<div class="card"><div class="row"><div class="grow"><b>'+escapeF(student.name)+'</b><div class="muted">'+escapeF(result.fileName||student.workName||"")+'</div></div><b>'+(result.finalGrade10==null?"Pendiente":result.finalGrade10.toFixed(2)+"/10")+'</b></div>'+criterionCards+'</div>');
  });
  $f("verifiedEvidenceCount").textContent=verifiedCount+" fragmentos verificados";
  $f("verifiedEvidenceList").innerHTML=cards.join("")||'<div class="feature-empty">Todavía no hay trabajos evaluados en el parcial seleccionado.</div>';
}
bind("refreshVerifiedEvidence","click",renderVerifiedEvidence);
function renderTutorSelectors(){
  const students=activeFeatureStudents();
  const selected=$f("tutorStudent").value;
  updateSelect("tutorStudent",'<option value="">Selecciona un alumno</option>'+students.map(student=>'<option value="'+escapeF(student.id)+'">'+escapeF(student.name)+'</option>').join(""));
  if(students.some(student=>student.id===selected))$f("tutorStudent").value=selected;
  renderTutorFocus();
}
function renderTutorFocus(){
  const student=activeFeatureStudents().find(item=>item.id===$f("tutorStudent").value);
  const result=student?currentPartialResult(student):null;
  const options=(result?.criterionScores||[]).map(c=>'<option value="'+escapeF(c.name)+'">'+escapeF(c.name)+'</option>').join("");
  updateSelect("tutorFocus",'<option value="">Diagnóstico general</option>'+options);
}
bind("tutorStudent","change",renderTutorFocus);
bind("runTutor","click",async()=>{
  const student=activeFeatureStudents().find(item=>item.id===$f("tutorStudent").value);
  if(!student)return alert("Selecciona al alumno.");
  try{ensureModel();}catch(error){return alert(error.message);}
  const button=$f("runTutor");button.disabled=true;$f("tutorStatus").textContent="Preparando contexto del alumno...";
  $f("tutorResponse").innerHTML="";
  try{
    const result=currentPartialResult(student);
    const work=files.filter(item=>item.studentId===student.id).slice(-1)[0];
    let workText=work?.analysisText||"";
    if(!workText&&work){workText=(await extractTextInBrowser(work.file)).trim();work.analysisText=workText;}
    const focus=$f("tutorFocus").value;
    const criterion=(result?.criterionScores||[]).find(item=>item.name===focus);
    const weak=(result?.criterionScores||[]).filter(item=>Number(item.detectedCoverage??item.coverage??0)<60).map(item=>({criterion:item.name,score:item.originalEarnedPoints,max:item.originalMaxPoints,missing:item.missingRequirements||[],comment:item.comment||""}));
    const payload={
      task:"Diseña una tutoría individual y formativa. Explica el concepto, conecta la explicación con lo que el estudiante sí escribió, señala un paso concreto para mejorar y propone práctica breve. No escribas toda la entrega por el alumno.",
      student_question:$f("tutorQuestion").value.trim()||"Haz un diagnóstico general y dime cómo mejorar.",
      selected_focus:focus||"Diagnóstico general",
      activity:{subject:db.activity.subject,title:db.activity.title,summary:db.activity.summary,context:db.activity.context||{},rubric:(db.activity.rubric||[]).map(item=>({name:item.name,description:item.why}))},
      evaluation:result?{final_grade:result.finalGrade10,teacher_feedback:result.studentFeedback,selected_criterion:criterion?{name:criterion.name,score:criterion.originalEarnedPoints,max:criterion.originalMaxPoints,comment:criterion.comment,missing:criterion.missingRequirements||[],verified_quotes:criterion.verifiedEvidence||[]}:null,areas_to_improve:weak}:null,
      student_work_excerpt:workText.slice(0,6500)
    };
    const response=await requestLocalLLMJson(payload,1200,FEATURE_TUTOR_SYSTEM);
    const steps=asArray(response.steps).map(step=>'<li>'+escapeF(step)+'</li>').join("");
    const exercises=asArray(response.practice).map(step=>'<li>'+escapeF(step)+'</li>').join("");
    $f("tutorResponse").innerHTML='<div class="feature-card feature-good"><h2>Diagnóstico</h2><p>'+escapeF(response.diagnosis||"")+'</p><h2>Explicación personalizada</h2><div class="feature-quote">'+escapeF(response.explanation||"")+'</div><h2>Cómo mejorar paso a paso</h2><ol>'+steps+'</ol><h2>Práctica recomendada</h2><ol>'+exercises+'</ol><div class="feature-card"><b>Comprueba lo aprendido</b><p>'+escapeF(response.self_check||response.next_question||"Explica con tus palabras lo que aprendiste.")+'</p></div></div>';
    $f("tutorStatus").textContent="Tutoría generada en el dispositivo; no modifica la calificación.";
  }catch(error){$f("tutorStatus").textContent="No se pudo generar la tutoría: "+error.message;}
  finally{button.disabled=false;}
});
function renderGeneratedActivityPreview(item){
  const meta={
    teacher:$f("genTeacher").value.trim(),academy:$f("genAcademy").value.trim(),
    career:$f("genCareer").value.trim(),term:ACADEMIC_TERM_LABELS[$f("genTerm").value]||"",
    section:$f("genSection").value.trim(),shift:selectedOptionText("genShift"),
    dueDate:$f("genDueDate").value,deliveryPlace:$f("genDeliveryPlace").value.trim()
  };
  const date=meta.dueDate?new Date(meta.dueDate+"T12:00:00").toLocaleDateString("es-MX"):"";
  const rows=asArray(item.rubric).map((criterion,index)=>
    '<tr><td class="nemax-no">'+(index+1)+'</td><td><b>'+escapeF(criterion.criterion)+'</b></td><td>'+escapeF(criterion.description)+'</td><td class="nemax-points">'+Number(criterion.points||0).toFixed(2)+'</td><td class="nemax-obtained">&nbsp;</td></tr>'
  ).join("");
  const instructions=String(item.instructions||"")+(asArray(item.steps).length?"\n\n"+item.steps.map((step,index)=>(index+1)+". "+step).join("\n"):"");
  const html=
   '<div class="feature-button-row"><button class="primary" id="printNEMAXActivity">Imprimir / guardar como PDF · formato NEMAX</button><button class="secondary" id="exportNEMAXWord">Descargar rúbrica Word (.docx)</button><button class="secondary" id="applyGeneratedActivity">Cargar actividad al evaluador</button></div>'+
   '<div id="generatedNEMAX" class="nemax-document">'+
    '<section class="nemax-page">'+
     '<img class="nemax-official-logo" src="assets/insunte-torreon-header.jpg" alt="Logotipo institucional INSUNTE Torreón"><table class="nemax-header"><tr><th colspan="4" class="nemax-title">INSTITUTO UNIVERSITARIO DEL NORTE</th></tr><tr><th colspan="4" class="nemax-subtitle">RÚBRICA ESPECÍFICA DE ACTIVIDAD NEMAX</th></tr>'+
      '<tr><th>DOCENTE</th><td>'+escapeF(meta.teacher)+'</td><th>Academia</th><td>'+escapeF(meta.academy)+'</td></tr>'+
      '<tr><th>ASIGNATURA</th><td>'+escapeF($f("genSubject").value)+'</td><th>Carrera</th><td>'+escapeF(meta.career)+'</td></tr>'+
      '<tr><th>NOMBRE DEL ALUMNO</th><td></td><th>Cuatrimestre</th><td>'+escapeF(meta.term)+'</td></tr>'+
      '<tr><th>NOMBRE DE ACTIVIDAD</th><td>'+escapeF(item.title)+'</td><th>Sección</th><td>'+escapeF(meta.section)+'</td></tr>'+
      '<tr><th>OBJETIVO GENERAL</th><td>'+escapeF(item.objective)+'</td><th>Turno</th><td>'+escapeF(meta.shift)+'</td></tr>'+
      '<tr><th>APRENDIZAJE ESPERADO</th><td colspan="3">'+escapeF(item.learningOutcome||$f("genLearning").value)+'</td></tr>'+
      '<tr><th>OBJETIVO ESPECÍFICO</th><td>'+escapeF(item.objectiveSpecific||$f("genSpecificObjective").value)+'</td><th>Actividad</th><td>'+escapeF(item.product||$f("genProduct").value)+'</td></tr>'+
      '<tr><th>HABILIDADES A DESARROLLAR</th><td>'+escapeF(item.skills||$f("genSkills").value)+'</td><th>Valor</th><td><b>50 pts.</b></td></tr>'+
      '<tr><th>FECHA DE ENTREGA</th><td colspan="3">'+escapeF(date)+'</td></tr>'+
      '<tr><th>LUGAR DE ENTREGA</th><td colspan="3">'+escapeF(meta.deliveryPlace)+'</td></tr>'+
     '</table>'+
     '<table class="nemax-instructions"><tr><th>INSTRUCCIONES</th><td>'+escapeF(instructions)+'</td></tr></table>'+
     '<table class="nemax-rubric"><thead><tr><th rowspan="2">NO.</th><th rowspan="2">CONCEPTO</th><th rowspan="2">CRITERIOS</th><th colspan="2">PUNTUACIÓN</th></tr><tr><th>Valor</th><th>Obtiene</th></tr></thead><tbody>'+rows+
      '<tr class="nemax-observations"><th colspan="3">Observaciones indicadas por el asesor</th><td><b>50 pts.</b></td><td></td></tr></tbody></table>'+
     '<div class="nemax-signature">NOMBRE Y FIRMA DEL DOCENTE: ________________________________________________</div>'+
    '</section>'+
    '<section class="nemax-page nemax-page-two"><h2>ENCUADRE DE EVALUACIÓN</h2>'+
     '<table class="nemax-weight"><tbody><tr><th>RÚBRICA</th><td>50%</td></tr><tr><th>ASISTENCIAS</th><td>20%</td></tr><tr><th>ACTIVIDADES DE CLASE</th><td>30%</td></tr></tbody></table>'+
     '<p class="nemax-note"><b>NOTA:</b> SI SE ENCUENTRA PLAGIO EN SU TRABAJO AUTOMÁTICAMENTE LA EVIDENCIA ES REPROBATORIA.</p>'+
     '<p class="nemax-note"><b>NOTA:</b> SI NO CUMPLE CON ALGÚN CRITERIO DE EVALUACIÓN NO CONTARÁ CON LOS PUNTOS DE ESE CRITERIO.</p>'+
     '<div class="nemax-signature">NOMBRE Y FIRMA DEL DOCENTE: ________________________________________________</div>'+
    '</section></div>';
  $f("generatedActivityPreview").innerHTML=html;
  bind("applyGeneratedActivity","click",()=>applyGeneratedActivity(item));
  bind("printNEMAXActivity","click",()=>window.print());
  bind("exportNEMAXWord","click",async()=>{
   const button=$f("exportNEMAXWord");button.disabled=true;
   try{await exportWordFromElement("generatedNEMAX","Rubrica_NEMAX_"+new Date().toISOString().slice(0,10)+".docx","Rúbrica NEMAX");}
   catch(error){alert("No se pudo exportar la rúbrica: "+error.message);}
   finally{button.disabled=false;}
  });
}
function applyGeneratedActivity(item){
  const sourceTotal=asArray(item.rubric).reduce((sum,c)=>sum+Math.max(0,Number(c.points)||0),0);
  if(!item.rubric||item.rubric.length<4||!sourceTotal)return alert("La actividad no tiene una rúbrica suficiente. Vuelve a generarla.");
  let accumulated=0;
  const rubric=item.rubric.map((criterion,index)=>{
    const original=index===item.rubric.length-1?Math.round((50-accumulated)*100)/100:Math.round((Math.max(0,Number(criterion.points)||0)*50/sourceTotal)*100)/100;
    const internal=index===item.rubric.length-1?Math.round((100-accumulated*2)*100)/100:Math.round(original*2*100)/100;
    accumulated+=original;
    return {id:makeId("gencrit"),name:String(criterion.criterion||"Criterio "+(index+1)),why:String(criterion.description||""),originalPoints:original,points:internal};
  });
  const phases=asArray(item.steps).map((step,index)=>(index+1)+". "+step).join("\n");
  const requirements=asArray(item.requirements).map(step=>"• "+step).join("\n");
  const materials=asArray(item.materials).map(step=>"• "+step).join("\n");
  const specificObjective=String(item.objectiveSpecific||$f("genSpecificObjective").value||"");
  const skills=String(item.skills||$f("genSkills").value||"");
  const learningOutcome=String(item.learningOutcome||$f("genLearning").value||"");
  const summary="OBJETIVO GENERAL\n"+String(item.objective||"")+"\n\nAPRENDIZAJE ESPERADO\n"+learningOutcome+"\n\nOBJETIVO ESPECÍFICO\n"+specificObjective+"\n\nHABILIDADES A DESARROLLAR\n"+skills+"\n\nINSTRUCCIONES\n"+String(item.instructions||"");
  const context={
    activityTitle:String(item.title||""),objectiveGeneral:String(item.objective||""),learningOutcome,objectiveSpecific:specificObjective,skills,syllabusTopics:asArray(item.syllabusTopics),
    instructions:String(item.instructions||""),activities:phases,expectedProduct:String(item.product||""),
    caseAnalysis:String(item.casePrompt||""),conclusions:String(item.closingReflection||""),
    bibliography:String(item.referenceRequirement||""),documentRequirements:requirements+"\n"+materials,
    additionalNotes:String(item.teacherNotes||""),sourceText:String(item.sourceText||"")
  };
  db.activity.nemaxMetadata={
    teacher:$f("genTeacher").value.trim(),academy:$f("genAcademy").value.trim(),
    career:$f("genCareer").value.trim(),term:ACADEMIC_TERM_LABELS[$f("genTerm").value]||"",
    section:$f("genSection").value.trim(),shift:selectedOptionText("genShift"),
    dueDate:$f("genDueDate").value,deliveryPlace:$f("genDeliveryPlace").value.trim()
  };
  db.activity.title=String(item.title||"Actividad generada");
  db.activity.summary=summary;
  db.activity.deliverables=[ "OBJETIVO GENERAL",String(item.objective||""),"APRENDIZAJE ESPERADO",learningOutcome,"OBJETIVO ESPECÍFICO",specificObjective,"HABILIDADES A DESARROLLAR",skills,"INSTRUCCIONES",String(item.instructions||""),"ACTIVIDADES A DESARROLLAR",phases,"PRODUCTO / ENTREGABLE",String(item.product||""),"REQUISITOS DEL DOCUMENTO",requirements,"MATERIALES",materials ];
  db.activity.context=context;
  db.activity.rubric=rubric;
  db.activity.sourceRubricTotal=50;
  db.activity.penalties=[];
  db.activity.subject=String($f("genSubject").value||"").trim();
  db.activity.teacherNotes="Actividad generada automáticamente sin IA. Revisar instrucciones, contenidos y rúbrica antes de aplicarla.";
  $f("subject").value=db.activity.subject;
  $f("activityTitle").value=db.activity.title;
  $f("activitySummary").value=db.activity.summary;
  $f("deliverables").value=db.activity.deliverables.join("\n");
  $f("teacherNotes").value=db.activity.teacherNotes;
  $f("rubricText").value=item.sourceText||"";
  drawRubric();drawPenalties();refresh();
  $f("saveMsg").textContent="Actividad generada cargada. Revísala y pulsa Guardar actividad y reglas.";
  tab("activity");
}
function buildAutomaticActivity({subject,topic,product,complexity,duration,courseSyllabus,courseTopics,selectedTopics}){
 const focus=String(topic||"").split(/\r?\n|[;•]+/).map(value=>value.replace(/^\s*(?:[-*•]|\d+(?:\.\d+)*[.)-]?)\s*/,"").trim()).filter(Boolean);
 const focusText=focus.slice(0,8).join("; ")||String(topic||"Temas de la asignatura").trim();
 const level=String(complexity||"Intermedia");
 const productName=String(product||"Reporte escrito");
 const levelAction=level==="Básica"?"identificar, describir y explicar":level==="Avanzada"?"integrar, evaluar y proponer soluciones fundamentadas sobre":"analizar, relacionar y aplicar";
 const verb=level==="Básica"?"identificará y describirá":level==="Avanzada"?"integrará, evaluará y argumentará": "analizará y aplicará";
 const purpose=String(courseSyllabus?.learning_purpose||"").trim();
 const purposeSentence=purpose?" considerando el propósito formativo de la asignatura: "+purpose:"";
 const productRules={
  "Investigación técnica":{
   noun:"una investigación técnica",
   output:"un documento de investigación técnica",
   outline:["Delimita el tema y formula una pregunta de investigación relacionada con los contenidos indicados.","Consulta fuentes técnicas, académicas o institucionales pertinentes y registra los datos bibliográficos.","Explica los conceptos centrales y desarrolla el análisis con información verificable.","Relaciona los hallazgos con los temas del curso y formula conclusiones propias.","Integra citas, referencias y el documento final con estructura clara."],
   requirements:["Portada con datos académicos y título de la investigación.","Planteamiento del tema, propósito y alcance.","Desarrollo organizado por apartados y sustentado con fuentes verificables.","Conclusiones relacionadas con el objetivo de la actividad.","Citas y referencias bibliográficas completas."],
   rubric:[
    ["Delimitación y comprensión del tema","Presenta el tema y su alcance con claridad; define los conceptos técnicos necesarios y mantiene relación directa con los contenidos seleccionados."],
    ["Investigación y calidad de las fuentes","Utiliza fuentes técnicas, académicas o institucionales pertinentes; distingue datos, explicaciones y opiniones, e identifica las referencias consultadas."],
    ["Análisis e integración de contenidos","Relaciona conceptos, compara información y desarrolla explicaciones coherentes con el nivel de complejidad seleccionado."],
    ["Argumentación y conclusiones","Sustenta sus afirmaciones con información verificable y formula conclusiones propias vinculadas con el propósito de la investigación."],
    ["Estructura y presentación técnica","Entrega un documento ordenado, legible, con redacción académica, citas y referencias consistentes."]]
  },
  "Estudio de caso":{
   noun:"un estudio de caso",
   output:"un informe de análisis de caso",
   outline:["Lee el caso y delimita el problema principal relacionado con los temas del curso.","Identifica los hechos relevantes, actores, condiciones y datos disponibles; separa hechos de supuestos.","Aplica los conceptos y procedimientos de la asignatura para analizar el problema.","Compara alternativas de solución y justifica la opción seleccionada.","Formula conclusiones y recomendaciones coherentes con el análisis."],
   requirements:["Descripción breve del caso y delimitación del problema.","Identificación de hechos, datos y aspectos relevantes.","Aplicación explícita de conceptos del temario.","Comparación y justificación de alternativas.","Conclusiones y recomendaciones argumentadas."],
   rubric:[
    ["Identificación y delimitación del problema","Reconoce el problema central, distingue hechos de supuestos y delimita con precisión los aspectos que requieren análisis."],
    ["Aplicación de conceptos del curso","Emplea correctamente conceptos, métodos o criterios relacionados con los temas seleccionados."],
    ["Profundidad del análisis","Relaciona causas, condiciones y consecuencias; examina los datos disponibles y evita conclusiones sin sustento."],
    ["Alternativas y justificación","Propone o compara alternativas pertinentes y argumenta la solución elegida con base en el análisis."],
    ["Conclusiones y comunicación","Presenta conclusiones congruentes, recomendaciones viables y un informe claro y organizado."]]
  },
  "Presentación y exposición":{
   noun:"una presentación y exposición académica",
   output:"una presentación visual y una exposición oral",
   outline:["Organiza los temas en una secuencia lógica, desde los conceptos fundamentales hasta sus aplicaciones.","Prepara diapositivas o apoyos visuales con ideas clave, esquemas, tablas o ejemplos pertinentes.","Explica los conceptos con tus propias palabras y relaciona los contenidos entre sí.","Incluye ejemplos o aplicaciones vinculados con la asignatura, sin presentar datos no verificados.","Cierra con conclusiones y atiende preguntas con argumentos y referencias."],
   requirements:["Presentación con título, propósito y secuencia temática.","Diapositivas legibles, sintéticas y con recursos visuales pertinentes.","Explicación oral clara y dominio de los conceptos.","Ejemplos o aplicaciones sustentados en información verificable.","Conclusiones y fuentes consultadas."],
   rubric:[
    ["Dominio y precisión conceptual","Explica los conceptos del temario con precisión y distingue sus elementos relevantes."],
    ["Organización y secuencia","Estructura la exposición con introducción, desarrollo y cierre, manteniendo continuidad lógica."],
    ["Calidad del apoyo visual","Utiliza diapositivas, esquemas o recursos legibles, pertinentes y que apoyan la explicación sin saturar de texto."],
    ["Análisis y aplicación","Relaciona los contenidos con ejemplos o aplicaciones y justifica las conexiones presentadas."],
    ["Comunicación oral y fuentes","Expone con claridad, responde preguntas con fundamento e identifica las fuentes consultadas."]]
  },
  "Presentación":{
   noun:"una presentación académica",
   output:"una presentación visual en diapositivas",
   outline:["Define el propósito de la presentación y organiza los temas en una secuencia lógica.","Selecciona las ideas, conceptos y datos esenciales de cada tema.","Distribuye la información en diapositivas con títulos claros, texto breve y apoyos visuales pertinentes.","Incluye ejemplos o aplicaciones que ayuden a comprender los contenidos.","Cierra con una síntesis de las ideas principales e identifica las fuentes consultadas."],
   requirements:["Portada con asignatura, tema y datos de identificación.","Diapositivas organizadas con introducción, desarrollo y cierre.","Información precisa, sintetizada y relacionada con los temas del curso.","Recursos visuales legibles y pertinentes, sin saturación de texto.","Conclusión y fuentes de consulta identificables."],
   rubric:[
    ["Selección y precisión del contenido","Selecciona información pertinente y presenta conceptos correctos y relacionados con los temas solicitados."],
    ["Organización y secuencia visual","Distribuye las ideas con una estructura lógica, títulos claros y jerarquía de información."],
    ["Síntesis y claridad","Resume la información sin perder los elementos esenciales y utiliza redacción comprensible."],
    ["Diseño y recursos visuales","Integra tipografía, imágenes, esquemas o gráficos legibles y adecuados al contenido."],
    ["Integración y referencias","Relaciona los apartados, presenta una conclusión y reconoce las fuentes utilizadas."]]
  },
  "Exposición":{
   noun:"una exposición oral académica",
   output:"una exposición oral estructurada, con apoyo visual cuando sea pertinente",
   outline:["Revisa los temas y establece el propósito de la exposición.","Prepara una secuencia con introducción, desarrollo y conclusión.","Explica los conceptos con tus propias palabras y utiliza ejemplos pertinentes.","Mantén claridad, ritmo y continuidad durante la presentación oral.","Concluye recuperando las ideas centrales y responde preguntas con fundamento."],
   requirements:["Guion o esquema de los puntos que se van a explicar.","Introducción que presente el tema y su propósito.","Desarrollo oral ordenado y conceptualmente correcto.","Ejemplos o aplicaciones relacionados con los contenidos.","Conclusión y respuesta fundamentada a preguntas."],
   rubric:[
    ["Dominio del contenido","Explica los conceptos y procedimientos con precisión y demuestra comprensión de los temas."],
    ["Organización de la exposición","Presenta introducción, desarrollo y cierre en una secuencia coherente."],
    ["Claridad y comunicación oral","Utiliza lenguaje comprensible, volumen y ritmo adecuados y mantiene continuidad en la explicación."],
    ["Argumentación e interacción","Sustenta las explicaciones, utiliza ejemplos pertinentes y responde preguntas de manera fundamentada."],
    ["Manejo del tiempo y apoyos","Administra el tiempo y utiliza apoyos visuales o materiales pertinentes cuando son necesarios."]]
  },
  "Presentación y exposición":{
   noun:"una presentación y exposición académica",
   output:"una presentación visual y una exposición oral",
   outline:["Organiza los temas en una secuencia lógica, desde los conceptos fundamentales hasta sus aplicaciones.","Prepara diapositivas o apoyos visuales con ideas clave, esquemas, tablas o ejemplos pertinentes.","Explica los conceptos con tus propias palabras y relaciona los contenidos entre sí.","Incluye ejemplos o aplicaciones vinculados con la asignatura, sin presentar datos no verificados.","Cierra con conclusiones y atiende preguntas con argumentos y referencias."],
   requirements:["Presentación con título, propósito y secuencia temática.","Diapositivas legibles, sintéticas y con recursos visuales pertinentes.","Explicación oral clara y dominio de los conceptos.","Ejemplos o aplicaciones sustentados en información verificable.","Conclusiones y fuentes consultadas."],
   rubric:[
    ["Dominio y precisión conceptual","Explica los conceptos del temario con precisión y distingue sus elementos relevantes."],
    ["Organización y secuencia","Estructura la exposición con introducción, desarrollo y cierre, manteniendo continuidad lógica."],
    ["Calidad del apoyo visual","Utiliza diapositivas, esquemas o recursos legibles, pertinentes y que apoyan la explicación sin saturar de texto."],
    ["Análisis y aplicación","Relaciona los contenidos con ejemplos o aplicaciones y justifica las conexiones presentadas."],
    ["Comunicación oral y fuentes","Expone con claridad, responde preguntas con fundamento e identifica las fuentes consultadas."]]
  },
  "Mapa conceptual o comparativo":{
   noun:"un mapa conceptual o comparativo",
   output:"un mapa conceptual o cuadro comparativo",
   outline:["Selecciona los conceptos principales y secundarios que aparecen en los temas indicados.","Define cada concepto con información precisa y redactada de forma breve.","Organiza los conceptos por jerarquía o establece categorías de comparación pertinentes.","Representa relaciones mediante conectores, criterios o atributos claramente identificados.","Revisa que la estructura permita comprender semejanzas, diferencias y relaciones entre los temas."],
   requirements:["Conceptos centrales y secundarios pertinentes al temario.","Jerarquía, categorías o criterios de comparación explícitos.","Conectores y relaciones correctas, o columnas comparables claramente definidas.","Información breve, legible y sin contradicciones.","Fuentes de consulta cuando se utilice información externa."],
   rubric:[
    ["Selección y precisión de conceptos","Incluye los conceptos esenciales del temario y los define de forma precisa."],
    ["Jerarquización y organización","Ordena la información con una estructura lógica y niveles o categorías claramente identificables."],
    ["Relaciones y comparación","Establece relaciones, semejanzas y diferencias correctas mediante conectores o criterios pertinentes."],
    ["Integración y cobertura temática","Integra los temas seleccionados sin omisiones relevantes ni información ajena al propósito."],
    ["Claridad y presentación visual","Presenta un producto legible, equilibrado y fácil de interpretar, con fuentes cuando corresponda."]]
  },
  "Proyecto aplicado":{
   noun:"un proyecto aplicado",
   output:"una propuesta o proyecto aplicado",
   outline:["Identifica una necesidad, situación o problema relacionado con los contenidos del curso.","Define el propósito, alcance y resultados esperados del proyecto.","Diseña una propuesta de solución o aplicación usando los conceptos y procedimientos de la asignatura.","Establece actividades, recursos, criterios de seguimiento y evidencias para valorar la propuesta.","Explica la viabilidad, las limitaciones y los resultados que se espera obtener."],
   requirements:["Descripción de la necesidad o problema y justificación.","Objetivo, alcance y resultados esperados.","Desarrollo de la propuesta con fundamentos del temario.","Plan de actividades, recursos y evidencias de seguimiento.","Criterios para valorar viabilidad, limitaciones y resultados."],
   rubric:[
    ["Diagnóstico y justificación","Delimita una necesidad o problema pertinente y justifica por qué requiere atención."],
    ["Fundamentación técnica","Aplica conceptos y procedimientos del curso para sustentar la propuesta."],
    ["Diseño y desarrollo de la solución","Describe una solución coherente, organizada y congruente con el problema y el alcance."],
    ["Viabilidad y evaluación","Considera recursos, etapas, limitaciones e indicadores o evidencias para valorar resultados."],
    ["Documentación y comunicación","Presenta el proyecto con estructura clara, argumentos verificables y conclusiones."]]
  },
  "Reporte escrito":{
   noun:"un reporte escrito",
   output:"un reporte académico",
   outline:["Define el propósito del reporte y organiza los temas seleccionados en apartados.","Explica los conceptos y procedimientos con terminología de la asignatura.","Desarrolla el análisis o síntesis solicitada y relaciona los contenidos.","Incluye tablas, esquemas o ejemplos solo cuando aporten claridad y puedan justificarse.","Redacta conclusiones y registra las fuentes de información utilizadas."],
   requirements:["Portada e identificación de la actividad.","Introducción con propósito y alcance.","Desarrollo organizado y relacionado con los temas del temario.","Conclusiones vinculadas con el propósito.","Fuentes consultadas y presentación legible."],
   rubric:[
    ["Comprensión y precisión de contenidos","Explica correctamente los conceptos y utiliza terminología propia de la asignatura."],
    ["Organización y estructura","Presenta introducción, desarrollo y conclusiones en una secuencia lógica."],
    ["Análisis y relación de ideas","Sintetiza, compara o aplica información y establece relaciones claras entre los temas."],
    ["Sustento y conclusiones","Apoya las explicaciones con fuentes o evidencias pertinentes y formula conclusiones congruentes."],
    ["Redacción y presentación","Entrega un documento claro, coherente, legible y con fuentes identificables."]]
  }
 };
 const config=productRules[productName]||productRules["Reporte escrito"];
 const depth=level==="Básica"?"con apoyo de definiciones, ejemplos guiados y explicaciones directas":level==="Avanzada"?"con integración crítica, justificación técnica y evaluación de alternativas":"con análisis propio, aplicación de conceptos y justificación de resultados";
 const title=productName+" · "+focus.slice(0,2).join(" y ").slice(0,100);
 const objective="Desarrollar la capacidad del estudiante para "+levelAction+" los contenidos de "+subject+" relacionados con "+focusText+", mediante "+config.noun+", "+depth+purposeSentence+".";
 const learningOutcome="Al finalizar la actividad, el estudiante "+verb+" los conceptos y procedimientos de "+focusText+" y demostrará su comprensión mediante "+config.output+", con información organizada, argumentos pertinentes y conclusiones congruentes con el nivel "+level.toLowerCase()+".";
 const actionVerb=level==="Básica"?"describirá y ejemplificará":level==="Avanzada"?"integrará, evaluará y justificará": "analizará, relacionará y aplicará";
 const objectiveSpecific="El estudiante "+actionVerb+" al menos los aspectos centrales de "+focusText+" y elaborará "+config.output+" que incluya los elementos solicitados, evidencia o sustento pertinente y conclusiones verificables.";
 const skillSet=productName==="Presentación"?"síntesis de información, organización de ideas, comunicación visual, diseño digital y selección de fuentes":productName==="Exposición"?"comunicación oral, dominio conceptual, argumentación, escucha activa y manejo del tiempo":productName==="Presentación y exposición"?"investigación documental, síntesis, comunicación oral, diseño de apoyos visuales y argumentación":productName==="Mapa conceptual o comparativo"?"análisis, clasificación, jerarquización, establecimiento de relaciones y comunicación visual":productName==="Proyecto aplicado"?"diagnóstico, planeación, aplicación de conocimientos, solución de problemas y evaluación":productName==="Estudio de caso"?"observación, análisis crítico, aplicación conceptual, toma de decisiones y argumentación":"búsqueda y valoración de información, análisis, síntesis, redacción técnica y comunicación académica";
 const skills="Se fortalecerán las siguientes habilidades: "+skillSet+". El nivel de desempeño esperado será "+(level==="Básica"?"introductorio y guiado":level==="Avanzada"?"autónomo, crítico e integrador":"analítico y autónomo")+".";
 const instructions="Elabora "+config.noun+" sobre la asignatura "+subject+". Trabaja exclusivamente los temas indicados: "+focusText+". Ajusta el desarrollo al nivel "+level.toLowerCase()+" y entrega "+config.output+". Atiende todos los requisitos y criterios de la rúbrica. Toda afirmación técnica deberá ser explicable y, cuando provenga de una fuente externa, identificable. No inventes datos ni presentes supuestos como hechos.";
 const steps=config.outline.map((step,index)=>step);
 if(level==="Básica")steps.unshift("Revisa los conceptos y definiciones principales de los temas; identifica dudas antes de elaborar el producto.");
 if(level==="Avanzada")steps.push("Incluye una valoración crítica de limitaciones, implicaciones o alternativas y justifica tus conclusiones.");
 const materials=["Temario de la asignatura y temas seleccionados.","Material de clase, apuntes y bibliografía pertinente.","Procesador de texto o herramienta digital adecuada al producto esperado."];
 const requirements=config.requirements.slice();
 if(duration)requirements.push("Respeta la duración o plazo indicado: "+duration+".");
 const rubric=config.rubric.map((entry,index)=>({criterion:entry[0],description:entry[1]+" Desempeño esperado: "+(level==="Básica"?"reconoce y explica los elementos fundamentales con corrección.":level==="Avanzada"?"integra evidencia, evalúa alternativas y justifica decisiones con profundidad.":"analiza y aplica los conceptos con autonomía y sustento.") ,points:10}));
 const topicsFromSyllabus=(courseTopics||[]).map(item=>item.title).filter(Boolean);
 const topicsFromPlan=(selectedTopics||[]).map(item=>item.title).filter(Boolean);
 const syllabusTopics=[...new Set([...topicsFromSyllabus,...topicsFromPlan,...focus])];
 const casePrompt=productName==="Estudio de caso"?"Situación de trabajo: considera un contexto académico, técnico o profesional real o hipotético relacionado con "+focusText+". Delimita qué información está disponible, qué aspectos requieren investigación y cómo aplicarías los conceptos del curso. Distingue claramente los datos proporcionados de los supuestos que propongas.":productName==="Proyecto aplicado"?"Define una necesidad o problema relacionado con "+focusText+" y diseña una propuesta aplicable. Distingue los datos disponibles de los supuestos y explica cómo valorarías sus resultados.":"";
 const closingReflection="¿Qué conceptos de los temas seleccionados resultaron esenciales para elaborar el producto? ¿Qué limitaciones encontraste en la información disponible y cómo podrían afectar tus conclusiones o decisiones?";
 const referenceRequirement="Registra las fuentes externas que realmente consultes. Prioriza bibliografía académica, normas, manuales técnicos o instituciones reconocidas cuando sean pertinentes; no inventes referencias.";
 const teacherNotes="Actividad generada automáticamente con una plantilla instruccional local a partir de la asignatura, los temas, el producto y la complejidad seleccionados. No utiliza IA generativa. Revisión docente recomendada antes de asignarla.";
 const response={title,objective,learningOutcome,objectiveSpecific,skills,instructions,steps,product:config.output,requirements,materials,casePrompt,closingReflection,referenceRequirement,teacherNotes,rubric,syllabusTopics,complexity:level,preferredProduct:productName};
 response.sourceText="INSTITUTO UNIVERSITARIO DEL NORTE\nRÚBRICA ESPECÍFICA DE ACTIVIDAD NEMAX\n\nASIGNATURA\n"+subject+"\n\nTEMAS\n"+syllabusTopics.join("\n")+"\n\nOBJETIVO GENERAL\n"+objective+"\n\nAPRENDIZAJE ESPERADO\n"+learningOutcome+"\n\nOBJETIVO ESPECÍFICO\n"+objectiveSpecific+"\n\nHABILIDADES A DESARROLLAR\n"+skills+"\n\nINSTRUCCIONES\n"+instructions+"\n\nACTIVIDADES A DESARROLLAR\n"+steps.map((item,index)=>(index+1)+". "+item).join("\n")+"\n\nPRODUCTO\n"+config.output+"\n\nREQUISITOS\n"+requirements.join("\n")+"\n\nRÚBRICA\n"+rubric.map((item,index)=>(index+1)+". "+item.criterion+" ("+item.points+" puntos): "+item.description).join("\n");
 return response;
}
bind("generateActivity","click",()=>{
 const subject=$f("genSubject").value.trim();
 const selectedPartial=Number($f("genPartial")?.value||0);
 const selectedSyllabusTopics=syllabusTopicsFor(selectedPartial);
 const uploadedCourseSyllabus=courseSyllabusContext("activity",selectedPartial);
 const uploadedCourseTopics=uploadedCourseSyllabus?.selected_topics||[];
 const typedTopics=$f("genTopic").value.trim();
 const topic=typedTopics||uploadedCourseTopics.map(item=>item.unit_number+". "+item.unit+" — "+item.title).join("\n")||selectedSyllabusTopics.map(item=>item.title).join("\n");
 if(!subject||!topic){alert("Escribe la asignatura y selecciona o introduce los temas de la actividad.");return;}
 const button=$f("generateActivity");
 button.disabled=true;
 $f("generatorStatus").textContent="Construyendo la actividad con el temario, el producto y la complejidad seleccionados...";
 $f("generatedActivityPreview").innerHTML="";
 try{
  const response=buildAutomaticActivity({
   subject,topic,product:$f("genProduct").value,complexity:$f("genDifficulty").value,
   duration:$f("genDuration").value,courseSyllabus:uploadedCourseSyllabus,
   courseTopics:uploadedCourseTopics,selectedTopics:selectedSyllabusTopics
  });
  const readPedagogicalField=id=>{
   const value=String($f(id)?.value??"").trim();
   return /^(?:undefined|null|indefinido)$/i.test(value)?"":value;
  };
  response.objective=readPedagogicalField("genObjective");
  response.learningOutcome=readPedagogicalField("genLearning");
  response.objectiveSpecific=readPedagogicalField("genSpecificObjective");
  response.skills=readPedagogicalField("genSkills");
  response.sourceText=[
   "INSTITUTO UNIVERSITARIO DEL NORTE","RÚBRICA ESPECÍFICA DE ACTIVIDAD NEMAX",
   "ASIGNATURA\n"+subject,"TEMAS\n"+topic,
   "OBJETIVO GENERAL\n"+response.objective,
   "APRENDIZAJE ESPERADO\n"+response.learningOutcome,
   "OBJETIVO ESPECÍFICO\n"+response.objectiveSpecific,
   "HABILIDADES A DESARROLLAR\n"+response.skills,
   "INSTRUCCIONES\n"+response.instructions,
   "ACTIVIDADES A DESARROLLAR\n"+response.steps.map((item,index)=>(index+1)+". "+item).join("\n"),
   "PRODUCTO\n"+response.product,
   "REQUISITOS\n"+response.requirements.join("\n"),
   "RÚBRICA\n"+response.rubric.map((item,index)=>(index+1)+". "+item.criterion+" ("+item.points+" puntos): "+item.description).join("\n")
  ].join("\n\n");
  featureState.generated=response;
  renderGeneratedActivityPreview(response);
  $f("generatorStatus").textContent="Actividad generada sin IA. La rúbrica suma exactamente 50 puntos.";
 }catch(error){
  $f("generatorStatus").textContent="No se pudo construir la actividad: "+describeLocalLLMError(error);
 }finally{
  button.disabled=false;
 }
});
function shuffleFeature(array){
  const out=array.slice();
  for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
  return out;
}
function normalizeExamType(value){
  const v=norm(value);
  if(v.includes("verdadero")||v.includes("true"))return "truefalse";
  if(v.includes("opcion")||v.includes("multiple")||v.includes("choice"))return "multiple";
  return "multiple";
}
function cleanExamQuestions(raw,requestedType){
  return asArray(raw).map(question=>{
    const type=requestedType==="mixed"?normalizeExamType(question.type):requestedType;
    const options=type==="truefalse"?["Verdadero","Falso"]:asArray(question.options).map(option=>String(option)).filter(Boolean).slice(0,4);
    if(type==="multiple"&&options.length<3)return null;
    let answer=String(question.correct_answer??question.answer??"").trim();
    if(/^[A-D]$/i.test(answer)&&type==="multiple")answer=options[answer.toUpperCase().charCodeAt(0)-65]||"";
    if(type==="truefalse"){
      const a=norm(answer);
      answer=(a==="v"||a==="verdadero"||a==="true"||a==="1")?"Verdadero":(a==="f"||a==="falso"||a==="false"||a==="0")?"Falso":answer;
    }
    const matched=options.find(option=>norm(option)===norm(answer));
    if(!matched)return null;
    return {id:makeId("examq"),type,question:String(question.question||question.prompt||"").trim(),options,correctAnswer:matched,explanation:String(question.explanation||""),points:Math.max(.5,Math.min(5,Number(question.points)||1))};
  }).filter(question=>question&&question.question.length>8);
}
function makeExamVariant(questions,letter){
  return {letter,questions:shuffleFeature(questions).map(question=>({...question,options:shuffleFeature(question.options)}))};
}
function currentExamOpportunity(){
 return featureState.exam?.opportunities?.[featureState.examOpportunity] || featureState.exam;
}

async function exportWordFromElement(elementId,fileName,documentTitle){
 const source=$f(elementId);
 if(!source||!source.innerHTML.trim())throw new Error("No hay contenido para exportar. Primero genera el documento.");
 const JSZip=await browserZip();
 let body=source.innerHTML;
 const styles=Array.from(document.querySelectorAll("style")).map(node=>node.textContent||"").join("\n");
 const css=styles+"\nbody{font-family:Arial,sans-serif;color:#111;background:#fff}table{border-collapse:collapse;width:100%;table-layout:fixed}td,th{vertical-align:top}img{max-width:100%;height:auto}.exam-paper{max-width:none!important;border:0!important;margin:0!important;padding:0!important}.exam-official-logo{width:285px;height:auto}.nemax-official-logo{display:block;width:285px;height:auto;margin:0 auto 10px}";
 const image=source.querySelector("img.exam-official-logo, img.nemax-official-logo");
 if(image){
   const originalSrc=image.getAttribute("src");
   const candidates=[image.currentSrc||image.src,new URL(originalSrc,document.baseURI).href,"https://raw.githubusercontent.com/angelmaltos03-alt/aula-inteligente-web/main/assets/insunte-torreon-header.jpg"].filter((url,index,all)=>url&&all.indexOf(url)===index);
   let blob=null,lastError=null;
   for(const url of candidates){
    try{
     const response=await fetch(url);
     if(!response.ok)throw new Error("HTTP "+response.status+" al cargar el logotipo.");
     const candidateBlob=await response.blob();
     if(!candidateBlob.type.startsWith("image/"))throw new Error("El recurso no es una imagen.");
     blob=candidateBlob;break;
    }catch(error){lastError=error;}
   }
   if(!blob)throw new Error("No se pudo cargar el logotipo institucional para Word. Verifica assets/insunte-torreon-header.jpg. "+(lastError?.message||""));
   const dataUrl=await new Promise((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error("No se pudo preparar el logotipo."));reader.readAsDataURL(blob);
   });
   body=body.replace(originalSrc,String(dataUrl));
  body=body.replace(image.getAttribute("src"),String(dataUrl));
 }
 const html='<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/1999/xhtml"><head><meta charset="utf-8"><title>'+escapeF(documentTitle)+'</title><style>'+css+'</style></head><body>'+body+'</body></html>';
 const zip=new JSZip();
 zip.file("[Content_Types].xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="html" ContentType="text/html"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
 zip.folder("_rels").file(".rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
 zip.folder("word").file("document.xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body><w:altChunk r:id="htmlChunk"/><w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720"/></w:sectPr></w:body></w:document>');
 zip.folder("word").folder("_rels").file("document.xml.rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="htmlChunk" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/aFChunk" Target="afchunk.html"/></Relationships>');
 zip.folder("word").file("afchunk.html",html);
 const blob=await zip.generateAsync({type:"blob",mimeType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});
 const url=URL.createObjectURL(blob),anchor=document.createElement("a");
 anchor.href=url;anchor.download=fileName;document.body.appendChild(anchor);anchor.click();anchor.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1500);
}

function renderExam(){
  if(!featureState.exam)return;
  const current=currentExamOpportunity();
  const variant=current?.variants?.[featureState.examVariant];
  if(!variant)return;
  $f("examWorkArea").hidden=false;
  $f("examVariantSelect").value=featureState.examVariant;
  if($f("examOpportunitySelect"))$f("examOpportunitySelect").value=featureState.examOpportunity;
  const opportunityLabel=featureState.examOpportunity==="first"?"Primera oportunidad":"Segunda oportunidad";
  $f("examTitle").textContent=current.title+" · "+opportunityLabel+" · Versión "+variant.letter;
  $f("examMeta").textContent=featureState.exam.subject+" · "+featureState.exam.topic+" · "+featureState.exam.duration+" · "+variant.questions.length+" reactivos";
  const meta=featureState.exam.metadata||{};
  const questionHtml=variant.questions.map((question,index)=>{
    const opts=question.options.map((option,oi)=>'<div class="exam-option">'+String.fromCharCode(65+oi)+') '+escapeF(option)+'</div>').join("");
    return '<div class="exam-question"><div class="exam-question-title">'+(index+1)+'. '+escapeF(question.question)+'</div><div class="exam-options">'+opts+'</div></div>';
  }).join("");
  const logo='<img class="exam-official-logo" src="assets/insunte-torreon-header.jpg" alt="Logotipos institucionales INSUNTE y Torreón">';
  const examType=(meta.examType||"EXAMEN ORDINARIO")+" – "+opportunityLabel.toUpperCase();
  const period=meta.period||"____________________________";
  const group=meta.group||"________________";
  const date=meta.date?new Date(meta.date+"T12:00:00").toLocaleDateString("es-MX"):"________________";
  $f("examPrintArea").innerHTML=
   '<div class="exam-paper">'+
    '<div class="exam-official-head">'+logo+
     '<div class="exam-institution">INSTITUTO UNIVERSITARIO DEL NORTE</div>'+
     '<div class="exam-division">DIVISIÓN DE INGENIERÍAS</div>'+
    '</div>'+
    '<div class="exam-identification">'+
     '<div><b>CARRERA:</b> '+escapeF(meta.career||"________________________")+'</div>'+
     '<div><b>ASIGNATURA:</b> '+escapeF(featureState.exam.subject)+'</div>'+
     '<div><b>EXAMEN TIPO:</b> '+escapeF(examType)+' <span class="exam-version">VERSIÓN '+variant.letter+'</span></div>'+
     '<div><b>DOCENTE:</b> '+escapeF(meta.teacher||"________________________")+'</div>'+
    '</div>'+
    '<div class="exam-student-line"><b>NOMBRE DEL ALUMNO (A)</b><span class="exam-fill"></span></div>'+
    '<div class="exam-data-line"><b>CUATRIMESTRE:</b> '+escapeF(period)+' <b>GRUPO/TURNO:</b> '+escapeF(group)+'</div>'+
    '<div class="exam-data-line"><b>FECHA:</b> '+escapeF(date)+' <b>Aciertos:</b> <span class="exam-fill exam-fill-short"></span> <b>Calificación:</b> <span class="exam-fill exam-fill-short"></span></div>'+
    '<div class="exam-rules"><b>INSTRUCCIONES:</b> Lee cuidadosamente cada reactivo y selecciona la respuesta correcta. Evita tachaduras y revisa tus respuestas antes de entregar.</div>'+
    '<div class="exam-question-list">'+questionHtml+'</div>'+
   '</div>';
  $f("examAnswerKey").innerHTML='<div class="feature-card">'+variant.questions.map((question,index)=>{const oi=question.options.findIndex(option=>norm(option)===norm(question.correctAnswer));const letter=oi>=0?String.fromCharCode(65+oi):"—";return '<div class="exam-key-item"><b>'+(index+1)+'. '+escapeF(question.question)+'</b><div><strong>Respuesta:</strong> '+escapeF(letter)+') '+escapeF(question.correctAnswer)+'</div><div><strong>Justificación:</strong> '+escapeF(question.explanation||"Sin justificación disponible.")+'</div><div><strong>Valor:</strong> '+Number(question.points||1)+' punto(s)</div></div>';}).join("")+'</div>';
  $f("examAttemptQuestions").innerHTML=variant.questions.map((question,index)=>
    '<div class="feature-question"><b>'+(index+1)+'. '+escapeF(question.question)+'</b><div class="muted">'+question.points+' punto(s)</div>'+question.options.map((option,oi)=>'<label style="display:flex;align-items:flex-start;gap:8px;padding:5px 0;font-weight:500"><input type="radio" name="exam_'+escapeF(question.id)+'" value="'+escapeF(option)+'"> '+String.fromCharCode(65+oi)+') '+escapeF(option)+'</label>').join("")+'</div>'
  ).join("");
  $f("examAttemptResult").innerHTML="";
}

function compactExamTopicText(value,maxChars=1800){
 const lines=String(value||"").split(/\r?\n|[;•]+/).map(line=>line.trim()).filter(Boolean);
 const unique=[...new Set(lines)];
 const kept=[];let used=0;
 for(const line of unique.slice(0,24)){
  const clean=line.slice(0,90);
  if(used+clean.length+1>maxChars)break;
  kept.push(clean);used+=clean.length+1;
 }
 return kept.join("\n").slice(0,maxChars);
}
function compactExamSyllabusContext(syllabus){
 if(!syllabus)return null;
 return {
  subject:String(syllabus.subject||"").slice(0,120),
  course_code:String(syllabus.course_code||"").slice(0,40),
  academic_level:String(syllabus.academic_level||"").slice(0,80),
  term:String(syllabus.term||"").slice(0,60),
  learning_purpose:String(syllabus.learning_purpose||"").slice(0,350)
 };
}
function examOutputTokenBudget(payload,questionCount){
 const promptChars=JSON.stringify(payload).length+FEATURE_EXAM_SYSTEM.length+160;
 const estimatedPromptTokens=Math.ceil(promptChars/2);
 const availableTokens=4096-estimatedPromptTokens-256;
 const fast=payload.generation_speed!=="detailed";
 const desiredTokens=fast?Math.min(1800,430+questionCount*68):Math.min(2200,550+questionCount*80);
 if(availableTokens<650){
  throw new Error("El temario sigue siendo demasiado extenso para la ventana de Qwen. Reduce o selecciona menos temas, o baja el número de preguntas.");
 }
 return Math.max(650,Math.min(desiredTokens,availableTokens));
}
function parseExamJsonResponse(raw){
 const cleaned=String(raw||"")
  .replace(/<think>[\s\S]*?<\/think>/gi,"")
  .replace(/\x60{3}(?:json)?/gi,"")
  .replace(/\uFEFF/g,"")
  .trim();
 const parseCandidate=value=>{
  try{return JSON.parse(value);}catch(_){}
  const repaired=value.replace(/,\s*([}\]])/g,"$1");
  try{return JSON.parse(repaired);}catch(_){return null;}
 };
 const candidates=[];
 const closing={"{":"}","[":"]"};
 for(let start=0;start<cleaned.length;start++){
  if(cleaned[start]!=="{"&&cleaned[start]!=="[")continue;
  const stack=[];
  let inString=false,escaped=false;
  for(let pos=start;pos<cleaned.length;pos++){
   const char=cleaned[pos];
   if(inString){
    if(escaped)escaped=false;
    else if(char==="\\")escaped=true;
    else if(char==='"')inString=false;
    continue;
   }
   if(char==='"'){inString=true;continue;}
   if(char==="{"||char==="["){stack.push(closing[char]);continue;}
   if(char==="}"||char==="]"){
    if(stack[stack.length-1]===char)stack.pop();
    else break;
    if(stack.length===0){
     const candidate=parseCandidate(cleaned.slice(start,pos+1));
     if(candidate!==null)candidates.push(candidate);
     break;
    }
   }
  }
  if(stack.length){
   const suffix=stack.slice().reverse().join("");
   const candidate=parseCandidate(cleaned.slice(start).trim()+suffix);
   if(candidate!==null)candidates.push(candidate);
  }
 }
 const isQuestion=item=>item&&typeof item==="object"&&!Array.isArray(item)&&
  typeof (item.question||item.prompt)==="string"&&(item.question||item.prompt).trim().length>8&&
  Array.isArray(item.options)&&item.options.length>=2&&
  String(item.correct_answer??item.answer??"").trim().length>0;
 const complete=candidates.find(item=>!Array.isArray(item)&&Array.isArray(item.questions)&&item.questions.length);
 if(complete)return complete;
 const arrayResult=candidates.find(item=>Array.isArray(item)&&item.some(isQuestion));
 if(arrayResult)return {title:"Examen ordinario",questions:arrayResult.filter(isQuestion)};
 const recovered=[];
 const seen=new Set();
 for(const candidate of candidates){
  if(isQuestion(candidate)){
   const key=String(candidate.question||candidate.prompt).trim().toLowerCase();
   if(!seen.has(key)){seen.add(key);recovered.push(candidate);}
  }
  if(candidate&&!Array.isArray(candidate)&&Array.isArray(candidate.questions)){
   for(const question of candidate.questions){
    if(isQuestion(question)){
     const key=String(question.question||question.prompt).trim().toLowerCase();
     if(!seen.has(key)){seen.add(key);recovered.push(question);}
    }
   }
  }
 }
 if(recovered.length)return {title:"Examen ordinario",questions:recovered};
 const empty=candidates.find(item=>!Array.isArray(item)&&Array.isArray(item.questions));
 if(empty)return empty;
 throw new Error("No se encontró un objeto JSON completo ni reactivos individuales recuperables. Qwen pudo cortar la respuesta antes de completar preguntas.");
}
async function requestLocalExamJson(payload,maxTokens){
 if(!localLLMEngine)throw new Error("Primero prepara el modelo Qwen3.5 en el Panel docente.");
 const messages=[
  {role:"system",content:FEATURE_EXAM_SYSTEM+" Responde inmediatamente, sin razonamiento visible ni análisis previo. Devuelve únicamente el objeto JSON solicitado."},
  {role:"user",content:JSON.stringify(payload)}
 ];
 const baseRequest={
  messages,temperature:0.1,top_p:0.85,max_tokens:maxTokens,
  stream:true,stream_options:{include_usage:true},
  extra_body:{enable_thinking:false}
 };
 const status=$f("examStatus");
 const runStream=async(useJsonMode)=>{
  const request=useJsonMode?{...baseRequest,response_format:{type:"json_object"}}:baseRequest;
  const chunks=await localLLMEngine.chat.completions.create(request);
  let raw="",lastPaint=0;
  for await(const chunk of chunks){
   const delta=chunk?.choices?.[0]?.delta?.content;
   if(typeof delta==="string"&&delta){
    raw+=delta;
    if(status&&(raw.length-lastPaint>=45||raw.length<45)){
     status.textContent="Qwen está generando el examen · "+raw.length+" caracteres recibidos...";
     lastPaint=raw.length;
    }
   }
  }
  if(!raw.trim())throw new Error("Qwen terminó la generación sin devolver texto. Comprueba que el modelo siga preparado e inténtalo otra vez.");
  try{return parseExamJsonResponse(raw);}
  catch(error){throw new Error("Qwen terminó, pero no se pudo recuperar un examen JSON válido: "+describeLocalLLMError(error)+" · Recibidos: "+raw.length+" caracteres. Fragmento final: "+raw.slice(-180).replace(/\\s+/g," "));}
 };
 try{
  if(status)status.textContent="Iniciando generación en GPU · razonamiento interno desactivado...";
  try{
   return await runStream(true);
  }catch(error){
   const message=describeLocalLLMError(error);
   if(!/GrammarMatcherInitError|grammar matcher|Cannot pass non-string|response format/i.test(message))throw error;
   if(status)status.textContent="Reintentando transmisión sin formato JSON restringido...";
   console.warn("Qwen no pudo inicializar el formato JSON restringido; se reintenta con validación JSON local.",error);
   return await runStream(false);
  }
 }catch(error){
  throw new Error("Falló la generación del examen con Qwen local: "+describeLocalLLMError(error));
 }
}
async function requestExamJsonWithFallback(payload,questionCount){
 const base=payload.course_context||{};
 const attempts=[
  payload,
  {...payload,topics:compactExamTopicText(payload.topics,1050),course_context:{...base,learning_purpose:String(base.learning_purpose||"").slice(0,180)}},
  {...payload,topics:compactExamTopicText(payload.topics,550),course_context:{subject:String(base.subject||"").slice(0,80),course_code:String(base.course_code||"").slice(0,30),term:String(base.term||"").slice(0,45)}},
  {...payload,topics:compactExamTopicText(payload.topics,300),course_context:null}
 ];
 let lastError=null;
 for(let index=0;index<attempts.length;index++){
  try{
   if(index>0)$("examStatus").textContent="Ajustando el contexto del temario para la ventana de Qwen (intento "+(index+1)+"/"+attempts.length+")...";
   const maxTokens=examOutputTokenBudget(attempts[index],questionCount);
   return await requestLocalExamJson(attempts[index],maxTokens);
  }catch(error){
   lastError=error;
   const message=describeLocalLLMError(error);
   if(!/ContextWindowSizeExceededError|Prompt tokens exceed context window|context window size/i.test(message))throw error;
  }
 }
 throw new Error("Qwen rechazó incluso el contexto reducido. Recarga la aplicación y vuelve a preparar el modelo local. Detalle: "+describeLocalLLMError(lastError));
}
bind("generateExam","click",async()=>{
  try{ensureModel();}catch(error){return alert(error.message);}
  const subject=$f("examSubject").value.trim();
  const selectedPartial=Number($f("examPartial")?.value||0);
  const selectedSyllabusTopics=syllabusTopicsFor(selectedPartial);
  const uploadedCourseSyllabus=courseSyllabusContext("exam",selectedPartial);
  const uploadedCourseTopics=uploadedCourseSyllabus?.selected_topics||[];
  const typedTopics=$f("examTopic").value.trim();
  const topic=typedTopics||uploadedCourseTopics.map(item=>item.unit_number+". "+item.unit+" — "+item.title).join("\n")||selectedSyllabusTopics.map(item=>item.title).join("\n");
  if(!subject||!topic)return alert("Escribe los temas o cárgalos desde la dosificación aprobada.");
  const button=$f("generateExam");button.disabled=true;
  $f("examStatus").textContent="Preparando el examen · Qwen 3.5 en modo rápido, sin razonamiento interno...";
  try{
    const requestedType=$f("examType").value;
    const count=Number($f("examCount").value)||8;
    const mode=$f("examOpportunityMode")?.value||"first";
    const speedMode=$f("examSpeed")?.value||"fast";
    const opportunityNames=mode==="both"?["first","second"]:[mode];
    const topicForPrompt=compactExamTopicText(topic);
    const syllabusForPrompt=compactExamSyllabusContext(uploadedCourseSyllabus);
    const previousExam=featureState.exam&&norm(featureState.exam.subject)===norm(subject)&&norm(featureState.exam.topic)===norm(topic)?featureState.exam:null;
    const opportunities=mode==="second"&&previousExam?.opportunities?.first
      ?{first:previousExam.opportunities.first}:{};
    let firstQuestions=opportunities.first?.questions||[];
    const shared={
      subject,topics:topicForPrompt,
      course_context:syllabusForPrompt,
      difficulty:$f("examDifficulty").value,question_count:count,
      generation_speed:speedMode,
      question_type:requestedType==="multiple"?"Opción múltiple (cuatro opciones)":requestedType==="truefalse"?"Verdadero o falso":"Mezcla equilibrada de opción múltiple y verdadero/falso",
      rules:speedMode==="fast"
        ?["Distribuye los reactivos entre los temas indicados.","Pregunta directa y clara, máximo 22 palabras.","Cuatro opciones breves y plausibles; una sola correcta.","Explicación de máximo 12 palabras. No agregues introducciones ni comentarios."]
        :["Distribuye las preguntas entre los temas proporcionados.","Una sola respuesta correcta por reactivo; distractores plausibles.","No uses preguntas de opinión ni contenidos ajenos al temario.","Incluye una explicación breve de la respuesta correcta."],
      output_schema:{title:"",questions:[{type:"multiple_choice o true_false",question:"",options:["","","",""],correct_answer:"",explanation:"breve",points:1}]}
    };
    for(const opportunity of opportunityNames){
      const label=opportunity==="first"?"PRIMERA OPORTUNIDAD":"SEGUNDA OPORTUNIDAD";
      $f("examStatus").textContent="Generando "+label.toLowerCase()+"...";
      const payload={
        ...shared,
        exam_type:"Examen ordinario · "+label,
        instructions:(opportunity==="second"
          ?"Crea una evaluación equivalente en cobertura, nivel, extensión y dificultad a la primera oportunidad, pero con reactivos, casos, datos y distractores diferentes. No reutilices ni parafrasees preguntas de la primera oportunidad."
          :"Crea la primera oportunidad del examen ordinario, con reactivos originales y cobertura equilibrada del temario.")
          +(speedMode==="fast"?" Mantén preguntas y opciones concisas; explica cada respuesta en una sola frase de máximo 12 palabras.":""),
        ...(opportunity==="second"&&firstQuestions.length?{questions_to_avoid:firstQuestions.slice(0,8).map(q=>String(q.question||"").slice(0,65))}:{})
      };
      const response=await requestExamJsonWithFallback(payload,count);
      let questions=cleanExamQuestions(response.questions,requestedType);
      if(opportunity==="second"&&firstQuestions.length){
        const firstSet=new Set(firstQuestions.map(question=>norm(question.question)));
        questions=questions.filter(question=>!firstSet.has(norm(question.question)));
      }
      questions=questions.slice(0,count);
      if(questions.length<Math.max(3,Math.ceil(count*.65)))throw new Error(label+" produjo solo "+questions.length+" preguntas válidas. Reduce la cantidad o vuelve a intentar.");
      if(opportunity==="first")firstQuestions=questions;
      opportunities[opportunity]={
        title:String(response.title||"Examen ordinario · "+label),
        questions,coverage:asArray(response.coverage),
        variants:{A:makeExamVariant(questions,"A"),B:makeExamVariant(questions,"B")}
      };
    }
    featureState.exam={
      title:"Examen ordinario",subject,topic,duration:$f("examDuration").value,opportunities,
      metadata:{
        career:$f("examCareer").value.trim()||"INGENIERÍA",
        examType:$f("examTypeLabel").value.trim()||"EXAMEN ORDINARIO",
        teacher:$f("examTeacher").value.trim()||"ING. JOSE ANGEL SIFUENTES MALTOS",
        term:ACADEMIC_TERM_LABELS[$f("examTerm").value]||"",group:[$f("examGroup").value.trim(),selectedOptionText("examShift")].filter(Boolean).join(" / ")||"MIXTO",
        period:$f("examPeriod").value.trim(),date:$f("examDate").value
      }
    };
    featureState.examOpportunity=opportunityNames.includes("first")?"first":"second";
    featureState.examVariant="A";
    renderExam();
    if($f("examOpportunitySelect"))$f("examOpportunitySelect").disabled=!(opportunities.first&&opportunities.second);
    $f("examStatus").textContent=(opportunities.first?"Primera oportunidad: "+opportunities.first.questions.length+" reactivos. ":"")+(opportunities.second?"Segunda oportunidad: "+opportunities.second.questions.length+" reactivos. ":"")+(opportunities.first&&!opportunities.second?"La segunda puede generarse después sin repetir estos reactivos. ":"")+"Cada oportunidad cuenta con versiones A y B.";
  }catch(error){$f("examStatus").textContent="No se pudo crear el examen: "+describeLocalLLMError(error);}
  finally{button.disabled=false;}
});

bind("examVariantSelect","change",event=>{featureState.examVariant=event.target.value;renderExam();});
bind("examOpportunitySelect","change",event=>{featureState.examOpportunity=event.target.value;renderExam();});
bind("printExam","click",()=>{if(!featureState.exam)return;window.print();});
bind("exportExamWord","click",async()=>{
 if(!featureState.exam)return alert("Primero crea un examen.");
 const current=currentExamOpportunity(),variant=current?.variants?.[featureState.examVariant];
 if(!variant)return alert("No hay una versión disponible para exportar.");
 const button=$f("exportExamWord");button.disabled=true;
 try{
  const suffix=featureState.examOpportunity==="first"?"Primera":"Segunda";
  await exportWordFromElement("examPrintArea","Examen_"+suffix+"_Version_"+variant.letter+".docx","Examen "+suffix+" versión "+variant.letter);
 }catch(error){alert("No se pudo exportar el examen: "+error.message);}
 finally{button.disabled=false;}
});
 bind("exportExamKeyWord","click",async()=>{
  if(!featureState.exam)return alert("Primero crea un examen.");
  const current=currentExamOpportunity(),variant=current?.variants?.[featureState.examVariant];
  if(!variant)return alert("No hay clave para esta versión.");
  const button=$f("exportExamKeyWord");button.disabled=true;
  try{
   const opportunity=featureState.examOpportunity==="first"?"Primera":"Segunda",meta=featureState.exam.metadata||{};
   const date=meta.date?new Date(meta.date+"T12:00:00").toLocaleDateString("es-MX"):"No especificada";
   const rows=variant.questions.map((question,index)=>{
    const oi=question.options.findIndex(option=>norm(option)===norm(question.correctAnswer));
    const letter=oi>=0?String.fromCharCode(65+oi):"—";
    return '<div class="exam-key-item"><b>'+(index+1)+'. '+escapeF(question.question)+'</b><div><strong>Respuesta correcta:</strong> '+escapeF(letter)+') '+escapeF(question.correctAnswer)+'</div><div><strong>Justificación:</strong> '+escapeF(question.explanation||"Sin justificación disponible.")+'</div><div><strong>Valor:</strong> '+Number(question.points||1)+' punto(s)</div></div>';
   }).join("");
   const logo='<img class="exam-official-logo" src="assets/insunte-torreon-header.jpg" alt="Logotipos institucionales INSUNTE y Torreón">';
   $f("examKeyWordArea").innerHTML='<div class="exam-paper exam-key-paper"><div class="exam-official-head">'+logo+'<div class="exam-institution">INSTITUTO UNIVERSITARIO DEL NORTE</div><div class="exam-division">DIVISIÓN DE INGENIERÍAS</div></div><div class="exam-key-heading"><b>CLAVE DE RESPUESTAS · USO EXCLUSIVO DEL DOCENTE</b><div>'+escapeF(opportunity)+' oportunidad · Versión '+escapeF(variant.letter)+'</div></div><div><b>CARRERA:</b> '+escapeF(meta.career||"")+' &nbsp; <b>ASIGNATURA:</b> '+escapeF(featureState.exam.subject)+'</div><div><b>EXAMEN:</b> '+escapeF(meta.examType||"EXAMEN ORDINARIO")+' &nbsp; <b>DOCENTE:</b> '+escapeF(meta.teacher||"")+'</div><div><b>CUATRIMESTRE:</b> '+escapeF(meta.term||"")+' &nbsp; <b>GRUPO/TURNO:</b> '+escapeF(meta.group||"")+' &nbsp; <b>FECHA:</b> '+escapeF(date)+'</div>'+rows+'</div>';
   await exportWordFromElement("examKeyWordArea","Clave_Respuestas_"+featureState.examOpportunity+"_Version_"+variant.letter+".docx","Clave de respuestas "+opportunity+" versión "+variant.letter);
  }catch(error){alert("No se pudo exportar la clave: "+error.message);}
  finally{button.disabled=false;}
 });
bind("gradeExamAttempt","click",()=>{
  if(!featureState.exam)return;
  const student=$f("examStudentName").value.trim();
  if(!student)return alert("Escribe el nombre del estudiante.");
  const current=currentExamOpportunity();
  const variant=current?.variants?.[featureState.examVariant];
  if(!variant)return alert("La oportunidad seleccionada no tiene reactivos.");
  let earned=0,total=0,answered=0;const review=[];
  variant.questions.forEach((question,index)=>{
    total+=question.points;
    const selected=document.querySelector('input[name="exam_'+CSS.escape(question.id)+'"]:checked');
    if(!selected){review.push({question:index+1,status:"Sin responder"});return;}
    answered++;
    const correct=norm(selected.value)===norm(question.correctAnswer);
    if(correct)earned+=question.points;
    review.push({question:index+1,status:correct?"Correcta":"Incorrecta",points:correct?question.points:0});
  });
  const percent=total?Math.round(earned/total*1000)/10:0;
  featureState.attempts.push({student,opportunity:featureState.examOpportunity,variant:featureState.examVariant,earned,total,percent,answered,questions:variant.questions.length,date:new Date().toISOString()});
  $f("examAttemptResult").innerHTML='<div class="feature-card '+(percent>=70?"feature-good":"feature-warn")+'"><div class="feature-stat">'+earned.toFixed(1)+' / '+total.toFixed(1)+' puntos · '+percent.toFixed(1)+'%</div><p>'+answered+' de '+variant.questions.length+' reactivos respondidos.</p><div class="muted">'+review.map(item=>"Pregunta "+item.question+": "+item.status).join(" · ")+'</div><p class="muted">Convocatoria: '+(featureState.examOpportunity==="first"?"Primera":"Segunda")+' oportunidad. Revisa cualquier pregunta que el estudiante impugne.</p></div>';
});

bind("exportExamAttempts","click",()=>{
  if(!featureState.attempts.length)return alert("Todavía no hay intentos calificados.");
  csv("resultados_examen.csv",[["Alumno","Oportunidad","Versión","Puntos obtenidos","Puntos posibles","Porcentaje","Respondidas","Total reactivos","Fecha"],...featureState.attempts.map(item=>[item.student,item.opportunity==="second"?"Segunda":"Primera",item.variant,item.earned,item.total,item.percent,item.answered,item.questions,item.date])]);
});
bind("exportExamKey","click",()=>{
  if(!featureState.exam)return alert("Primero crea un examen.");
  const variant=currentExamOpportunity()?.variants?.[featureState.examVariant];
  if(!variant)return alert("No hay reactivos para la oportunidad seleccionada.");
  csv("clave_examen_"+featureState.examOpportunity+"_"+variant.letter+".csv",[["Reactivo","Pregunta","Respuesta correcta","Explicación","Puntos"],...variant.questions.map((item,index)=>[index+1,item.question,item.correctAnswer,item.explanation,item.points])]);
});

function renderEvidenceBank(){
  updateSelect("bankSourceFile",'<option value="">Selecciona una entrega revisada</option>'+getEvidenceFiles().map(entry=>'<option value="'+entry.index+'">'+escapeF(entry.student.name)+' · '+escapeF(entry.item.file.name)+'</option>').join(""));
  $f("bankCount").textContent=evidenceBank.length;
  const list=$f("evidenceBankList");
  if(!evidenceBank.length){list.innerHTML='<div class="feature-empty">El banco todavía está vacío. Guarda un trabajo evaluado y validado por ti.</div>';return;}
  list.innerHTML=evidenceBank.map((sample,index)=>{
    const criteria=asArray(sample.criteria).map(item=>'<li>'+escapeF(item.name)+': '+Number(item.points||0).toFixed(1)+'/'+Number(item.maxPoints||0).toFixed(1)+' pts</li>').join("");
    return '<div class="feature-card"><div class="row"><div class="grow"><b>'+escapeF(sample.title)+'</b><div class="muted">'+escapeF(sample.subject)+' · '+escapeF(sample.level)+' · '+new Date(sample.savedAt).toLocaleDateString("es-MX")+'</div></div><button class="danger" data-bank-delete="'+index+'">Eliminar</button></div><p>'+escapeF(sample.teacherNote||"Sin nota del docente.")+'</p><details><summary>Ver criterios y contenido del ejemplo</summary><ul>'+criteria+'</ul><div class="feature-quote">'+escapeF(sample.text||"")+'</div></details></div>';
  }).join("");
  list.querySelectorAll("[data-bank-delete]").forEach(button=>button.addEventListener("click",()=>{
    const index=Number(button.dataset.bankDelete);
    if(confirm("¿Eliminar este ejemplo del banco?")){evidenceBank.splice(index,1);renderEvidenceBank();}
  }));
}
bind("saveEvidenceSample","click",async()=>{
  const selected=$f("bankSourceFile").value;
  if(selected==="")return alert("Selecciona un trabajo evaluado.");
  const entry=getEvidenceFiles().find(item=>String(item.index)===String(selected));
  if(!entry)return alert("La entrega seleccionada ya no está disponible.");
  const student=entry.student,result=currentPartialResult(entry.student);
  const button=$f("saveEvidenceSample");button.disabled=true;$f("bankSaveStatus").textContent="Preparando el ejemplo...";
  try{
    let textValue=entry.item.analysisText||(await extractTextInBrowser(entry.item.file)).trim();
    entry.item.analysisText=textValue;
    if($f("bankAnonymize").checked&&student.name)textValue=textValue.split(student.name).join("[ALUMNO]");
    const record={
      id:makeId("evidence"),title:db.activity.title||"Trabajo de referencia",subject:db.activity.subject||"",
      level:$f("bankLevel").value,teacherNote:$f("bankTeacherNote").value.trim(),
      rubric:db.activity.rubric.map(item=>({name:item.name,maxPoints:Number(item.originalPoints??item.points)||0})),
      criteria:(result.criterionScores||[]).map(item=>({
        name:item.name,points:Number(item.originalEarnedPoints??item.points)||0,
        maxPoints:Number(item.originalMaxPoints??item.maxPoints)||0,
        sourceExcerpt:item.verifiedEvidence?.[0]?.source_excerpt||item.evidenceExcerpt||"",
        evidence:item.evidence||""
      })),
      text:String(textValue).slice(0,50000),truncated:String(textValue).length>50000,
      savedAt:new Date().toISOString(),anonymized:!!$f("bankAnonymize").checked
    };
    evidenceBank.push(record);
    $f("bankTeacherNote").value="";
    $f("bankSaveStatus").textContent="Ejemplo guardado en memoria. El nivel fue asignado por ti.";
    renderEvidenceBank();
  }catch(error){$f("bankSaveStatus").textContent="No se pudo guardar: "+error.message;}
  finally{button.disabled=false;}
});
bind("exportEvidenceBank","click",()=>{
  if(!evidenceBank.length)return alert("El banco está vacío.");
  downloadText("aula_banco_evidencias.json",JSON.stringify({format:"AULA-EVIDENCE-BANK-V1",exportedAt:new Date().toISOString(),items:evidenceBank},null,2),"application/json");
});
bind("importEvidenceBank","change",async event=>{
  const file=event.target.files?.[0];event.target.value="";
  if(!file)return;
  if(file.size>20*1024*1024)return alert("El respaldo supera 20 MB.");
  try{
    const parsed=JSON.parse(await file.text());
    const imported=Array.isArray(parsed)?parsed:parsed.items;
    if(!Array.isArray(imported))throw new Error("El archivo no contiene un banco compatible.");
    const clean=imported.filter(item=>item&&typeof item.text==="string"&&Array.isArray(item.criteria)).slice(0,500);
    if(!clean.length)throw new Error("No hay ejemplos válidos en el archivo.");
    const existing=new Set(evidenceBank.map(item=>item.id));
    clean.forEach(item=>{if(!existing.has(item.id))evidenceBank.push(item);});
    renderEvidenceBank();
    alert("Se importaron "+clean.length+" ejemplos válidos. Revisa los datos antes de usarlos para calibración.");
  }catch(error){alert("No se pudo importar el banco: "+error.message);}
});
renderSimilarityAvailability();
renderVerifiedEvidence();
renderTutorSelectors();
renderEvidenceBank();
})();