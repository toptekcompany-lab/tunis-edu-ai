"use client";

import { useState, type ReactNode } from "react";
import { photos, simulations, parseVisualCommand, type PhotoId, type SimulationId } from "./visualCatalog";

const button = "rounded-lg border border-teal-600 px-3 py-2 text-sm font-semibold text-teal-700 dark:text-teal-200";
const selected = " bg-teal-600 !text-white";
function Picture({ id }: { id: PhotoId }) {
  const p = photos[id];
  const [failed, setFailed] = useState(false);
  const url = "/visual-library/" + id + ".jpg";
  return <figure className="m-0 space-y-2">
    {failed ? <p>تعذّر تحميل الصورة. <a className="underline" href={"https://commons.wikimedia.org/wiki/File:" + p.file} target="_blank" rel="noreferrer">عرض المصدر</a></p> :
      <a href={url} target="_blank" rel="noreferrer" className="block" aria-label="فتح الصورة بالحجم الكامل">
        {/* Local, curated JPG only; no model-controlled URLs. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={p.title} loading="lazy" decoding="async" onError={() => setFailed(true)} className="mx-auto max-h-80 w-full rounded-lg object-contain bg-slate-100 dark:bg-slate-800" />
      </a>}
    <figcaption className="text-sm">{p.description}</figcaption>
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
      <a href={"https://commons.wikimedia.org/wiki/File:" + p.file} target="_blank" rel="noreferrer" className="underline">المصدر: <bdi>{p.author}</bdi></a>
      <a href={p.licenseUrl} target="_blank" rel="noreferrer" className="underline">{p.license}</a>
      <span>نسخة مصغّرة من الصورة الأصلية</span>
    </div>
  </figure>;
}
function Drawing({ children, label }: { children: ReactNode; label: string }) {
  return <svg viewBox="0 0 340 220" role="img" aria-label={label} className="w-full h-auto rounded-lg bg-white border border-slate-200" xmlns="http://www.w3.org/2000/svg" style={{fontFamily:"Arial, sans-serif", color:"#17233b"}}>{children}</svg>;
}
function Choices({ items, value, onChange }: { items: readonly string[]; value: number; onChange: (v: number) => void }) {
  return <div className="flex flex-wrap gap-2">{items.map((item, i) => <button key={item} type="button" aria-pressed={value === i} className={button + (value === i ? selected : "")} onClick={() => onChange(i)}>{item}</button>)}</div>;
}
function Cell() {
  const [part, setPart] = useState(0);
  const labels = ["الجدار الخلوي", "الغشاء البلازمي", "النواة", "الفجوة العصارية", "البلاستيدات الخضراء", "السيتوبلازم"];
  const explanations = ["يدعم الخلية ويحافظ على شكلها.", "ينظم مرور المواد بين الخلية والوسط الخارجي.", "تحتوي على المادة الوراثية وتساهم في التحكم في نشاط الخلية.", "تخزن الماء والمواد الذائبة وتساهم في ضغط الامتلاء.", "تحدث فيها عملية التركيب الضوئي في الخلايا النباتية الخضراء.", "وسط تجري فيه عمليات خلوية عديدة."];
  const stroke = (i:number) => part===i ? "#dc2626" : "#166534";
  return <><Drawing label={"خلية نباتية: " + labels[part]}>
    <rect x="30" y="22" width="280" height="176" rx="28" fill="#bbf7d0" stroke={stroke(0)} strokeWidth={part===0?7:4}/>
    <rect x="41" y="33" width="258" height="154" rx="23" fill={part===5?"#fef3c7":"#dcfce7"} stroke={stroke(1)} strokeWidth={part===1?5:2}/>
    <ellipse cx="187" cy="108" rx="80" ry="55" fill="#bae6fd" stroke={stroke(3)} strokeWidth={part===3?5:2}/>
    <circle cx="81" cy="111" r="26" fill="#c4b5fd" stroke={stroke(2)} strokeWidth={part===2?5:2}/><circle cx="78" cy="107" r="8" fill="#7c3aed"/>
    {[[86,52],[170,43],[270,69],[115,164],[260,166]].map(([x,y])=><ellipse key={x} cx={x} cy={y} rx="17" ry="9" fill="#4ade80" stroke={stroke(4)} strokeWidth={part===4?5:2}/>)}
    </Drawing><Choices items={labels} value={part} onChange={setPart}/><p aria-live="polite"><strong>{labels[part]}:</strong> {explanations[part]}</p><p className="text-xs">نموذج مبسط لخلية نباتية خضراء، لا يمثل جميع العضيات.</p></>;
}
function Circuit() {
  const [closed, setClosed] = useState(false);
  return <><Drawing label={closed?"دارة مغلقة والمصباح مضيء":"دارة مفتوحة والمصباح منطفئ"}>
    <g fill="none" stroke="#334155" strokeWidth="4" strokeLinecap="round">
      <path d="M50 110V40H137 M203 40H290V110 M290 152V180H50V142"/>
      <path d="M137 40L203 40" transform={closed?undefined:"rotate(-25 137 40)"}/>
      <path d="M30 110H70 M39 142H61"/><path d="M50 110V110 M50 142V142"/>
      <circle cx="290" cy="131" r="21" fill={closed?"#fde047":"#f1f5f9"}/><path d="M276 117L304 145M304 117L276 145"/>
    </g><circle cx="137" cy="40" r="5" fill="#334155"/><circle cx="203" cy="40" r="5" fill="#334155"/>
    {closed&&<g stroke="#eab308" strokeWidth="3"><path d="M290 99V88M322 131H333M290 163V174M258 131H247"/></g>}
    <text x="170" y="80" textAnchor="middle" fontSize="13" fill="#17233b">القاطع</text><text x="85" y="131" fontSize="13" fill="#17233b">بطارية</text><text x="245" y="201" fontSize="13" fill="#17233b">مصباح</text>
    </Drawing><button type="button" aria-pressed={closed} className={button+selected} onClick={()=>setClosed(v=>!v)}>{closed?"افتح القاطع":"أغلق القاطع"}</button><p aria-live="polite">{closed?"الدارة مغلقة: يمر التيار ويضيء المصباح.":"الدارة مفتوحة: لا يمر التيار والمصباح منطفئ."}</p></>;
}
function Molecule() {
  const [i,setI]=useState(0);
  const data=[
    {name:"H₂O", atoms:[["O",170,85],["H",112,130],["H",228,130]], bonds:[[0,1],[0,2]], info:"ذرة أكسجين وذرتا هيدروجين؛ جزيء منحني."},
    {name:"CO₂", atoms:[["C",170,110],["O",89,110],["O",251,110]], bonds:[[0,1],[0,2]], info:"ذرة كربون وذرتا أكسجين؛ جزيء خطي بروابط مزدوجة."},
    {name:"O₂", atoms:[["O",127,110],["O",213,110]], bonds:[[0,1]], info:"ذرتا أكسجين تربطهما رابطة مزدوجة."}
  ] as const;
  const d=data[i];
  return <><Drawing label={d.name}>
    {d.bonds.map(([a,b])=>{const [,x,y]=d.atoms[a]!, [,x2,y2]=d.atoms[b]!;return <g key={a+"-"+b} stroke="#64748b" strokeWidth={5}><line x1={x} y1={y-(i?5:0)} x2={x2} y2={y2-(i?5:0)}/>{i!==0&&<line x1={x} y1={y+5} x2={x2} y2={y2+5}/>}</g>})}
    {d.atoms.map(([a,x,y],j)=><g key={j}><circle cx={x} cy={y} r={a==="H"?23:31} fill={a==="O"?"#dc2626":a==="C"?"#334155":"#e2e8f0"} stroke="#64748b"/><text x={x} y={y+6} textAnchor="middle" fontSize="20" fill={a==="H"?"#17233b":"white"}>{a}</text></g>)}
    <text x="170" y="190" textAnchor="middle" fontSize="24" fill="#17233b">{d.name}</text>
    </Drawing><Choices items={data.map(m=>m.name)} value={i} onChange={setI}/><p aria-live="polite">{d.info}</p><p className="text-xs">الألوان اصطلاحية والأحجام غير مرسومة بمقياس حقيقي.</p></>;
}
function Algorithm() {
  const [a,setA]=useState(3), [b,setB]=useState(5), [step,setStep]=useState(0);
  return <><div className="flex flex-wrap gap-3" dir="ltr"><label>A <input aria-label="العدد الأول" className="w-20 rounded border p-1" type="number" min="-99" max="99" value={a} onChange={e=>{setA(Math.max(-99,Math.min(99,Number(e.target.value)||0)));setStep(0)}}/></label><label>B <input aria-label="العدد الثاني" className="w-20 rounded border p-1" type="number" min="-99" max="99" value={b} onChange={e=>{setB(Math.max(-99,Math.min(99,Number(e.target.value)||0)));setStep(0)}}/></label></div>
    <Drawing label="مخطط خوارزمية الجمع">{["A = "+a+" ; B = "+b,"S = A + B","S = "+(step===2?a+b:"?")].map((t,i)=><g key={i}><rect x="55" y={10+i*73} width="230" height="49" rx="9" fill={step===i?"#99f6e4":"#e2e8f0"} stroke="#0f766e"/><text x="170" y={40+i*73} textAnchor="middle" fontSize="18" fill="#17233b">{t}</text>{i<2&&<path d={`M170 ${59+i*73}v15l-5 -5m5 5 5 -5`} stroke="#475569" fill="none" strokeWidth="2"/>}</g>)}</Drawing>
    <Choices items={["إدخال","معالجة","إخراج"]} value={step} onChange={setStep}/><p aria-live="polite">{["ندخل العددين.","نجمع العددين ونخزن النتيجة في S.","نعرض النتيجة: "+(a+b)][step]}</p></>;
}
function GearPair() {
  const [angle,setAngle]=useState(0);
  function gear(x:number,r:number,teeth:number,rotation:number,color:string) {
    const points=Array.from({length:teeth*4},(_,i)=>{const theta=i*2*Math.PI/(teeth*4),rad=i%4===1||i%4===2?r+5:r-3;return [Math.cos(theta)*rad,Math.sin(theta)*rad].join(",")}).join(" ");
    return <g transform={`translate(${x} 110) rotate(${rotation})`}><polygon points={points} fill={color} stroke="#334155" strokeWidth="1.5"/><circle r="10" fill="white" stroke="#334155"/><path d={`M0 -10V${-r+8}`} stroke="#334155" strokeWidth="4"/></g>;
  }
  return <><Drawing label="مسننان متعشقان، الأول 12 سنًا والثاني 24 سنًا">
    {gear(99,37,12,angle,"#60a5fa")}{gear(217,74,24,-angle/2+7.5,"#fbbf24")}
    <text x="99" y="40" textAnchor="middle" fill="#17233b" fontSize="13">12 سنًا</text><text x="217" y="207" textAnchor="middle" fill="#17233b" fontSize="13">24 سنًا</text>
    </Drawing><label className="block">زاوية دوران القائد <bdi>{angle}°</bdi><input aria-label="زاوية المسنن القائد" className="block w-full accent-teal-600" type="range" min="0" max="360" step="15" value={angle} onChange={e=>setAngle(Number(e.target.value))}/></label><p aria-live="polite">المنقاد: <bdi>{-angle/2}°</bdi> — اتجاه معاكس ونصف السرعة الزاوية.</p></>;
}
function WaterCycle() {
  const [step,setStep]=useState(0);
  const labels=["التبخر","التكاثف","الهطول","الجريان"];
  return <><Drawing label={"دورة الماء: "+labels[step]}>
    <rect width="340" height="220" fill="#e0f2fe"/><circle cx="52" cy="42" r="23" fill="#facc15"/>
    <path d="M0 170L98 141 165 75 218 123 270 98 340 165V220H0Z" fill="#86a789"/><path d="M0 184Q50 166 103 185V220H0Z" fill="#38bdf8"/>
    <g fill="white" stroke={step===1?"#0369a1":"#94a3b8"} strokeWidth={step===1?4:1}><ellipse cx="190" cy="44" rx="54" ry="19"/><circle cx="174" cy="26" r="20"/><circle cx="205" cy="29" r="22"/></g>
    <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4">
      <path stroke={step===0?"#0284c7":"#94a3b8"} d="M48 170Q25 125 70 79l-13 2m13-2-1 14"/>
      <path stroke={step===2?"#0284c7":"#94a3b8"} d="M202 66v55m-6-7 6 7 6-7M225 66v39m-6-7 6 7 6-7"/>
      <path stroke={step===3?"#0284c7":"#94a3b8"} d="M230 148Q190 173 111 183l12-9m-12 9 12 5"/>
    </g></Drawing><Choices items={labels} value={step} onChange={setStep}/><p aria-live="polite">{["تسخن الشمس الماء فيتحول جزء منه إلى بخار.","يبرد بخار الماء ويتكاثف إلى قطرات صغيرة أو بلورات جليد.","تسقط المياه من السحب مطرًا أو ثلجًا.","تجري المياه على السطح أو تتسرب إلى التربة وتعود إلى المسطحات المائية."][step]}</p></>;
}
function Simulation({ id }: { id: SimulationId }) {
  const render = { "plant-cell": Cell, circuit: Circuit, molecule: Molecule, algorithm: Algorithm, "gear-pair": GearPair, "water-cycle": WaterCycle }[id];
  const Body=render;
  return <><Body/><p className="text-xs opacity-75">رسم تعليمي مبسط — رفيقي الذكي</p></>;
}
export default function VisualCard({ raw }: { raw: string }) {
  const command=parseVisualCommand(raw);
  if (!command) return <p className="rounded-lg border p-3 text-sm">هذا الرسم غير متاح حاليًا. يمكنك متابعة الشرح النصي.</p>;
  const id=command.visual;
  const photo=Object.hasOwn(photos,id);
  const entry=photo?photos[id as PhotoId]:simulations[id as SimulationId];
  return <section dir="rtl" className="my-3 min-w-0 max-w-full space-y-3 rounded-xl border border-teal-200 bg-white p-3 text-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:border-teal-900">
    <h4 className="font-bold">{photo?"صورة تعليمية":"رسم تفاعلي"} — {entry.title}</h4>
    {photo ? <Picture key={id} id={id as PhotoId}/> : <><p className="text-sm">{entry.description}</p><Simulation key={id} id={id as SimulationId}/></>}
  </section>;
}
