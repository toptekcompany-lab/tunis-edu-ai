# Code Lab preview review

This is a preview-only feature. No production merge was performed. No AI keys, database migrations, authentication or subscriptions are changed.

## Local verification

- `npx tsc --noEmit` and `npm run build`: passed.
- Chromium, mobile viewport 390 × 844: all 14 browser checks passed (Python, JavaScript, SQLite, HTML, CSS, page width, draft persistence, timeout, stop, JS isolation, error handling, Python input, Python network isolation, HTML script blocking).
- To repeat: install Python Playwright and Chromium (`python -m pip install playwright`, `python -m playwright install chromium`), run `npm ci`, `npm run build`, `npm run start -- -p 3034`, then `python tests/code-lab-e2e.py`. Optionally set `CHROMIUM_PATH` or `CODE_LAB_TEST_URL`.
- Real Android/iOS devices, Safari, and hosted preview still need verification before release. The security checks cover specific browser behavior, not a comprehensive penetration test.
- npm audit reported pre-existing advisories; review these before public release rather than silently upgrading unrelated dependencies.

## Runtime and scope

Python uses Pyodide 0.27.7 (MPL-2.0, https://github.com/pyodide/pyodide/tree/0.27.7); SQL uses sql.js 1.13.0 (MIT, https://github.com/sql-js/sql.js/tree/v1.13.0). The runtime assets are copied from pinned npm dependencies at build time. SQL license is copied into the runtime directory. Python's initial download is approximately 14 MB. These assets are requested only when needed. Check upstream license and third-party notices before release.

HTML/CSS previews are intentionally static; JavaScript executes separately in an isolated worker. Python packages needing extra downloads are not supported. Blockly/Scratch, a dedicated pseudocode interpreter, and AI code correction are not part of this preview.

## Root Cause & Fix for Hosted Preview (`importScripts` Error)

- **Root Cause:** `CodeLab` executes user code inside an opaque-origin `<iframe sandbox="allow-scripts">` (`origin === "null"`) and a `blob:` Web Worker. Uncredentialed `importScripts()` / `fetch()` requests from that `blob:null` worker toward Vercel Preview (`/code-runtime/pyodide/pyodide.js` and `/code-runtime/sql.js/sql-wasm.js`) did not carry Vercel Deployment Protection cookies, causing Vercel to reply `302 Found -> https://vercel.com/sso-api?...`, which was blocked by the worker's strict `script-src` CSP and surfaced as `NetworkError: Failed to execute 'importScripts' on 'WorkerGlobalScope'`.
- **Fix Implemented:**
  - `src/components/code-lab/runtime.ts`: Added `loadRuntimeAssets` (lazy, on-demand fetch with `credentials: "same-origin"` from the authenticated parent origin, content-type & WASM magic-byte validation, and session RAM cache with safe error eviction) plus `cloneRuntimeBundle` for zero-copy transferable `ArrayBuffer` handoff into the sandboxed iframe/worker. Tightened worker CSP to `connect-src 'none'` and added instant `stop` (`worker.terminate()`).
  - `src/components/code-lab/CodeLab.tsx`: Added `"loading"` state feedback, `AbortController` download cancellation (120s slow-network download budget separated from the execution timeout `RUN_LIMIT`), `autoComplete="off"` on the mobile editor, and explicit `"stop"` termination before clearing the frame.
  - `tests/code-lab-e2e.py`: Added assertions for lazy loading (0 runtime bytes on page load and JavaScript runs), cached reruns, SQL isolated error check, file download (`rafiqi-code.js`), and Vercel share-cookie navigation support.
- **Verification Scope:** `npm ci`, `npx tsc --noEmit`, `npm run build`, and mobile Chromium (`390×844`) end-to-end checks against `next start` all passed after the final code edit (real physical Android/iOS Safari hardware remains unverified in this environment; `.js` browser file download dialog triggered cleanly and was intercepted by the automated browser policy).
