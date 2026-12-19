import { mkdir, copyFile } from "node:fs/promises";
import { resolve, join } from "node:path";

const assets = {
  pyodide: ["pyodide.js", "pyodide.asm.js", "pyodide.asm.wasm", "pyodide-lock.json", "python_stdlib.zip"],
  "sql.js": ["dist/sql-wasm.js", "dist/sql-wasm.wasm", "LICENSE"],
};
for (const [pkg, files] of Object.entries(assets)) {
  const target = resolve("public/code-runtime", pkg);
  await mkdir(target, { recursive: true });
  for (const file of files) {
    await copyFile(resolve("node_modules", pkg, file), join(target, file.split("/").pop()));
  }
}
