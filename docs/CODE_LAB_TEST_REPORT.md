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

## First hosted preview

Vercel build succeeded, and the hosted page and JavaScript example returned `Moyenne : 15`. Python and SQL failed to import their runtime scripts in the hosted preview despite passing locally. Explicit runtime preparation in the build command and postinstall is being added to avoid relying on the prebuild lifecycle. The hosted runtime checks must be repeated; do not merge based solely on the green Vercel build.
