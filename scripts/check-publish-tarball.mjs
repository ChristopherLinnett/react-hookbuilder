#!/usr/bin/env node
// Final publish gate: runs `npm pack --dry-run --json` and asserts the
// resulting tarball contains EXACTLY the public surface and nothing else.
// Strategy is allowlist-based: every path in the tarball must either be a
// required entry or match an explicitly-allowed extra pattern (currently
// just sourcemaps). Anything unrecognised fails the gate.

import { spawnSync } from "node:child_process";

const MAX_UNPACKED_BYTES = 50 * 1024;

const requiredEntries = [
  "package.json",
  "README.md",
  "LICENSE",
  "dist/index.js",
  "dist/index.cjs",
  "dist/index.d.ts",
];

// Patterns for files that are allowed in the tarball but not required.
// Keep this list small and explicit; widening it is the same gravity as
// adding a new public artefact.
const allowedExtraPatterns = [/^dist\/.+\.map$/];

const proc = spawnSync("npm", ["pack", "--dry-run", "--json"], {
  encoding: "utf8",
  shell: false,
});

if (proc.status !== 0) {
  console.error("check-publish-tarball FAILED: npm pack exited", proc.status);
  console.error(proc.stderr);
  process.exit(1);
}

const [packed] = JSON.parse(proc.stdout);
const paths = packed.files.map((f) => f.path);

const failures = [];

for (const required of requiredEntries) {
  if (!paths.includes(required)) {
    failures.push(`tarball missing required entry: ${required}`);
  }
}

for (const path of paths) {
  if (requiredEntries.includes(path)) continue;
  if (allowedExtraPatterns.some((pattern) => pattern.test(path))) continue;
  failures.push(`tarball includes unexpected entry: ${path} (not in allowlist)`);
}

if (packed.unpackedSize > MAX_UNPACKED_BYTES) {
  failures.push(
    `tarball unpacked size ${packed.unpackedSize} bytes exceeds cap of ${MAX_UNPACKED_BYTES} bytes`,
  );
}

if (failures.length > 0) {
  console.error("check-publish-tarball FAILED:");
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(
  `check-publish-tarball OK: ${packed.entryCount} entries, ${packed.unpackedSize} bytes unpacked`,
);
