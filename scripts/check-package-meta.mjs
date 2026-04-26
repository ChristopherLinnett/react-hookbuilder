#!/usr/bin/env node
// Asserts the npm-publish metadata fields are populated. Catches accidental
// regressions (e.g. someone clearing `repository` while resolving a merge
// conflict) before they reach a real publish.

import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));

const requirements = [
  ["name", (v) => typeof v === "string" && v.length > 0],
  ["version", (v) => typeof v === "string" && /^\d+\.\d+\.\d+/.test(v)],
  ["description", (v) => typeof v === "string" && v.length > 10],
  ["license", (v) => typeof v === "string" && v.length > 0],
  ["author", (v) => v && typeof v === "object" && v.name && v.email],
  ["repository", (v) => v && typeof v === "object" && v.url?.includes("github.com")],
  ["bugs", (v) => v && typeof v === "object" && v.url?.includes("issues")],
  ["homepage", (v) => typeof v === "string" && v.startsWith("https://")],
  ["keywords", (v) => Array.isArray(v) && v.length >= 3],
  ["engines", (v) => v && typeof v.node === "string"],
  ["main", (v) => typeof v === "string" && v.startsWith("./dist/")],
  ["module", (v) => typeof v === "string" && v.startsWith("./dist/")],
  ["types", (v) => typeof v === "string" && v.startsWith("./dist/")],
  ["exports", (v) => v && typeof v === "object" && v["."] != null],
  ["files", (v) => Array.isArray(v) && v.includes("dist")],
  ["peerDependencies", (v) => v?.react != null],
];

const failures = [];
for (const [field, predicate] of requirements) {
  if (!predicate(pkg[field])) {
    failures.push(`field \`${field}\` missing or invalid`);
  }
}

if (failures.length > 0) {
  console.error("check-package-meta FAILED:");
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(`check-package-meta OK: ${requirements.length} fields validated`);
