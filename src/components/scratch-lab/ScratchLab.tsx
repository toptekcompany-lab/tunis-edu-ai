"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { ArrowRight, Download, Upload, Play, Square, Puzzle, Undo2, Trash2, ChevronUp, ChevronDown, Plus, Flag } from "lucide-react";
import { Block, Project, Op, Stage, specs, initialStage, makeBlock, example, runProject, validateProject, countBlocks, isContainer, MAX_BLOCKS } from "./engine";
import styles from "./scratch.module.css";

const CACHE="rafiqi:block-lab:v1";
const characters={robot:"🤖",rocket:"🚀",butterfly:"🦋"};
const groups=[["motion","الحركة","Mouvement"],["looks","المظهر","Apparence"],["control","التحكم","Contrôle"],["data","المتغيرات","Variables"],["pen","القلم","Stylo"]] as const;
const mapTree=(blocks:Block[],id:string,fn:(b:Block)=>Block):Block[]=>blocks.map(b=>b.id===id?fn(b):b.body.length?{...b,body:mapTree(b.body,id,fn)}:b);
const remove=(blocks:Block[],id:string):Block[]=>blocks.filter(b=>b.id!==id).map(b=>({...b,body:remove(b.body,id)}));
function shift(blocks:Block[],id:string,delta:number):Block[]{
 const i=blocks.findIndex(b=>b.id===id);
 if(i>=0){const j=i+delta;if(j<0||j>=blocks.length)return blocks;const copy=[...blocks];[copy[i],copy[j]]=[copy[j],copy[i]];return copy;}
 return blocks.map(b=>({...b,body:shift(b.body,id,delta)}));
}
const find=(blocks:Block[],id:string):Block|undefined=>{for(const b of blocks){if(b.id===id)return b;const child=find(b.body,id);if(child)return child;}};
function pause(ms:number,signal:AbortSignal){return new Promise<void>((resolve,reject)=>{
 if(signal.aborted){reject(new Error("STOP"));return;}
 const stop=()=>{clearTimeout(timer);reject(new Error("STOP"));};
 const timer=window.setTimeout(()=>{signal.removeEventListener("abort",stop);resolve();},ms);
 signal.addEventListener("abort",stop,{once:true});
});}
export default function ScratchLab(){
 const [project,setProject]=useState<Project>(()=>example("square"));
 const [history,setHistory]=useState<Project[]>([]);
 const [stage,setStage]=useState<Stage>(initialStage);
 const [target,setTarget]=useState<string|null>(null);
 const [active,setActive]=useState("");
 const [running,setRunning]=useState(false);
 const [status,setStatus]=useState("ready");
 const [loaded,setLoaded]=useState(false);
 const [lang,setLang]=useState<"ar"|"fr">("ar");
 const [palette,setPalette]=useState<string>("motion");
 const [fast,setFast]=useState(false);
 const control=useRef<AbortController|null>(null);
 const canvas=useRef<HTMLCanvasElement>(null);
 const uploader=useRef<HTMLInputElement>(null);
 const t=(ar:string,fr:string)=>lang==="ar"?ar:fr;
 useEffect(()=>{try{const saved=localStorage.getItem(CACHE);if(saved&&saved.length<300000)setProject(validateProject(JSON.parse(saved)));}catch{}setLoaded(true);return()=>control.current?.abort();},[]);
 useEffect(()=>{if(loaded)try{localStorage.setItem(CACHE,JSON.stringify(project));}catch{}},[project,loaded]);
 useEffect(()=>{const c=canvas.current?.getContext("2d");if(!c)return;c.clearRect(0,0,440,280);c.strokeStyle="#0e7490";c.lineWidth=3;c.lineCap="round";for(const l of stage.lines){c.beginPath();c.moveTo(l.x1+220,l.y1+140);c.lineTo(l.x2+220,l.y2+140);c.stroke();}},[stage.lines]);
 function edit(next:Project){if(running)return;try{const p=validateProject(next);setHistory(h=>[...h.slice(-29),project]);setProject(p);if(target&&!find(p.blocks,target))setTarget(null);setStatus("ready");}catch{setStatus("invalid");}}
 function add(op:Op,to=target){if(running)return;const b=makeBlock(op,crypto.randomUUID());const dest=to?find(project.blocks,to):undefined;if(to&&(!dest||!isContainer(dest.op)))return;const blocks=to?mapTree(project.blocks,to,p=>({...p,body:[...p.body,b]})):[...project.blocks,b];edit({...project,blocks});}
 function update(id:string,patch:Partial<Block>){edit({...project,blocks:mapTree(project.blocks,id,b=>({...b,...patch}))});}
 function drop(e:DragEvent,to:string|null){e.preventDefault();e.stopPropagation();const op=e.dataTransfer.getData("application/x-rafiqi-block") as Op;if(Object.prototype.hasOwnProperty.call(specs,op))add(op,to);}
 function resetExample(kind:"square"|"score"|"hello"){if(running)return;edit(example(kind));setTarget(null);setStage(initialStage());}
 async function run(){if(control.current||!project.blocks.length)return;const abort=new AbortController();control.current=abort;setRunning(true);setStatus("running");setStage(initialStage());const deadline=Date.now()+45000;
 try{for(const frame of runProject(project)){if(abort.signal.aborted)throw new Error("STOP");if(Date.now()>deadline)throw new Error("STEP_LIMIT");setStage(frame.stage);setActive(frame.id);await pause(fast?Math.min(frame.delay,30):frame.delay,abort.signal);}setStatus("done");}
 catch(e){setStatus(abort.signal.aborted?"stopped":e instanceof Error&&e.message==="STEP_LIMIT"?"limit":"invalid");}finally{if(control.current===abort){control.current=null;setActive("");setRunning(false);}}}
 function undo(){if(!history.length||running)return;setProject(history[history.length-1]);setHistory(h=>h.slice(0,-1));setTarget(null);setStatus("ready");}
 function download(){const blob=new Blob([JSON.stringify(project,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="rafiqi-blocks.json";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);}
 async function upload(file:File|undefined){if(!file||running)return;try{if(file.size>300000)throw new Error();const p=validateProject(JSON.parse(await file.text()));edit(p);setStage(initialStage());setTarget(null);}catch{setStatus("invalid");}finally{if(uploader.current)uploader.current.value="";}}
 const labels:Record<string,string>={ready:t("جاهز","Prêt"),running:t("جارٍ التنفيذ","Exécution"),done:t("تم التنفيذ","Terminé"),stopped:t("تم الإيقاف","Arrêté"),limit:t("بلغ البرنامج حد التنفيذ. قلّل عدد التكرارات.","Limite atteinte. Réduisez les répétitions."),invalid:t("تعذّر قبول المشروع: تحقّق من الملف أو عدد الكتل.","Projet invalide : vérifiez le fichier ou les blocs.")};
 function tree(blocks:Block[],depth=1){
 return blocks.map((b,i)=>{const spec=specs[b.op];return <div key={b.id} className={styles.block+" "+styles[spec.group]+(active===b.id?" "+styles.active:"")} data-block={b.op}>
  <div className={styles.blockLine}><span className={styles.blockTitle}>{t(spec.ar,spec.fr)}</span>
   {spec.value!==undefined&&<input className={styles.value} type="number" dir="ltr" value={b.value} min={spec.min} max={spec.max} disabled={running} aria-label={t(spec.ar,spec.fr)} onChange={e=>update(b.id,{value:Number(e.target.value)})}/>}
   {b.op==="say"&&<input className={styles.sayInput} value={b.text} maxLength={120} disabled={running} aria-label={t("النص","Texte")} onChange={e=>update(b.id,{text:e.target.value})}/>}
   <div className={styles.blockActions}>
    <button type="button" disabled={running||i===0} aria-label={t("تحريك الكتلة للأعلى","Monter le bloc")} onClick={()=>edit({...project,blocks:shift(project.blocks,b.id,-1)})}><ChevronUp size={16}/></button>
    <button type="button" disabled={running||i===blocks.length-1} aria-label={t("تحريك الكتلة للأسفل","Descendre le bloc")} onClick={()=>edit({...project,blocks:shift(project.blocks,b.id,1)})}><ChevronDown size={16}/></button>
    <button type="button" disabled={running} aria-label={t("حذف الكتلة","Supprimer le bloc")} onClick={()=>edit({...project,blocks:remove(project.blocks,b.id)})}><Trash2 size={15}/></button>
   </div>
  </div>
  {isContainer(b.op)&&<div className={styles.nested+(target===b.id?" "+styles.selected:"")} onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e,b.id)}>
   {tree(b.body,depth+1)}
   {depth<5&&<button type="button" className={styles.targetBtn} disabled={running} aria-pressed={target===b.id} onClick={()=>setTarget(b.id)}><Plus size={15}/>{target===b.id?t("أضف من قائمة الكتل هنا","Ajouter ici depuis les blocs"):t("إضافة داخل هذه الكتلة","Ajouter dans ce bloc")}</button>}
  </div>}
 </div>});
 }
 return <main lang={lang} dir={lang==="ar"?"rtl":"ltr"} className={styles.shell}>
  <header className={styles.top}><Link href="/" className={styles.back}><ArrowRight size={18}/>{t("العودة إلى الدروس","Retour aux cours")}</Link><button className={styles.lang} onClick={()=>setLang(l=>l==="ar"?"fr":"ar")}>{lang==="ar"?"Français":"العربية"}</button></header>
  <div className={styles.intro}><div className={styles.logo}><Puzzle size={29}/></div><div><h1>{t("مخبر البرمجة بالكتل","Atelier de programmation visuelle")}</h1><p>{t("تعلّم الخوارزميات بالحركة والتجربة • Rafiqi Scratch Lab","Apprendre les algorithmes en manipulant des blocs • Rafiqi Scratch Lab")}</p></div></div>
  <div className={styles.toolbar}>
   <input className={styles.name} aria-label={t("اسم المشروع","Nom du projet")} value={project.name} maxLength={80} disabled={running} onChange={e=>edit({...project,name:e.target.value})}/>
   <button disabled={running} onClick={()=>uploader.current?.click()}><Upload size={17}/>{t("استيراد","Importer")}</button>
   <input ref={uploader} type="file" accept=".json,application/json" hidden onChange={e=>void upload(e.target.files?.[0])}/>
   <button onClick={download}><Download size={17}/>{t("حفظ ملف","Exporter")}</button>
   <button disabled={!history.length||running} onClick={undo}><Undo2 size={17}/>{t("تراجع","Annuler")}</button>
  </div>
  <div className={styles.workspace}>
   <section className={styles.stagePanel}>
    <div className={styles.panelHead}><h2>{t("مسرح التجربة","Scène")}</h2><span className={styles.score}>score = {stage.score}</span></div>
    <div className={styles.stage} dir="ltr">
     <div className={styles.axisX}/><div className={styles.axisY}/><canvas ref={canvas} width={440} height={280} className={styles.canvas} aria-label={t("رسم القلم","Dessin du stylo")}/>
     <div className={styles.actor} style={{left:(stage.x+220)/440*100+"%",top:(stage.y+140)/280*100+"%"}}>
      {stage.speech&&<span className={styles.speech} dir="auto">{stage.speech}</span>}<span style={{display:"block",transform:"rotate("+stage.angle+"deg)"}}>{characters[project.character]}</span>
     </div>
    </div>
    <div className={styles.coords} dir="ltr"><span>x: {Math.round(stage.x)}</span><span>y: {Math.round(-stage.y)}</span><span>↻ {Math.round(stage.angle)}°</span></div>
    <div className={styles.runControls}><button className={styles.run} disabled={running||!project.blocks.length} onClick={()=>void run()}><Play size={19}/>{t("تشغيل","Exécuter")}</button><button className={styles.stop} disabled={!running} onClick={()=>control.current?.abort()}><Square size={17}/>{t("إيقاف","Arrêter")}</button><label><input type="checkbox" checked={fast} disabled={running} onChange={e=>setFast(e.target.checked)}/>{t("سريع","Rapide")}</label></div>
    <p role="status" className={styles.status}>{labels[status]}</p>
    <div className={styles.characters}><span>{t("الشخصية","Personnage")}</span>{Object.entries(characters).map(([key,emoji])=><button key={key} disabled={running} aria-label={key} aria-pressed={project.character===key} onClick={()=>edit({...project,character:key as Project["character"]})}>{emoji}</button>)}</div>
   </section>
   <section className={styles.palettePanel}>
    <h2>{t("الكتل","Blocs")}</h2><p className={styles.hint}>{t("اضغط على كتلة لإضافتها أو اسحبها إلى البرنامج.","Touchez un bloc pour l’ajouter ou glissez-le dans le programme.")}</p>
    <div className={styles.tabs}>{groups.map(([key,ar,fr])=><button key={key} type="button" aria-pressed={palette===key} onClick={()=>setPalette(key)}>{t(ar,fr)}</button>)}</div>
    <div className={styles.paletteList}>{(Object.keys(specs) as Op[]).filter(op=>specs[op].group===palette).map(op=><button type="button" key={op} className={styles.paletteTile+" "+styles[specs[op].group]} draggable={!running} disabled={running||countBlocks(project.blocks)>=MAX_BLOCKS} onDragStart={e=>e.dataTransfer.setData("application/x-rafiqi-block",op)} onClick={()=>add(op)}><Plus size={16}/>{t(specs[op].ar,specs[op].fr)}{specs[op].value!==undefined&&<span className={styles.tileValue}>{specs[op].value}</span>}</button>)}</div>
    <div className={styles.examples}><h3>{t("تمارين جاهزة","Exercices")}</h3>{([["square","رسم مربع","Tracer un carré"],["score","الشرط والمتغير","Condition et variable"],["hello","أول حركة","Premier mouvement"]] as const).map(([key,ar,fr])=><button key={key} disabled={running} onClick={()=>resetExample(key)}>{t(ar,fr)}</button>)}</div>
   </section>
   <section className={styles.programPanel} onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e,null)}>
    <div className={styles.panelHead}><h2>{t("برنامجي","Mon programme")}</h2><span className={styles.count}>{countBlocks(project.blocks)} / {MAX_BLOCKS}</span></div>
    <div className={styles.start}><Flag size={18}/>{t("عند الضغط على التشغيل","Quand je lance le programme")}</div>
    <div className={styles.stack}>{tree(project.blocks)}</div>
    <button className={styles.rootTarget} aria-pressed={!target} disabled={running} onClick={()=>setTarget(null)}><Plus size={16}/>{t("إضافة في نهاية البرنامج","Ajouter à la fin")}</button>
    <button className={styles.clear} disabled={running||!project.blocks.length} onClick={()=>{edit({...project,blocks:[]});setStage(initialStage());setTarget(null);}}><Trash2 size={16}/>{t("تفريغ البرنامج (يمكن التراجع)","Vider le programme (annulable)")}</button>
   </section>
  </div>
  <section className={styles.lesson}><h2>{t("تحدٍّ صغير","Petit défi")}</h2><p>{t("جرّب تغيير عدد مرات التكرار وزاوية الدوران. ماذا يحدث عند استعمال 3 تكرارات و120 درجة؟ ثم ارفع القلم وجرّب شرطًا يعتمد على score.","Changez le nombre de répétitions et l’angle. Que se passe-t-il avec 3 répétitions et 120 degrés ? Puis essayez une condition sur score.")}</p></section>
  <footer className={styles.footer}>{t("محرر رفيقي المستقل للبرمجة بالكتل. المشاريع تحفظ على هذا الجهاز فقط؛ لا يتصل بالكود أو بخدمات الذكاء الاصطناعي. صيغة الملفات JSON خاصة برفيقي وليست SB3.","Éditeur indépendant de Rafiqi. Projets enregistrés sur cet appareil, aucun service IA. Le format JSON de Rafiqi n’est pas SB3.")}</footer>
 </main>;
}
