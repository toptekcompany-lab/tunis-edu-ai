"use client";

import { useId, useState } from "react";
import atlas from "./rafiqi-map-data.json";

type Region = "tunisia" | "maghreb" | "maghreb-history" | "africa" | "world" | "europe" | "asia" | "middle-east" | "americas" | "mediterranean" | "oceania";
type Point = [string, number, number];
type View = { title: string; bounds: [number, number, number, number]; focus: string[]; regional?: boolean; history?: boolean; cities?: Point[]; labels?: Point[] };
const MAGHREB = ["MAR", "DZA", "TUN", "LBY", "MRT", "SAH"];
const VIEWS: Record<Region, View> = {
  tunisia: { title: "تونس", bounds: [6.5, -38, 13, -29.5], focus: ["TUN"], regional: true, cities: [["تونس",10.18,36.81],["صفاقس",10.76,34.74],["القيروان",10.1,35.68],["قفصة",8.78,34.42],["تطاوين",10.45,32.93]] },
  maghreb: { title: "المغرب العربي — خريطة معاصرة", bounds: [-19,-39,27,-14], focus: MAGHREB, regional: true },
  "maghreb-history": { title: "المغرب الإسلامي — مواقع تاريخية", bounds: [-13,-39,19,-24], focus: MAGHREB, regional: true, history: true, cities: [["مراكش",-8,31.63],["فاس",-5,34.03],["تلمسان",-1.32,34.88],["تونس",10.18,36.81]] },
  africa: { title: "إفريقيا", bounds: [-27,-38,59,37], focus: [] },
  world: { title: "العالم", bounds: [-180,-85,180,85], focus: [], labels: [["إفريقيا",19,4],["أوروبا",18,53],["آسيا",90,46],["أمريكا الشمالية",-105,48],["أمريكا الجنوبية",-60,-15],["أوقيانوسيا",136,-26]] },
  europe: { title: "أوروبا", bounds: [-26,-72,46,-33], focus: [] },
  asia: { title: "آسيا", bounds: [24,-82,180,12], focus: [] },
  "middle-east": { title: "الشرق الأوسط", bounds: [24,-43,64,-11], focus: [] },
  americas: { title: "الأمريكيتان", bounds: [-170,-83,-30,58], focus: [] },
  mediterranean: { title: "حوض البحر الأبيض المتوسط", bounds: [-12,-48,42,-22], focus: [], labels: [["البحر الأبيض المتوسط",17,35]] },
  oceania: { title: "أوقيانوسيا", bounds: [105,-15,180,51], focus: [] },
};

const COLORS = ["#f9d65c", "#ef9a50", "#99d5a0", "#7bbde5", "#e98b91", "#b9a9e3"];
const COUNTRY_COLORS: Record<string, string> = { DZA: "#f5ce58", MAR: "#f6a75c", TUN: "#a2d96e", LBY: "#70c68c", MRT: "#f28a87", SAH: "#e9d5b8" };
const isRegion = (s: unknown): s is Region => typeof s === "string" && Object.prototype.hasOwnProperty.call(VIEWS,s);

export function parseMapRequest(raw: string): { region: Region; highlight: string[] } | null {
  if (raw.length > 1000) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const v = value as Record<string, unknown>;
    if (!isRegion(v.region) || Object.keys(v).some(k=>k!=="region"&&k!=="highlight")) return null;
    if (v.highlight !== undefined && (!Array.isArray(v.highlight) || v.highlight.length > 8 || v.highlight.some(id => typeof id !== "string" || !atlas.world.some(c=>c.id===id)))) return null;
    return { region: v.region, highlight: Array.isArray(v.highlight) ? [...new Set(v.highlight as string[])] : [] };
  } catch { return null; }
}

export default function RafiqiMap({ raw }: { raw: string }) {
  const request = parseMapRequest(raw);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g,"");
  const [zoom, setZoom] = useState(1);
  if (!request) return <div dir="rtl" className="my-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">الخريطة غير متاحة بهذا التنسيق. اطلب خريطة جغرافية أخرى.</div>;
  const view = VIEWS[request.region];
  const [x,y,right,bottom] = view.bounds;
  const width = right-x, height = bottom-y;
  const font = width / (request.region === "world" ? 35 : 32);
  const countries = (view.regional ? atlas.regional : atlas.world).filter(c => c.bounds[0]<=right && c.bounds[2]>=x && c.bounds[1]<=bottom && c.bounds[3]>=y);
  const selected = request.highlight.length && !view.history ? request.highlight : view.focus;
  const active = (id: string) => !view.history && (selected.length ? selected.includes(id) : true);
  const fill = (id: string, i: number) => view.history ? "#e2e8f0" : !active(id) ? "#e2e8f0" : id === "SAH" ? "#e9d5b8" : COUNTRY_COLORS[id] || COLORS[i%COLORS.length];
  const legend = countries.filter(c=>selected.includes(c.id) && !view.history);
  const displayLabels = countries.filter(c => {
    const [lx,ly]=c.label;
    const inView = lx>x+font && lx<right-font && ly>y+font && ly<bottom-font;
    return inView && !view.history && (request.region === "maghreb" ? MAGHREB.includes(c.id) : request.region === "tunisia" || request.region === "world" ? false : selected.length ? selected.includes(c.id) : (c.bounds[2]-c.bounds[0])>width/10 && (c.bounds[3]-c.bounds[1])>height/10);
  });
  return (
    <figure dir="rtl" data-testid="tutor-geographic-map" className="my-3 min-w-0 max-w-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 text-slate-900 sm:p-4">
      <figcaption className="mb-2 text-sm font-bold text-slate-800">{view.title}</figcaption>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <button type="button" aria-label="تكبير الخريطة" disabled={zoom===3} onClick={()=>setZoom(z=>Math.min(3,z+0.5))} className="rounded-md border px-3 py-1 disabled:opacity-40">+</button>
        <button type="button" aria-label="تصغير الخريطة" disabled={zoom===1} onClick={()=>setZoom(z=>Math.max(1,z-0.5))} className="rounded-md border px-3 py-1 disabled:opacity-40">−</button>
        <button type="button" onClick={()=>setZoom(1)} className="rounded-md border px-2 py-1">إعادة الحجم</button>
      </div>
      <div dir="ltr" className="max-w-full overflow-auto rounded-lg border border-slate-200" style={{maxHeight:440}}>
        <svg role="img" aria-label={view.title} viewBox={ [x,y,width,height].join(" ") } style={{width:zoom*100+"%",height:"auto",maxWidth:"none",display:"block",background:"#eaf7ff"}}>
          <defs><pattern id={"disputed-"+uid} width={font*0.6} height={font*0.6} patternUnits="userSpaceOnUse"><rect width="100%" height="100%" fill="#e9d5b8"/><path d={`M0 0L${font*0.6} ${font*0.6}`} stroke="#a78b65" strokeWidth={font*0.08}/></pattern></defs>
          {countries.map((c,i)=><path key={c.id} d={c.path} fill={c.id==="SAH"&&!view.history?"url(#disputed-"+uid+")":fill(c.id,i)} fillRule="evenodd" stroke="#64748b" strokeWidth={width/640} strokeLinejoin="round" strokeDasharray={view.history || c.id==="SAH"?width/180+" "+width/180:undefined}><title>{c.name}</title></path>)}
          {displayLabels.map(c=><text key={c.id} x={c.label[0]} y={c.label[1]} fontSize={c.id==="SAH"?font*0.7:font} textAnchor="middle" direction="rtl" fill="#172033" stroke="#fff" strokeWidth={font*0.16} paintOrder="stroke" fontWeight="bold">{c.name}</text>)}
          {view.labels?.map(([name,lx,ly])=><text key={name} x={lx} y={-ly} fontSize={font} textAnchor="middle" direction="rtl" fill="#17354d" stroke="white" strokeWidth={font*0.18} paintOrder="stroke" fontWeight="bold">{name}</text>)}
          {view.cities?.map(([name,lx,ly])=><g key={name}><circle cx={lx} cy={-ly} r={font*0.15} fill="#9f1239" stroke="white" strokeWidth={font*0.07}/><text x={lx+font*0.25} y={-ly+font*0.22} textAnchor="start" direction="ltr" fontSize={font*0.84} fill="#152338" stroke="white" strokeWidth={font*0.17} paintOrder="stroke" fontWeight="bold">{name}</text></g>)}
          <g transform={`translate(${right-font*1.2} ${y+font*1.5})`} fill="#334155"><path d={`M0 ${-font*0.7}L${font*0.3} ${font*0.3}L0 ${font*0.12}L${-font*0.3} ${font*0.3}Z`}/><text y={-font*0.9} fontSize={font*0.55} textAnchor="middle">ش</text></g>
        </svg>
      </div>
      {legend.length>0 && <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">{legend.map(c=><li key={c.id} className="flex items-center gap-1"><span aria-hidden="true" className="inline-block h-3 w-3 rounded-sm border border-slate-400" style={{background:fill(c.id,countries.indexOf(c))}}/>{c.name}{c.id==="SAH"?" (إقليم متنازع عليه)":""}</li>)}</ul>}
      {view.history ? <p className="mt-2 text-xs text-slate-600">المدن معالم تاريخية؛ الخطوط المتقطعة حدود معاصرة للاستئناس فقط، وليست حدود دول المرابطين أو الموحدين أو الحفصيين.</p> : <p className="mt-2 text-xs text-slate-600">الحدود معاصرة ومبسّطة، وقد تظهر مناطق متنازع عليها. الخريطة للتعلّم وليست مرجعاً قانونياً.</p>}
      <p className="mt-1 text-[11px] text-slate-500">المصدر: <a className="underline" href="https://www.naturalearthdata.com/" target="_blank" rel="noopener noreferrer">Natural Earth</a> — 1:{view.regional?"50":"110"} مليون.</p>
    </figure>
  );
}
