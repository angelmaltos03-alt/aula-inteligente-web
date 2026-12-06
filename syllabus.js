(function(){
"use strict";
const nav=document.querySelector(".tabs");
const main=document.querySelector("main");
if(!nav||!main||document.getElementById("syllabus"))return;
nav.insertAdjacentHTML("afterbegin",'<button class="tab" data-tab="syllabus">0 · Temario y dosificación</button>');
main.insertAdjacentHTML("beforeend",
 '<section id="syllabus" class="panel"><div class="card">'+
 '<h1>Temario y dosificación del cuatrimestre</h1><p class="sub">Organiza el temario completo en cuatro meses, con una sesión por semana. La extracción y distribución se realizan localmente para evitar esperas de generación.</p>'+
 '<div class="notice">Acepta PDF (también escaneado), Word .docx, Excel .xlsx/.xls/.csv, TXT, Markdown, PowerPoint y texto pegado. Todo se procesa en este navegador. El Word antiguo .doc debe convertirse a .docx.</div>'+
 '<div class="fields"><div class="field"><label for="syllabusSubject">Asignatura</label><input id="syllabusSubject" placeholder="Ej. Desarrollo Organizacional"></div>'+
 '<div class="field"><label for="syllabusLevel">Carrera / cuatrimestre</label><input id="syllabusLevel" placeholder="Ej. Ingeniería, cuarto cuatrimestre"></div>'+
 '<div class="field wide"><label for="syllabusFile">Archivo del temario / antología / planeación</label><input id="syllabusFile" type="file" accept=".pdf,.docx,.xlsx,.xls,.csv,.txt,.md,.pptx"></div>'+
 '<div class="field wide"><label for="syllabusText">O pega aquí el contenido</label><textarea id="syllabusText" rows="7" placeholder="Pega unidades, temas, subtemas, objetivos, resultados de aprendizaje o una dosificación..."></textarea></div>'+
 '<div class="field"><label for="syllabusDay">Día de clase (una sesión por semana)</label><select id="syllabusDay"><option value="saturday">Todos los sábados</option><option value="sunday">Todos los domingos</option><option value="weekly">Una vez por semana (día flexible)</option></select></div>'+
 '<div class="field"><label for="syllabusStartDate">Fecha de inicio (opcional)</label><input id="syllabusStartDate" type="date"><small class="muted">Al indicar la fecha, se calcularán las sesiones reales dentro de los cuatro meses.</small></div></div>'+
 '<div class="notice">Duración: 4 meses, una clase por semana. Sin fecha de inicio se prepara una base de 16 sesiones (4 por mes). Con fecha de inicio se calculan todos los sábados, domingos o intervalos semanales que correspondan al periodo exacto de cuatro meses. La distribución debe incluir todos los contenidos extraídos.</div>'+
 '<div class="feature-button-row"><button class="primary" id="analyzeSyllabus">Analizar temario y proponer dosificación</button><button class="secondary" id="clearSyllabus">Limpiar</button></div>'+
 '<p class="muted" id="syllabusStatus">La lectura y organización son locales; no es necesario preparar Qwen3.5 para este apartado.</p>'+
 '<div id="syllabusOverview"></div><div id="syllabusPlan"></div>'+
 '<div class="feature-button-row" id="syllabusApprovalActions" hidden><button class="primary" id="approveSyllabus">Aprobar dosificación</button><button class="secondary" id="exportSyllabusPlan">Exportar dosificación CSV</button></div>'+
 '</div></section>');
const style=document.createElement("style");
style.textContent=".syllabus-topic{border:1px solid #e1e8f5;background:#f8faff;border-radius:12px;padding:13px;margin:10px 0}.syllabus-source{background:#fff;border:1px solid #e4e9f2;padding:9px;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px;max-height:280px;overflow:auto}.syllabus-partial-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.syllabus-month{margin-top:18px}.syllabus-session-meta{display:flex;gap:7px;flex-wrap:wrap;margin:5px 0 9px}.syllabus-session-content{white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px;line-height:1.5}.syllabus-day-note{font-size:13px;color:var(--muted,#63708a)}";
document.head.appendChild(style);
const $=id=>document.getElementById(id);
const normalize=value=>String(value||"").toLocaleLowerCase("es-MX").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
const escape=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const arr=value=>Array.isArray(value)?value:[];
const partials=[{id:1,label:"Primer parcial"},{id:2,label:"Segundo parcial"},{id:3,label:"Tercer parcial"}];
let plan=null;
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
 return result+"\n\n[Vista distribuida del material; la dosificación se construye con el texto completo extraído.]";
}
function isStructuralLine(line){
 const value=String(line||"").trim();
 if(!value||value.length>150)return false;
 if(/^(?:unidad|u\.|tema|bloque|m[oó]dulo|cap[ií]tulo|eje tem[aá]tico|contenido tem[aá]tico|objetivos?|competencias?|resultados? de aprendizaje|actividades? de aprendizaje|bibliograf[ií]a)\b/i.test(value))return true;
 if(/^(?:\d+(?:\.\d+){0,4}|[ivxlcdm]{1,6})[.)\-:]?\s+\S/i.test(value))return true;
 if(/^[-•▪◦]\s+\S/.test(value))return true;
 if(value.endsWith(":")&&value.length<100)return true;
 if(value.length<105&&value===value.toLocaleUpperCase("es-MX")&&/[A-ZÁÉÍÓÚÑ]{3}/.test(value)&&/[A-ZÁÉÍÓÚÑ]/.test(value))return true;
 return false;
}
function splitLongBlock(value,maxLength){
 let text=String(value||"").trim(),parts=[];
 while(text.length>maxLength){
  let cut=text.lastIndexOf(" ",maxLength);
  if(cut<maxLength*.55)cut=maxLength;
  parts.push(text.slice(0,cut).trim());
  text=text.slice(cut).trim();
 }
 if(text)parts.push(text);
 return parts;
}
function extractContentFragments(source,sessionCount){
 const normalized=String(source||"").replace(/\r\n?/g,"\n").replace(/-\n(?=[A-Za-zÁÉÍÓÚÜÑáéíóúüñ])/g,"");
 const lines=normalized.split("\n");
 let blocks=[],buffer="";
 const flush=()=>{if(buffer.trim())blocks.push(buffer.trim());buffer="";};
 for(const rawLine of lines){
  const line=String(rawLine||"").replace(/\t/g," ").replace(/\s+/g," ").trim();
  if(!line) {
   if(buffer&&!isStructuralLine(buffer))flush();
   continue;
  }
  if(/^\d{1,3}$/.test(line))continue;
  if(isStructuralLine(line)&&buffer)flush();
  if(buffer&&(buffer.length+line.length+1>950))flush();
  buffer+=(buffer?" ":"")+line;
  if(isStructuralLine(line)&&line.length>90)flush();
 }
 flush();
 if(!blocks.length&&normalized.trim())blocks=[normalized.trim()];
 const totalLength=blocks.reduce((sum,item)=>sum+item.length,0);
 const target=Math.max(100,Math.ceil(totalLength/(Math.max(1,sessionCount)*1.15)));
 let fragments=[];
 blocks.forEach(block=>{
  if(block.length<=target*1.35){fragments.push(block);return;}
  const sentences=block.match(/[^.!?;]+[.!?;]?/g)||[block];
  let group="";
  sentences.forEach(sentence=>{
   const part=sentence.trim();
   if(!part)return;
   if(group&&group.length+part.length+1>target){fragments.push(group);group="";}
   if(part.length>target*1.35){
    if(group){fragments.push(group);group="";}
    splitLongBlock(part,target).forEach(piece=>fragments.push(piece));
   }else group+=(group?" ":"")+part;
  });
  if(group)fragments.push(group);
 });
 return fragments.map(item=>String(item).trim()).filter(Boolean);
}
function addMonths(date,months){
 const result=new Date(date.getFullYear(),date.getMonth()+months,1);
 const lastDay=new Date(result.getFullYear(),result.getMonth()+1,0).getDate();
 result.setDate(Math.min(date.getDate(),lastDay));
 result.setHours(12,0,0,0);
 return result;
}
function toDateInputValue(date){
 return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0");
}
function formatDate(date){
 return date.toLocaleDateString("es-MX",{day:"numeric",month:"short",year:"numeric"});
}
function buildSessionDates(day,startValue){
 if(!startValue)return null;
 const pieces=startValue.split("-").map(Number);
 const start=new Date(pieces[0],pieces[1]-1,pieces[2],12,0,0,0);
 if(Number.isNaN(start.getTime()))return null;
 const end=addMonths(start,4);
 let first=new Date(start);
 const targetDay=day==="saturday"?6:day==="sunday"?0:null;
 if(targetDay!==null){
  const delta=(targetDay-first.getDay()+7)%7;
  first.setDate(first.getDate()+delta);
 }
 const dates=[];
 for(let cursor=new Date(first);cursor<end;cursor.setDate(cursor.getDate()+7)){
  dates.push(new Date(cursor));
 }
 return dates;
}
function monthDetails(index,date,monthCounter){
 if(date){
  return {monthIndex:date.getFullYear()*12+date.getMonth(),monthLabel:date.toLocaleDateString("es-MX",{month:"long",year:"numeric"}),week:monthCounter};
 }
 return {monthIndex:Math.floor(index/4),monthLabel:"Mes "+(Math.floor(index/4)+1),week:(index%4)+1};
}
function getPartialForSession(index,count){
 const firstEnd=Math.ceil(count/3),secondEnd=Math.ceil(count*2/3);
 return index<firstEnd?1:index<secondEnd?2:3;
}
function makeSchedule(source,day,startValue){
 const dates=buildSessionDates(day,startValue);
 const count=dates?dates.length:16;
 const fragments=extractContentFragments(source,count);
 if(!fragments.length)throw new Error("No se encontró contenido legible para organizar la dosificación.");
 const sessions=Array.from({length:count},(_,index)=>({index,fragments:[],date:dates?dates[index]:null}));
 const totalWeight=fragments.reduce((sum,item)=>sum+Math.max(1,item.length),0);
 let sessionIndex=0,sessionWeight=0;
 const targetWeight=totalWeight/count;
 fragments.forEach((fragment,index)=>{
  while(sessionIndex<count-1&&sessionWeight>=targetWeight&&sessions[sessionIndex].fragments.length){
   sessionIndex++;
   sessionWeight=0;
  }
  sessions[sessionIndex].fragments.push(fragment);
  sessionWeight+=Math.max(1,fragment.length);
 });
 const monthUse={};
 return sessions.map((session,index)=>{
  const detail=monthDetails(index,session.date,1);
  const monthCount=(monthUse[detail.monthIndex]||0)+1;
  monthUse[detail.monthIndex]=monthCount;
  const month=monthDetails(index,session.date,monthCount);
  let fragmentsForSession=session.fragments.slice();
  if(!fragmentsForSession.length){
   const prior=sessions.slice(0,index).reverse().find(item=>item.fragments.length);
   const titleSource=prior?prior.fragments[0]:"los contenidos generales de la asignatura";
   fragmentsForSession=["Sesión de integración, ejercicios y repaso de: "+titleSource.slice(0,180)];
  }
  const first=fragmentsForSession[0].replace(/^(?:[-•▪◦]\s*|\d+(?:\.\d+)*[.)\-:]?\s*)/,"").trim();
  const title=first.length>105?first.slice(0,102).replace(/\s+\S*$/,"")+"…":first;
  const partial=getPartialForSession(index,count);
  return {
   id:"session-"+(index+1),
   title:title||("Bloque de contenidos "+(index+1)),
   subtopics:fragmentsForSession,
   purpose:"Sesión semanal "+(index+1)+" de "+count+". Avance secuencial para abarcar el temario completo.",
   evidence:fragmentsForSession.join("\n"),
   evidenceVerified:true,
   partial,
   selected:true,
   sessionNumber:index+1,
   monthIndex:month.monthIndex,
   monthLabel:month.monthLabel,
   weekInMonth:month.week,
   date:session.date?toDateInputValue(session.date):"",
   dateLabel:session.date?formatDate(session.date):"",
   dayLabel:day==="saturday"?"Sábado":day==="sunday"?"Domingo":"Una vez por semana"
  };
 });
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
 const counts=partials.map(partial=>plan.topics.filter(topic=>topic.partial===partial.id).length);
 const allSelected=plan.topics.filter(topic=>topic.selected).length;
 const dateNote=plan.startDate?("Periodo de cuatro meses desde "+formatDate(new Date(plan.startDate+"T12:00:00"))):"Periodo base de 16 semanas (4 sesiones por mes)";
 $("syllabusOverview").innerHTML='<div class="feature-card feature-good"><div class="row"><div class="grow"><b>'+escape(plan.courseTitle||plan.subject||"Temario analizado")+'</b><div class="muted">'+escape(plan.sourceName||"Texto pegado")+' · '+escape(plan.level||"")+'</div></div><span class="pill">'+(plan.approved?"Dosificación aprobada":"Pendiente de aprobación")+'</span></div>'+
 '<p>'+escape(plan.overview)+'</p><div class="feature-tags"><span class="pill">Duración: 4 meses</span><span class="pill">'+plan.topics.length+' sesiones semanales</span><span class="pill">'+escape(plan.dayLabel)+'</span><span class="pill">'+escape(dateNote)+'</span></div>'+
 '<div class="feature-tags">'+counts.map((count,i)=>'<span class="pill">'+partials[i].label+": "+count+" sesiones</span>").join("")+'</div>'+
 '<p class="syllabus-day-note">Contenido organizado: '+allSelected+' de '+plan.topics.length+' sesiones seleccionadas. La propuesta distribuye secuencialmente los fragmentos extraídos del documento; revisa el temario fuente antes de aprobar.</p></div>';
 const months=[];
 plan.topics.forEach(topic=>{
  let group=months.find(item=>item.monthIndex===topic.monthIndex);
  if(!group){group={monthIndex:topic.monthIndex,label:topic.monthLabel,topics:[]};months.push(group);}
  group.topics.push(topic);
 });
 $("syllabusPlan").innerHTML=months.map(month=>{
  const sessionHtml=month.topics.map(topic=>
   '<div class="syllabus-topic"><div class="row"><label class="grow" style="display:flex;align-items:flex-start;gap:8px"><input type="checkbox" data-topic-check="'+escape(topic.id)+'" '+(topic.selected?"checked":"")+'> <span><b>Sesión '+topic.sessionNumber+' · '+escape(topic.title)+'</b><div class="muted">'+escape(topic.purpose)+'</div></span></label><span class="pill">'+escape(topic.dateLabel||("Semana "+topic.weekInMonth))+'</span></div>'+
   '<div class="syllabus-session-meta"><span class="pill">'+escape(topic.dayLabel)+'</span><span class="pill">'+escape(partials[topic.partial-1].label)+'</span></div>'+
   '<div class="syllabus-session-content">'+escape(topic.evidence)+'</div>'+
   '<div class="field"><label>Mover esta sesión a otro parcial</label><select data-topic-partial="'+escape(topic.id)+'">'+partials.map(p=>'<option value="'+p.id+'" '+(p.id===topic.partial?"selected":"")+'>'+p.label+'</option>').join("")+'</select></div></div>'
  ).join("");
  return '<div class="card syllabus-month"><div class="syllabus-partial-head"><div><h2>'+escape(month.label)+'</h2><div class="muted">'+month.topics.length+' sesiones · una por semana</div></div></div>'+sessionHtml+'</div>';
 }).join("");
 $("syllabusApprovalActions").hidden=!plan.topics.length;
 document.querySelectorAll("[data-topic-check]").forEach(input=>input.addEventListener("change",()=>{
  const topic=plan.topics.find(item=>item.id===input.dataset.topicCheck);if(topic){topic.selected=input.checked;plan.approved=false;render();}
 }));
 document.querySelectorAll("[data-topic-partial]").forEach(input=>input.addEventListener("change",()=>{
  const topic=plan.topics.find(item=>item.id===input.dataset.topicPartial);if(topic){topic.partial=Number(input.value);plan.approved=false;render();}
 }));
}
function analyze(source,sourceName){
 const subject=$("syllabusSubject").value.trim(),level=$("syllabusLevel").value.trim();
 const day=$("syllabusDay").value,startDate=$("syllabusStartDate").value;
 const topics=makeSchedule(source,day,startDate);
 const dayLabel=day==="saturday"?"Todos los sábados":day==="sunday"?"Todos los domingos":"Una vez por semana (día flexible)";
 plan={
  courseTitle:subject||"Temario analizado",
  subject,level,sourceName,sourceText:String(source),sourceExcerpt:sampleSource(source),
  scope:"Dosificación de cuatro meses",
  overview:"Se organizaron todos los fragmentos de contenido detectados en una secuencia semanal. No se utilizó una respuesta generativa de Qwen; la lectura, división y distribución se realizaron localmente para reducir el tiempo de espera.",
  learningOutcomes:[],
  planningNotes:["Duración de cuatro meses.","Una sesión por semana: "+dayLabel+".","Todos los contenidos extraídos se distribuyen en orden a lo largo de las sesiones; revisa que la lectura del archivo haya recuperado el temario completo."],
  topics,approved:false,day,dayLabel,startDate,sessionCount:topics.length
 };
 render();
}
$("analyzeSyllabus").addEventListener("click",async()=>{
 const file=$("syllabusFile").files?.[0],pasted=$("syllabusText").value.trim();
 if(!file&&!pasted)return alert("Sube un archivo o pega el texto del temario.");
 const button=$("analyzeSyllabus");button.disabled=true;
 try{
  $("syllabusStatus").textContent="Extrayendo el contenido del material...";
  let source="",sourceName="Texto pegado";
  if(file){source=await readFile(file);sourceName=file.name;}
  if(pasted)source=(source?source+"\n\n":"")+pasted;
  $("syllabusStatus").textContent="Organizando localmente todos los temas para cuatro meses, una sesión por semana...";
  analyze(source,sourceName);
  $("syllabusStatus").textContent="Dosificación preparada. Revisa las sesiones y confirma que todos los temas del documento estén incluidos.";
 }catch(error){$("syllabusStatus").textContent="No se pudo analizar: "+error.message;}
 finally{button.disabled=false;}
});
$("clearSyllabus").addEventListener("click",()=>{
 plan=null;$("syllabusFile").value="";$("syllabusText").value="";$("syllabusStartDate").value="";
 $("syllabusStatus").textContent="Carga o pega un temario para comenzar.";render();
});
$("approveSyllabus").addEventListener("click",()=>{
 if(!plan)return;
 if(plan.topics.some(topic=>!topic.selected))return alert("Para asegurar que se cubra todo el temario, deja seleccionadas todas las sesiones.");
 if(plan.topics.length<1)return alert("No hay sesiones para aprobar.");
 plan.approved=true;render();$("syllabusStatus").textContent="Dosificación aprobada. Ya puedes cargar los temas de cada parcial en el generador de actividades y en Modo examen.";
});
$("exportSyllabusPlan").addEventListener("click",()=>{
 if(!plan)return;
 const rows=[["Asignatura","Carrera / cuatrimestre","Duración","Día de clase","Mes","Semana del mes","Sesión","Fecha","Parcial","Tema / contenido","Detalle del contenido","Seleccionado"]];
 plan.topics.forEach(topic=>rows.push([plan.subject,plan.level,"4 meses",plan.dayLabel,topic.monthLabel,topic.weekInMonth,topic.sessionNumber,topic.dateLabel,partials[topic.partial-1].label,topic.title,topic.evidence,topic.selected?"Sí":"No"]));
 if(typeof csv==="function")csv("dosificacion_temario_4_meses.csv",rows);
});
window.AULA_SYLLABUS={
 get approved(){return !!plan?.approved;},
 getTopics(partial=0){return selectedTopics(Number(partial)).map(topic=>({title:topic.title,subtopics:topic.subtopics,purpose:topic.purpose,evidence:topic.evidence,sourceVerified:topic.evidenceVerified,partial:topic.partial,sessionNumber:topic.sessionNumber,monthLabel:topic.monthLabel,date:topic.date}));},
 getSourceExcerpt(){return plan?.sourceExcerpt||"";},
 getCourseTitle(){return plan?.courseTitle||"";}
};
nav.querySelector('[data-tab="syllabus"]').addEventListener("click",()=>{tab("syllabus");render();});
})();