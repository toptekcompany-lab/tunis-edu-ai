"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Code2, Download, Play, RotateCcw, Square, Terminal } from "lucide-react";
import { cloneRuntimeBundle, DOWNLOAD_LIMIT_MS, examples, executionFrame, loadRuntimeAssets, MAX_CODE, MAX_INPUT, MAX_OUTPUT, previewDocument, RUN_LIMIT, type Language, type RuntimeBundle } from "./runtime";

const languages = Object.keys(examples) as Language[];
const storageKey = "rafiqi-code-lab-v1";
type Drafts = Record<Language, string>;
const starters = Object.fromEntries(languages.map(l=>[l,examples[l].starter])) as Drafts;
type ActiveRun = { token:string; lang:Language; code:string; input:string; origin:string; timeout:number|null; abort:AbortController|null; assets?:RuntimeBundle; output:string; started:boolean };
type Status = "idle"|"loading"|"running"|"done"|"error"|"stopped";

export default function CodeLab() {
  const [lang,setLang] = useState<Language>("python");
  const [drafts,setDrafts] = useState<Drafts>(starters);
  const [loaded,setLoaded] = useState(false);
  const [input,setInput] = useState("");
  const [output,setOutput] = useState("");
  const [status,setStatus] = useState<Status>("idle");
  const [frame,setFrame] = useState<{key:string;doc:string}|null>(null);
  const [preview,setPreview] = useState("");
  const [storageWarning,setStorageWarning] = useState(false);
  const [confirmReset,setConfirmReset] = useState(false);
  const editor = useRef<HTMLTextAreaElement>(null);
  const runner = useRef<HTMLIFrameElement>(null);
  const active = useRef<ActiveRun|null>(null);
  const code = drafts[lang];
  const isPreview = lang==="html"||lang==="css";

  useEffect(()=>{
    try {
      const data=JSON.parse(localStorage.getItem(storageKey)||"null");
      if (data && typeof data==="object") setDrafts({...starters,...Object.fromEntries(languages.filter(l=>typeof data[l]==="string").map(l=>[l,data[l].slice(0,MAX_CODE)]))});
    } catch { setStorageWarning(true); }
    setLoaded(true);
  },[]);
  useEffect(()=>{
    if (!loaded) return;
    try { localStorage.setItem(storageKey,JSON.stringify(drafts)); } catch { setStorageWarning(true); }
  },[drafts,loaded]);

  function end(next:Status,message?:string) {
    const run=active.current;
    if(run){
      if(run.timeout!==null)clearTimeout(run.timeout);
      run.abort?.abort();
      try{runner.current?.contentWindow?.postMessage({kind:"stop",token:run.token},"*");}catch{}
      active.current=null;
    }
    setFrame(null);setStatus(next);
    if(message) setOutput(prev=>(prev+(prev?"\n":"")+message).slice(0,MAX_OUTPUT+4000));
  }

  useEffect(()=>{
    const receive=(event:MessageEvent)=>{
      const run=active.current, m=event.data;
      if(!run || event.source!==runner.current?.contentWindow || event.origin!=="null" || m?.token!==run.token) return;
      if(m.kind==="ready"&&!run.started){
        run.started=true;
        const cloned = run.assets ? cloneRuntimeBundle(run.assets) : null;
        const payload = { language:run.lang, code:run.code, input:run.input, ...(cloned?{assets:cloned.copy}:{}) };
        runner.current?.contentWindow?.postMessage({kind:"run",token:run.token,payload},"*",cloned?.transfer ?? []);
      } else if(m.kind==="line"&&typeof m.text==="string"){
        if(run.output.length>=MAX_OUTPUT)return;
        run.output=(run.output+(run.output?"\n":"")+m.text).slice(0,MAX_OUTPUT);
        setOutput(run.output);
      } else if(m.kind==="done") end("done");
      else if(m.kind==="error") end("error",typeof m.text==="string"?m.text.slice(0,4000):"تعذّر تشغيل الكود.");
    };
    window.addEventListener("message",receive);
    return ()=>{
      window.removeEventListener("message",receive);
      const cur=active.current;
      if(cur){if(cur.timeout!==null)clearTimeout(cur.timeout);cur.abort?.abort();active.current=null;}
    };
  },[]);

  async function run(){
    if(active.current)return;
    if(!code.trim()){setStatus("error");setOutput("اكتب كودًا أولًا.");return;}
    setOutput("");setPreview("");
    if(lang==="html"||lang==="css"){
      setPreview(previewDocument(lang,code));setStatus("done");return;
    }
    const origin=window.location.origin, token=crypto.randomUUID();
    const abort=new AbortController();
    const currentRun:ActiveRun={token,lang,code,input,origin,timeout:null,abort,output:"",started:false};
    active.current=currentRun;

    if(lang==="python"||lang==="sql"){
      setStatus("loading");
      setOutput(lang==="python"?"جاري تجهيز محرك Python من المنصة...":"جاري تجهيز محرك SQL...");
      const dlTimeout=window.setTimeout(()=>abort.abort(),DOWNLOAD_LIMIT_MS);
      try {
        currentRun.assets=await loadRuntimeAssets(lang,abort.signal);
      } catch (err) {
        clearTimeout(dlTimeout);
        if(active.current!==currentRun)return;
        const msg=abort.signal.aborted
          ?"توقّف تحميل المحرك. تحقق من الاتصال وأعد المحاولة."
          :(err instanceof Error?err.message:"تعذّر تحميل المحرك البرمجي.");
        end("error",msg);
        return;
      }
      clearTimeout(dlTimeout);
      if(active.current!==currentRun)return;
      setOutput("");
    }

    currentRun.abort=null;
    currentRun.timeout=window.setTimeout(()=>end("error","توقّف التنفيذ لتجاوز المهلة. تحقق من الحلقات أو أعد المحاولة بعد تحميل المحرك."),RUN_LIMIT[lang]);
    setStatus("running");setFrame({key:token,doc:executionFrame(token,origin)});
  }
  function switchLang(next:Language){
    if(next===lang)return;
    if(active.current)end("stopped");
    setLang(next);setStatus("idle");setOutput("");setPreview("");setConfirmReset(false);
  }
  function update(value:string){setDrafts(prev=>({...prev,[lang]:value.slice(0,MAX_CODE)}));}
  function insert(symbol:string){
    const el=editor.current;if(!el)return;
    const start=el.selectionStart,endPos=el.selectionEnd;
    const next=code.slice(0,start)+symbol+code.slice(endPos);
    if(next.length>MAX_CODE)return;
    update(next);
    requestAnimationFrame(()=>{el.focus();el.setSelectionRange(start+symbol.length,start+symbol.length);});
  }
  function download(){
    const url=URL.createObjectURL(new Blob([code],{type:"text/plain;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download="rafiqi-code."+examples[lang].extension;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const symbols = lang==="html"?["<",">","/","=",'"'," "] : lang==="sql"?["(",")",";","'",",","=","*"] : ["    ","(",")","[","]","{","}",":","=",'"',"+"];
  return (
    <main dir="rtl" className="mx-auto min-h-screen max-w-6xl px-4 pb-10 pt-5 sm:px-6 sm:pt-9">
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-teal-700"><ArrowRight className="h-4 w-4"/> العودة للدروس</Link>
      <div className="mt-5 flex items-center gap-3">
        <div className="rounded-2xl bg-teal-600 p-3 text-white"><Code2 className="h-7 w-7"/></div>
        <div><h1 className="text-2xl font-extrabold sm:text-3xl">المخبر البرمجي</h1><p className="text-sm text-slate-600">اكتب الكود وجرّبه مباشرة على هاتفك — دون حاسوب أو رصيد رسائل.</p></div>
      </div>
      <div className="my-5 flex flex-wrap gap-2" aria-label="لغة البرمجة">
        {languages.map(l=><button key={l} type="button" aria-pressed={lang===l} onClick={()=>switchLang(l)} className={"rounded-xl border px-4 py-2.5 text-sm font-bold "+(lang===l?"border-teal-600 bg-teal-600 text-white":"border-slate-200 bg-white text-slate-800 hover:border-teal-400")}>{examples[l].label}</button>)}
      </div>
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-3">
            <h2 className="font-bold">محرر الكود <bdi className="text-xs text-slate-500">.{examples[lang].extension}</bdi></h2>
            <div className="flex flex-wrap gap-2">
              <button onClick={download} className="inline-flex items-center gap-1 rounded-lg border px-2 py-2 text-xs font-bold"><Download className="h-4 w-4"/> تنزيل</button>
              <button onClick={()=>setConfirmReset(true)} disabled={status==="loading"||status==="running"} className="inline-flex items-center gap-1 rounded-lg border px-2 py-2 text-xs font-bold disabled:opacity-50"><RotateCcw className="h-4 w-4"/> المثال</button>
            </div>
          </div>
          {confirmReset&&<div role="alert" className="m-3 flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">استبدال الكود الحالي بالمثال؟ <button onClick={()=>{update(examples[lang].starter);setConfirmReset(false);}} className="rounded bg-amber-700 px-3 py-1 text-white">استبدال</button><button onClick={()=>setConfirmReset(false)} className="underline">إلغاء</button></div>}
          <div dir="ltr" className="bg-[#172337] text-slate-100">
            <textarea ref={editor} value={code} onChange={e=>update(e.target.value)} onKeyDown={e=>{if(e.key==="Tab"){e.preventDefault();insert("    ");}}} aria-label="الكود البرمجي" spellCheck={false} autoComplete="off" autoCapitalize="off" autoCorrect="off" maxLength={MAX_CODE} wrap="off" className="block h-64 w-full resize-y bg-transparent p-4 font-mono text-[16px] leading-7 text-slate-100 outline-none sm:h-80"/>
            <div className="flex flex-wrap gap-1.5 border-t border-white/15 p-2">{symbols.map(s=><button aria-label={s.trim()?s:"مسافة بادئة"} type="button" key={s} onMouseDown={e=>e.preventDefault()} onClick={()=>insert(s)} className="min-h-10 min-w-10 rounded-lg bg-white/10 px-2 font-mono text-white hover:bg-white/20">{s.trim()?s:"↹"}</button>)}</div>
          </div>
          <div className="p-3">
            {lang==="python"&&<label className="mb-3 block text-sm font-bold">مدخلات input() (اختياري، كل قيمة في سطر)<textarea dir="ltr" value={input} onChange={e=>setInput(e.target.value)} maxLength={MAX_INPUT} rows={2} className="mt-1 block w-full rounded-lg border border-slate-300 p-2 font-mono text-base" aria-label="مدخلات Python"/></label>}
            <div className="flex gap-2">
              <button type="button" onClick={run} disabled={status==="loading"||status==="running"||!loaded} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 font-bold text-white disabled:opacity-50"><Play className="h-5 w-5"/>{isPreview?"معاينة":"تشغيل الكود"}</button>
              {(status==="loading"||status==="running")&&<button type="button" onClick={()=>end("stopped","أوقفت التنفيذ.")} className="flex items-center gap-2 rounded-xl border border-red-300 px-4 text-sm font-bold text-red-700"><Square className="h-4 w-4"/> إيقاف</button>}
            </div>
            <p className="mt-2 text-xs text-slate-500">{storageWarning?"الحفظ المحلي غير متاح في هذا المتصفح. نزّل كودك قبل المغادرة.":"يُحفظ الكود محليًا على هذا الجهاز فقط."}</p>
          </div>
        </section>
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 p-3">
            <h2 className="flex items-center gap-2 font-bold"><Terminal className="h-5 w-5 text-teal-600"/>{isPreview?"المعاينة":"النتيجة"}</h2>
            <span role="status" className={"text-xs font-bold "+(status==="error"?"text-red-700":status==="done"?"text-teal-700":"text-slate-600")}>{({idle:"جاهز",loading:"جارٍ تحميل المحرك…",running:"جارٍ التنفيذ…",done:"تم التنفيذ",error:"خطأ",stopped:"متوقف"})[status]}</span>
          </div>
          {isPreview ? (preview?<iframe title="معاينة HTML وCSS" sandbox="" referrerPolicy="no-referrer" tabIndex={-1} srcDoc={preview} className="pointer-events-none h-80 w-full bg-white"/>:<p className="p-5 text-sm text-slate-500">اضغط معاينة لعرض صفحتك هنا.</p>) : <pre dir="ltr" aria-label="نتيجة التنفيذ" className="min-h-64 max-h-[28rem] overflow-auto whitespace-pre-wrap break-words bg-[#111b2b] p-4 font-mono text-sm text-emerald-200 sm:min-h-80">{output||(status==="running"?"Running…":status==="done"?"(No output)":"Run your code to see the output.")}</pre>}
          <div className="p-3 text-sm text-slate-600">
            {lang==="python"?"قد يستغرق تحميل Python لأول مرة بعض الوقت؛ يحتاج اتصالًا لتنزيل المحرك المحلي من المنصة.":isPreview?"المعاينة ثابتة: لا تنفّذ JavaScript ولا تحمّل روابط خارجية.":lang==="sql"?"قاعدة بيانات SQLite مؤقتة ومعزولة، لا علاقة لها ببيانات المنصة.":"استعمل console.log لعرض النتائج. لا اتصال بالشبكة في كود JavaScript."}
          </div>
        </section>
      </div>
      <section className="mt-4 rounded-2xl border border-teal-200 bg-teal-50 p-4"><h2 className="font-bold text-teal-900">تحدٍّ للتدريب</h2><p className="mt-1 text-sm text-teal-900">{examples[lang].exercise}</p></section>
      <p className="mt-4 text-xs leading-relaxed text-slate-500">التشغيل محلي ومعزول عن حسابك، ولا يستهلك رصيد المعلم الذكي. Python مدعوم بواسطة Pyodide، وSQL بواسطة SQLite / sql.js. لا تُدخل بيانات شخصية أو مفاتيح سرية في الكود.</p>
      {frame&&<iframe key={frame.key} ref={runner} title="بيئة تنفيذ معزولة" sandbox="allow-scripts" referrerPolicy="no-referrer" aria-hidden="true" tabIndex={-1} srcDoc={frame.doc} className="hidden"/>}
    </main>
  );
}
