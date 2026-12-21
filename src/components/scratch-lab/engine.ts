export type Op = "move" | "turn" | "center" | "say" | "wait" | "set" | "change" | "repeat" | "if" | "penDown" | "penUp";
export type Block = { id: string; op: Op; value: number; text: string; body: Block[] };
export type Project = { version: 1; name: string; character: "robot" | "rocket" | "butterfly"; blocks: Block[] };
export type Stage = { x: number; y: number; angle: number; score: number; speech: string; pen: boolean; lines: {x1:number;y1:number;x2:number;y2:number}[] };
export const MAX_BLOCKS=120, MAX_DEPTH=5, MAX_STEPS=600;
export const initialStage = (): Stage => ({x:0,y:0,angle:0,score:0,speech:"",pen:false,lines:[]});
export const specs: Record<Op,{ar:string;fr:string;group:string;value?:number;min?:number;max?:number}> = {
 move:{ar:"تحرّك (خطوة)",fr:"Avancer (pas)",group:"motion",value:40,min:-200,max:200},
 turn:{ar:"استدر (درجة)",fr:"Tourner (degrés)",group:"motion",value:90,min:-360,max:360},
 center:{ar:"ارجع إلى الوسط",fr:"Revenir au centre",group:"motion"},
 say:{ar:"قل",fr:"Dire",group:"looks"},
 wait:{ar:"انتظر (ثانية)",fr:"Attendre (s)",group:"control",value:1,min:0,max:3},
 set:{ar:"عيّن score إلى",fr:"Mettre score à",group:"data",value:0,min:-1000,max:1000},
 change:{ar:"أضف إلى score",fr:"Ajouter à score",group:"data",value:1,min:-1000,max:1000},
 repeat:{ar:"كرّر (مرة)",fr:"Répéter (fois)",group:"control",value:4,min:1,max:30},
 if:{ar:"إذا كان score ≥",fr:"Si score ≥",group:"control",value:5,min:-1000,max:1000},
 penDown:{ar:"أنزل القلم",fr:"Stylo en bas",group:"pen"},
 penUp:{ar:"ارفع القلم",fr:"Relever le stylo",group:"pen"},
};
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
export const isContainer=(op:Op)=>op==="repeat"||op==="if";
export const countBlocks=(blocks:Block[]):number=>blocks.reduce((a,b)=>a+1+countBlocks(b.body),0);
export function makeBlock(op:Op,id:string):Block {return {id,op,value:specs[op].value??0,text:op==="say"?"Bonjour !":"",body:[]};}
export function example(kind:"square"|"score"|"hello"):Project {
 let i=0;const b=(op:Op,value?:number,text?:string,body:Block[]=[]):Block=>({...makeBlock(op,"example-"+(++i)),...(value===undefined?{}:{value}),...(text===undefined?{}:{text}),body});
 return {version:1,name:kind==="square"?"Carré":kind==="score"?"Score":"Bonjour",character:"robot",blocks:kind==="square"?[b("penDown"),b("repeat",4,undefined,[b("move",80),b("turn",90)]),b("penUp"),b("say",undefined,"Carré !")]:kind==="score"?[b("set",0),b("repeat",5,undefined,[b("change",1),b("move",20)]),b("if",5,undefined,[b("say",undefined,"Bravo !")])]:[b("move",50),b("say",undefined,"Bonjour !"),b("wait",1),b("turn",180),b("move",50)]};
}
export function validateProject(input:unknown):Project {
 let count=0;const ids=new Set<string>();
 const fail=()=>{throw new Error("Invalid project");};
 if(!input||typeof input!=="object")return fail() as never;
 const p=input as Record<string,unknown>;
 if(p.version!==1||typeof p.name!=="string"||p.name.length>80||!["robot","rocket","butterfly"].includes(String(p.character)))return fail() as never;
 function walk(raw:unknown,depth:number):Block[]{
  if(!Array.isArray(raw)||depth>MAX_DEPTH&&raw.length) return fail() as never;
  return raw.map((item:unknown)=>{
   if(++count>MAX_BLOCKS||!item||typeof item!=="object")return fail() as never;
   const q=item as Record<string,unknown>;
   if(typeof q.id!=="string"||q.id.length>100||ids.has(q.id)||typeof q.op!=="string"||!Object.prototype.hasOwnProperty.call(specs,q.op)||typeof q.value!=="number"||!Number.isFinite(q.value)||typeof q.text!=="string"||q.text.length>120||!Array.isArray(q.body))return fail() as never;
   const op=q.op as Op, spec=specs[op];ids.add(q.id);
   if(!isContainer(op)&&q.body.length)return fail() as never;
   return {id:q.id,op,value:clamp(Math.trunc(q.value),spec.min??0,spec.max??0),text:q.text,body:walk(q.body,depth+1)};
  });
 }
 return {version:1,name:p.name,character:p.character as Project["character"],blocks:walk(p.blocks,1)};
}
export type Frame = {stage:Stage;delay:number;id:string};
export function* runProject(project:Project):Generator<Frame>{
 const p=validateProject(project);let stage=initialStage(),steps=0;
 function* walk(blocks:Block[]):Generator<Frame>{
  for(const b of blocks){
   if(++steps>MAX_STEPS)throw new Error("STEP_LIMIT");
   let delay=180;
   switch(b.op){
    case "move":case "center":{
     const x=b.op==="center"?0:clamp(stage.x+Math.cos(stage.angle*Math.PI/180)*b.value,-200,200);
     const y=b.op==="center"?0:clamp(stage.y+Math.sin(stage.angle*Math.PI/180)*b.value,-120,120);
     stage={...stage,x,y,lines:stage.pen?[...stage.lines,{x1:stage.x,y1:stage.y,x2:x,y2:y}]:stage.lines};break;
    }
    case "turn":stage={...stage,angle:(stage.angle+b.value)%360};break;
    case "say":stage={...stage,speech:b.text};delay=650;break;
    case "wait":delay=b.value*1000;break;
    case "set":stage={...stage,score:b.value};break;
    case "change":stage={...stage,score:stage.score+b.value};break;
    case "penDown":stage={...stage,pen:true};break;
    case "penUp":stage={...stage,pen:false};break;
    case "repeat":case "if":delay=80;break;
   }
   yield {stage,delay,id:b.id};
   if(b.op==="if"&&stage.score>=b.value)yield* walk(b.body);
   if(b.op==="repeat")for(let i=0;i<b.value;i++){if(++steps>MAX_STEPS)throw new Error("STEP_LIMIT");yield* walk(b.body);}
  }
 }
 yield* walk(p.blocks);
}
