(function(){
"use strict";
const nav=document.querySelector(".tabs");
const main=document.querySelector("main");
if(!nav||!main||document.getElementById("syllabus"))return;
nav.insertAdjacentHTML("afterbegin",'<button class="tab" data-tab="syllabus">0 · Temario y dosificación</button>');
main.insertAdjacentHTML("beforeend",
 '<section id="syllabus" class="panel"><div class="card">'+
 '<h1>Temario y dosificación del cuatrimestre</h1><p class="sub">Sube el temario, una antología o una planeación, o pega el texto. AULA identificará los temas y propondrá su distribución entre los tres parciales.</p>'+
 '<div class="notice">Acepta PDF (también escaneado), Word .docx, Excel .xlsx/.xls/.csv, TXT, Markdown, PowerPoint y texto pegado. Todo se procesa en este navegador. El Word antiguo .doc debe convertirse a .docx.</div>'+
 '<div class="fields"><div class="field"><label for="syllabusSubject">Asignatura</label><input id="syllabusSubject" placeholder="Ej. Desarrollo Organizacional"></div>'+
 '<div class="field"><label for="syllabusLevel">Carrera / cuatrimestre</label><input id="syllabusLevel" placeholder="Ej. Ingeniería, cuarto cuatrimestre"></div>'+
 '<div class="field wide"><label for="syllabusFile">Archivo del temario / antología / planeación</label><input id="syllabusFile" type="file" accept=".pdf,.docx,.xlsx,.xls,.csv,.txt,.md,.pptx"></div>'+
 '<div class="field wide"><label for="syllabusText">O pega aquí el contenido</label><textarea id="syllabusText" rows="7" placeholder="Pega unidades, temas, subtemas, objetivos, resultados de aprendizaje o una dosificación..."></textarea></div></div>'+
 '<div class="feature-button-row"><button class="primary" id="analyzeSyllabus">Analizar temario y proponer dosificación</button><button class="secondary" id="clearSyllabus">Limpiar</button></div>'+
 '<p class="muted" id="syllabusStatus">Distribución inicial sugerida: primer parcial S1–S3, segundo S4–S7 y tercero S8–S11. Podrás mover temas antes de aprobarla.</p>'+
 '<div id="syllabusOverview"></div><div id="syllabusPlan"></div>'+
 '<div class="feature-button-row" id="syllabusApprovalActions" hidden><button class="primary" id="approveSyllabus">Aprobar dosificación</button><button class="secondary" id="exportSyllabusPlan">Exportar dosificación CSV</button></div>'+
 '</div></section>');
const style=document.createElement("style");
style.textContent=".syllabus-topic{border:1px solid #e1e8f5;background:#f8faff;border-radius:12px;padding:13px;margin:10px 0}.syllabus-source{background:#fff;border:1px solid #e4e9f2;padding:9px;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px}.syllabus-partial-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}";
document.head.appendChild(style);
const $=id=>document.getElementById(id);
const normalize=value=>String(value||"").toLocaleLowerCase("es-MX").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
const escape=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const arr=value=>Array.isArray(value)?value:[];
const ids=[{id:1,label:"Primer parcial",sessions:"S1–S3"},{id:2,label:"Segundo parcial",sessions:"S4–S7"},{id:3,label:"Tercer parcial",sessions:"S8–S11"}];
let plan=null;
const ready=()=>typeof localLLMEngine!=="undefined"&&!!localLLMEngine;
async function readFile(file){
 if(!file)throw new Error("Selecciona un archivo.");
 if(file.size>20*1024*1024)throw new Error("El archivo supera el límite de 20 MB.");
 const ext=(file.name.split(".").pop()||"").toLowerCase();
 if(["xlsx","xls","xlsm","csv"].includes(ext)){
  const XLSX=await loadBrowserLibrary("XLSX","https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js");
  const workbook=XLSX.read(await file.arrayBuffer(),{type:"array",cellDates:true});
  const sheets=[];
  workbook.SheetNames.forEach(name=>{
   const rows=XLSX.utils.sheet_to_json(workbook.Sheets[name],{header:1,raw:false,defval:""});
   const lines=rows.slice(0,2500).map(row=>row.map(cell=>String(cell??"").replace(/\s+/g," ").trim()).filter(Boolean).join(" | ")).filter(Boolean);
   if(lines.length)sheets.push("HOJA: "+name+"\n"+lines.join("\n"));
  });
  const text=sheets.join("\n\n").trim();
  if(text.length<10)throw new Error("El Excel no contiene celdas con texto o datos legibles.");
  return text;
 }
 if(ext==="doc")throw new Error("El Word antiguo .doc debe convertirse a .docx.");
 const text=await extractTextInBrowser(file);
 if(!String(text||"").trim())throw new Error("No se pudo extraer texto del documento.");
 return String(text).trim();
}
function sampleSource(source,maxChars=15000){
 const text=String(source||"").trim();
 if(text.length<=maxChars)return text;
 const pieces=[];
 for(let start=0;start<text.length;start+=1000)pieces.push(text.slice(start,start+1000));
 const selectedIndices=new Set();
 [0,1,2,3,4].forEach(index=>selectedIndices.add(index));
 for(let index=1;index<=9;index++)selectedIndices.add(Math.round((pieces.length-1)*index/10));
 [pieces.length-5,pieces.length-4,pieces.length-3,pieces.length-2,pieces.length-1].forEach(index=>{if(index>=0)selectedIndices.add(index);});
 const selected=[...selectedIndices].sort((a,b)=>a-b).map(index=>pieces[index]).filter(Boolean);
 let result=selected.join("\n\n");
 if(result.length>maxChars)result=result.slice(0,maxChars);
 return result+"\n\n[Fragmentos distribuidos a lo largo del material por límite de contexto; revisar fuente completa para confirmar la dosificación.]";
}
function selectedTopics(partial=0){
 if(!plan?.approved)return [];
 return plan.topics.filter(topic=>topic.selected&&(Number(partial)===0||topic.partial===Number(partial)));
}
function selectedTopicsRaw(partial=0){
 if(!plan)return [];
 return plan.topics.filter(topic=>topic.selected&&(Number(partial)===0||topic.partial===Number(partial)));
}
function render(){
 if(!plan){$("syllabusOverview").innerHTML="";$("syllabusPlan").innerHTML="";$("syllabusApprovalActions").hidden=true;return;}
 const counts=ids.map(partial=>selectedTopicsRaw(partial.id).length);
 $("syllabusOverview").innerHTML='<div class="feature-card feature-good"><div class="row"><div class="grow"><b>'+escape(plan.courseTitle||plan.subject||"Temario analizado")+'</b><div class="muted">'+escape(plan.sourceName||"Texto pegado")+' · '+escape(plan.scope||"")+'</div></div><span class="pill">'+(plan.approved?"Dosificación aprobada":"Pendiente de aprobación")+'</span></div><p>'+escape(plan.overview||"")+'</p><div class="feature-tags">'+counts.map((count,i)=>'<span class="pill">'+ids[i].label+": "+count+" temas</span>").join("")+'</div>'+(plan.learningOutcomes.length?'<b>Resultados de aprendizaje identificados</b><ul>'+plan.learningOutcomes.map(item=>'<li>'+escape(item)+'</li>').join("")+'</ul>':"")+(plan.planningNotes.length?'<b>Recomendaciones de dosificación</b><ul>'+plan.planningNotes.map(item=>'<li>'+escape(item)+'</li>').join("")+'</ul>':"")+'</div>';
 $("syllabusPlan").innerHTML=ids.map(partial=>{
  const topics=plan.topics.filter(topic=>topic.partial===partial.id);
  const topicHtml=topics.map(topic=>
   '<div class="syllabus-topic"><div class="row"><label class="grow" style="display:flex;align-items:flex-start;gap:8px"><input type="checkbox" data-topic-check="'+escape(topic.id)+'" '+(topic.selected?"checked":"")+'> <span><b>'+escape(topic.title)+'</b><div class="muted">'+escape(topic.purpose||"Tema extraído del material")+'</div></span></label><span class="pill">'+(topic.evidenceVerified?"Fuente localizada":"Verificar fuente")+'</span></div>'+
   (topic.subtopics.length?'<div class="muted">Subtemas: '+escape(topic.subtopics.join(" · "))+'</div>':"")+
   (topic.sessions?'<div class="muted">Sesiones propuestas: '+escape(topic.sessions)+'</div>':"")+
   (topic.evidence?'<details><summary>Ver fragmento de origen</summary><div class="syllabus-source">'+escape(topic.evidence)+'</div></details>':"")+
   '<div class="field"><label>Mover a otro parcial</label><select data-topic-partial="'+escape(topic.id)+'">'+ids.map(p=>'<option value="'+p.id+'" '+(p.id===topic.partial?"selected":"")+'>'+p.label+'</option>').join("")+'</select></div></div>'
  ).join("")||'<div class="feature-empty">Sin temas asignados a este parcial.</div>';
  return '<div class="card"><div class="syllabus-partial-head"><div><h2>'+partial.label+'</h2><div class="muted">Distribución inicial: '+partial.sessions+'</div></div><span class="pill">'+topics.filter(topic=>topic.selected).length+' seleccionados / '+topics.length+' propuestos</span></div>'+topicHtml+'</div>';
 }).join("");
 $("syllabusApprovalActions").hidden=!plan.topics.length;
 document.querySelectorAll("[data-topic-check]").forEach(input=>input.addEventListener("change",()=>{
  const topic=plan.topics.find(item=>item.id===input.dataset.topicCheck);if(topic){topic.selected=input.checked;plan.approved=false;render();}
 }));
 document.querySelectorAll("[data-topic-partial]").forEach(input=>input.addEventListener("change",()=>{
  const topic=plan.topics.find(item=>item.id===input.dataset.topicPartial);if(topic){topic.partial=Number(input.value);plan.approved=false;render();}
 }));
}
async function analyze(source,sourceName){
 if(!ready())throw new Error("Primero prepara Qwen3.5 en el Panel docente.");
 const subject=$("syllabusSubject").value.trim(),level=$("syllabusLevel").value.trim(),excerpt=sampleSource(source);
 const payload={
  task:"Analiza el material y propone dosificación para tres parciales de un cuatrimestre. Extrae solo temas y subtemas presentes en la fuente. Distribuye considerando secuencia, extensión, dificultad y dependencias. Usa como distribución inicial primer parcial S1-S3, segundo S4-S7 y tercero S8-S11. Si la fuente ya contiene secuencia o distribución institucional, respétala y explica tu recomendación.",
  subject:subject||"Asignatura por identificar",academic_level:level||"No especificado",source_excerpt:excerpt,
  output_schema:{course_title:"",scope:"",overview:"",learning_outcomes:[""],planning_notes:[""],partials:[
   {partial:1,purpose:"",topics:[{title:"",subtopics:[""],purpose:"",suggestedSessions:"",sourceEvidence:""}]},
   {partial:2,purpose:"",topics:[{title:"",subtopics:[""],purpose:"",suggestedSessions:"",sourceEvidence:""}]},
   {partial:3,purpose:"",topics:[{title:"",subtopics:[""],purpose:"",suggestedSessions:"",sourceEvidence:""}]}
  ]}
 };
 const system="Eres coordinador académico universitario. Trabaja únicamente con el temario, antología o planeación proporcionados. Distingue contenido explícito de recomendación pedagógica. No inventes temas, unidades, competencias, fechas ni contenidos. Cada tema debe incluir una cita corta de evidencia textual localizable en la fuente. Distribuye los temas de forma equilibrada y secuencial. Devuelve únicamente JSON válido.";
 const result=await requestLocalLLMJson(payload,1800,system);
 const topics=[];
 arr(result.partials).forEach((partial,index)=>{
  const p=Math.max(1,Math.min(3,Number(partial.partial)||index+1));
  arr(partial.topics).forEach(item=>{
   const title=String(item.title||item.topic||"").trim();if(!title)return;
   const evidence=String(item.sourceEvidence||item.source_evidence||"").trim();
   topics.push({id:"topic-"+Date.now()+"-"+Math.random().toString(36).slice(2),title,subtopics:arr(item.subtopics).map(String),purpose:String(item.purpose||""),sessions:String(item.suggestedSessions||item.suggested_sessions||""),evidence,evidenceVerified:evidence.length>=12&&normalize(source).includes(normalize(evidence)),partial:p,selected:true});
  });
 });
 if(!topics.length)throw new Error("No se identificaron temas. Intenta pegar el índice o el apartado de contenidos.");
 plan={courseTitle:String(result.course_title||subject||"Temario analizado"),subject,level,sourceName,sourceText:String(source),sourceExcerpt:excerpt,scope:String(result.scope||""),overview:String(result.overview||""),learningOutcomes:arr(result.learning_outcomes).map(String),planningNotes:arr(result.planning_notes).map(String),topics,approved:false};
 render();
}
$("analyzeSyllabus").addEventListener("click",async()=>{
 const file=$("syllabusFile").files?.[0],pasted=$("syllabusText").value.trim();
 if(!file&&!pasted)return alert("Sube un archivo o pega el texto del temario.");
 const button=$("analyzeSyllabus");button.disabled=true;
 try{
  $("syllabusStatus").textContent="Extrayendo contenido del material...";
  let source="",sourceName="Texto pegado";
  if(file){source=await readFile(file);sourceName=file.name;}
  if(pasted)source=(source?source+"\n\n":"")+pasted;
  $("syllabusStatus").textContent="Analizando unidades, subtemas y secuencia con Qwen3.5...";
  await analyze(source,sourceName);
  $("syllabusStatus").textContent="Propuesta lista. Revisa los temas, cámbialos de parcial y aprueba la dosificación.";
 }catch(error){$("syllabusStatus").textContent="No se pudo analizar: "+error.message;}
 finally{button.disabled=false;}
});
$("clearSyllabus").addEventListener("click",()=>{
 plan=null;$("syllabusFile").value="";$("syllabusText").value="";
 $("syllabusStatus").textContent="Carga o pega un temario para comenzar.";render();
});
$("approveSyllabus").addEventListener("click",()=>{
 if(!plan)return;
 if(ids.some(partial=>selectedTopicsRaw(partial.id).length===0))return alert("Cada parcial debe tener por lo menos un tema seleccionado.");
 if(plan.topics.some(topic=>topic.selected&&!topic.evidenceVerified)&&!confirm("Algunas citas de origen no se pudieron validar automáticamente. ¿Ya revisaste esas propuestas y deseas aprobarlas?"))return;
 plan.approved=true;render();$("syllabusStatus").textContent="Dosificación aprobada. Ya puedes cargar temas en el generador de actividades y exámenes.";
});
$("exportSyllabusPlan").addEventListener("click",()=>{
 if(!plan)return;
 const rows=[["Asignatura","Parcial","Sesiones","Tema","Subtemas","Propósito","Evidencia","Seleccionado"]];
 plan.topics.forEach(topic=>rows.push([plan.subject,ids[topic.partial-1].label,ids[topic.partial-1].sessions,topic.title,topic.subtopics.join("; "),topic.purpose,topic.evidence,topic.selected?"Sí":"No"]));
 if(typeof csv==="function")csv("dosificacion_temario.csv",rows);
});
window.AULA_SYLLABUS={
 get approved(){return !!plan?.approved;},
 getTopics(partial=0){return selectedTopics(Number(partial)).map(topic=>({title:topic.title,subtopics:topic.subtopics,purpose:topic.purpose,evidence:topic.evidence,sourceVerified:topic.evidenceVerified,partial:topic.partial}));},
 getSourceExcerpt(){return plan?.sourceExcerpt||"";},
 getCourseTitle(){return plan?.courseTitle||"";}
};
nav.querySelector('[data-tab="syllabus"]').addEventListener("click",()=>{tab("syllabus");render();});
})();