#!/usr/bin/env node
// Publish gate: fail loudly if `npm run build` produced a tarball that would
// ship missing entry files or a .d.ts stripped of its public exports. Cheaper
// to catch here than to discover post-publish that consumers can't import.

import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = resolve(root, "dist");

const expectedExports = ["HookBuilder", "HookBuilderProps", "AnyHook"];

const distSpec = [
  { name: "index.js" },
  { name: "index.cjs" },
  { name: "index.d.ts", mustExport: expectedExports },
];

const failures = [];

for (const { name, mustExport } of distSpec) {
  const filePath = resolve(dist, name);
  if (!existsSync(filePath)) {
    failures.push(`missing: dist/${name}`);
    continue;
  }
  if (statSync(filePath).size === 0) {
    failures.push(`empty: dist/${name}`);
    continue;
  }
  if (!mustExport) continue;

  const contents = readFileSync(filePath, "utf8");
  for (const symbol of mustExport) {
    if (!isExported(contents, symbol)) {
      failures.push(`dist/${name} does not export symbol: ${symbol}`);
    }
  }
}

if (failures.length > 0) {
  console.error("verify-dist FAILED:");
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(
  `verify-dist OK: dist/index.{js,cjs,d.ts} present and export ${expectedExports.join(", ")}`,
);

function isExported(source, symbol) {
  // Match `export ... Symbol` (declarations) or `export { ..., Symbol, ... }`
  // (re-exports). Bare mentions in comments or unrelated identifiers do not pass.
  const decl = new RegExp(
    `export\\s+(?:declare\\s+)?(?:default\\s+)?(?:async\\s+)?(?:function|class|const|let|var|type|interface|enum)\\s+${symbol}\\b`,
  );
  const reexport = new RegExp(`export\\s*(?:type\\s*)?\\{[^}]*\\b${symbol}\\b[^}]*\\}`);
  return decl.test(source) || reexport.test(source);
}
