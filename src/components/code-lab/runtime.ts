export type Language = "python" | "javascript" | "html" | "css" | "sql";

export const examples: Record<Language, { label: string; extension: string; starter: string; exercise: string }> = {
  python: {
    label: "Python", extension: "py",
    starter: 'nom = "Ahmed"\na = 12\nb = 8\nprint("Bonjour", nom)\nprint("Somme =", a + b)',
    exercise: "غيّر العددين a وb، ثم احسب المجموع والفرق والجداء باستعمال print.",
  },
  javascript: {
    label: "JavaScript", extension: "js",
    starter: 'const notes = [12, 15, 18];\nconst moyenne = notes.reduce((s, n) => s + n, 0) / notes.length;\nconsole.log("Moyenne :", moyenne);',
    exercise: "أضف عددًا إلى القائمة واحسب المعدل. لعرض نتيجة استعمل console.log.",
  },
  html: {
    label: "HTML", extension: "html",
    starter: '<h1>Bienvenue !</h1>\n<p>Ma première page web.</p>\n<ul>\n  <li>HTML</li>\n  <li>CSS</li>\n</ul>',
    exercise: "أضف عنوانًا وفقرة وقائمة إلى صفحتك. المعاينة هنا ثابتة دون سكربتات.",
  },
  css: {
    label: "CSS", extension: "css",
    starter: 'body {\n  font-family: sans-serif;\n  background: #ecfdf5;\n  padding: 24px;\n}\nh1 { color: #0f766e; }\n.card {\n  background: white;\n  padding: 16px;\n  border-radius: 12px;\n}',
    exercise: "غيّر اللون والمسافات وحواف البطاقة في المعاينة.",
  },
  sql: {
    label: "SQL", extension: "sql",
    starter: 'CREATE TABLE eleves (nom TEXT, note INTEGER);\nINSERT INTO eleves VALUES (\'Ahmed\', 15), (\'Meriem\', 18), (\'Sami\', 12);\nSELECT nom, note FROM eleves WHERE note >= 15 ORDER BY note DESC;',
    exercise: "غيّر الشرط WHERE، ثم جرّب AVG(note). تبدأ كل عملية تشغيل بقاعدة فارغة.",
  },
};

export const MAX_CODE = 20000;
export const MAX_INPUT = 4000;
export const MAX_OUTPUT = 24000;
export const DOWNLOAD_LIMIT_MS = 120000;
export const RUN_LIMIT: Record<Language, number> = { python: 45000, javascript: 6000, sql: 20000, html: 0, css: 0 };

export type RuntimeLanguage = "python" | "sql";
export type RuntimeBundle = Record<string, ArrayBuffer>;

const RUNTIME_ASSETS: Record<RuntimeLanguage, { base: string; files: { name: string; wasm?: boolean }[] }> = {
  sql: {
    base: "/code-runtime/sql.js/",
    files: [{ name: "sql-wasm.js" }, { name: "sql-wasm.wasm", wasm: true }],
  },
  python: {
    base: "/code-runtime/pyodide/",
    files: [
      { name: "pyodide.js" },
      { name: "pyodide.asm.js" },
      { name: "pyodide.asm.wasm", wasm: true },
      { name: "pyodide-lock.json" },
      { name: "python_stdlib.zip" },
    ],
  },
};

const runtimeCache: Partial<Record<RuntimeLanguage, Promise<RuntimeBundle>>> = {};

/** Fetch pinned local WASM runtime assets lazily from the authenticated parent origin
 * so opaque null-origin sandboxed workers never fail on SSO/cross-origin importScripts.
 */
export async function loadRuntimeAssets(lang: RuntimeLanguage, signal?: AbortSignal): Promise<RuntimeBundle> {
  let pending = runtimeCache[lang];
  if (!pending) {
    const spec = RUNTIME_ASSETS[lang];
    pending = (async () => {
      const entries = await Promise.all(
        spec.files.map(async (file) => {
          const res = await fetch(spec.base + file.name, {
            credentials: "same-origin",
            cache: "default",
            signal,
          });
          const contentType = res.headers.get("content-type") || "";
          if (!res.ok || contentType.includes("text/html")) {
            throw new Error(`تعذّر تحميل ملف المحرك (${file.name}) [${res.status}].`);
          }
          const buf = await res.arrayBuffer();
          if (file.wasm) {
            const magic = new Uint8Array(buf, 0, Math.min(4, buf.byteLength));
            if (magic.length < 4 || magic[0] !== 0x00 || magic[1] !== 0x61 || magic[2] !== 0x73 || magic[3] !== 0x6d) {
              throw new Error(`ملف WebAssembly غير صالح (${file.name}).`);
            }
          }
          return [file.name, buf] as const;
        })
      );
      return Object.fromEntries(entries);
    })().catch((err) => {
      if (runtimeCache[lang] === pending) delete runtimeCache[lang];
      throw err;
    });
    runtimeCache[lang] = pending;
  }
  return pending;
}

export function cloneRuntimeBundle(bundle: RuntimeBundle): { copy: RuntimeBundle; transfer: ArrayBuffer[] } {
  const copy: RuntimeBundle = {};
  const transfer: ArrayBuffer[] = [];
  for (const [name, buf] of Object.entries(bundle)) {
    const cloned = buf.slice(0);
    copy[name] = cloned;
    transfer.push(cloned);
  }
  return { copy, transfer };
}

const workerProgram = String.raw`
"use strict";
let count = 0;
const send = self.postMessage.bind(self);
const format = v => {
  if (typeof v === "string") return v;
  try { return JSON.stringify(v) ?? String(v); } catch { return String(v); }
};
function emit(...values) {
  if (count >= 24000) return;
  const line = values.map(format).join(" ").slice(0, Math.min(4000, 24000-count));
  count += line.length + 1;
  send({kind:"line",text:line});
}
function importBlobScript(buffer) {
  const url = URL.createObjectURL(new Blob([buffer], { type: "text/javascript" }));
  try { importScripts(url); } finally { URL.revokeObjectURL(url); }
}
self.onmessage = async ({data}) => {
  try {
    const {language, code, input, assets} = data;
    if (language === "javascript") {
      console.log = console.info = console.warn = console.error = emit;
      const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
      await new AsyncFunction(code)();
    } else if (language === "python") {
      if (!assets || !assets["pyodide.js"] || !assets["pyodide.asm.js"] || !assets["pyodide.asm.wasm"] || !assets["pyodide-lock.json"] || !assets["python_stdlib.zip"]) {
        throw new Error("Python runtime assets missing");
      }
      importBlobScript(assets["pyodide.js"]);
      importBlobScript(assets["pyodide.asm.js"]);
      const VIRTUAL_BASE = "https://rafiqi-runtime.invalid/pyodide/";
      const virtualMap = {
        [VIRTUAL_BASE + "pyodide-lock.json"]: { buf: assets["pyodide-lock.json"], type: "application/json" },
        [VIRTUAL_BASE + "python_stdlib.zip"]: { buf: assets["python_stdlib.zip"], type: "application/zip" },
        [VIRTUAL_BASE + "pyodide.asm.wasm"]: { buf: assets["pyodide.asm.wasm"], type: "application/wasm" },
      };
      const origFetch = self.fetch;
      self.fetch = async (resource) => {
        const url = typeof resource === "string" ? resource : (resource && (resource.url || resource.href)) || String(resource || "");
        const entry = virtualMap[url];
        if (entry) {
          return new Response(entry.buf, { status: 200, headers: { "Content-Type": entry.type } });
        }
        throw new TypeError("Network access is disabled in Code Lab");
      };
      let py;
      try {
        py = await loadPyodide({ indexURL: VIRTUAL_BASE });
      } finally {
        self.fetch = origFetch;
      }
      let lines = input ? input.split(/\r?\n/) : [];
      py.setStdin({stdin:()=>lines.length ? lines.shift() : undefined});
      py.setStdout({batched:emit}); py.setStderr({batched:emit});
      const result = await py.runPythonAsync(code);
      if (result !== undefined && result !== null) {
        if (typeof result === "object" && typeof result.destroy === "function") {
          try { emit(String(result)); } finally { result.destroy(); }
        } else emit(result);
      }
    } else if (language === "sql") {
      if (!assets || !assets["sql-wasm.js"] || !assets["sql-wasm.wasm"]) {
        throw new Error("SQL runtime assets missing");
      }
      importBlobScript(assets["sql-wasm.js"]);
      const SQL = await initSqlJs({ wasmBinary: new Uint8Array(assets["sql-wasm.wasm"]) });
      const db = new SQL.Database();
      try {
        const results = db.exec(code);
        for (const result of results) {
          emit(result.columns.join(" | "));
          for (const row of result.values.slice(0,200)) emit(row.map(v=>v===null?"NULL":format(v)).join(" | "));
          if (result.values.length>200) emit("... (200 rows maximum)");
        }
        if (!results.length) emit("OK");
      } finally { db.close(); }
    } else throw new Error("Unsupported language");
    send({kind:"done"});
  } catch (e) {
    send({kind:"error",text:String(e && (e.stack || e.message) || e).slice(0,4000)});
  }
};
`;

/** The frame has an opaque origin (sandbox allow-scripts, never allow-same-origin).
 * All network access is blocked (connect-src 'none'); runtime assets are transferred
 * in-memory from the parent page after lazy on-demand fetch.
 * User code is sent via postMessage, never interpolated into HTML.
 */
export function executionFrame(nonce: string, parentOrigin: string): string {
  const escaped = (value: string) => JSON.stringify(value).replace(/</g,"\\u003c");
  const csp = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'";
  return '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' + csp + '"><script>'
    + 'const token='+escaped(nonce)+',parentOrigin='+escaped(parentOrigin)+',source='+escaped(workerProgram)+';'
    + 'let started=false,worker=null; const send=(m)=>parent.postMessage({...m,token},parentOrigin);'
    + 'addEventListener("message",e=>{if(e.source!==parent||e.origin!==parentOrigin||e.data?.token!==token)return;'
    + 'if(e.data.kind==="stop"){if(worker){worker.terminate();worker=null;}return;}'
    + 'if(started||e.data.kind!=="run")return;started=true;'
    + 'try{const url=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));worker=new Worker(url);URL.revokeObjectURL(url);'
    + 'let size=0, messages=0; worker.onmessage=({data:m})=>{if(++messages>1200){worker?.terminate();worker=null;send({kind:"error",text:"Output limit exceeded"});return;}'
    + 'if(m?.kind==="line"&&typeof m.text==="string"){if(size<24000){const text=m.text.slice(0,Math.min(4000,24000-size));size+=text.length+1;send({kind:"line",text});}}'
    + 'else if(m?.kind==="done"||m?.kind==="error"){worker?.terminate();worker=null;send({kind:m.kind,text:typeof m.text==="string"?m.text.slice(0,4000):""});}};'
    + 'worker.onerror=(ev)=>{worker?.terminate();worker=null;send({kind:"error",text:(ev&&ev.message)||"Worker failed to start"});};'
    + 'const p=e.data.payload; const tr=p&&p.assets?Object.values(p.assets).filter(v=>v instanceof ArrayBuffer):[];'
    + 'worker.postMessage(p,tr);'
    + '}catch(err){send({kind:"error",text:String(err)});}});send({kind:"ready"});'
    + '</script>';
}

export function previewDocument(lang: "css" | "html", code: string): string {
  // HTML/CSS only: no scripts, network, forms, embeds or same-origin access.
  const csp = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; object-src 'none'";
  const css = lang === "css" ? code.replace(/<\/style/gi, "<\\/style") : "";
  const body = lang === "html" ? code : '<h1>Bienvenue !</h1><div class="card"><p>Ma première carte CSS.</p></div>';
  return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="'+csp+'"><style>body{font:16px system-ui;margin:16px;overflow-wrap:anywhere}img{max-width:100%}</style><style>'+css+'</style></head><body>'+body+'</body></html>';
}
