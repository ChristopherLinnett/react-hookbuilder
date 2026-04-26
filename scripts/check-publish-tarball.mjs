#!/usr/bin/env node
// Final publish gate: runs `npm pack --dry-run --json` and asserts the
// resulting tarball contains exactly the public surface and nothing
// internal. Any drift (e.g. `files` field accidentally widened, a stray
// build artefact picked up) fails before the real publish.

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

const forbiddenPatterns = [
  /^src\//,
  /^example\//,
  /^node_modules\//,
  /\.test\.[jt]sx?$/,
  /\.type-tests\.[jt]sx?$/,
  /^tsconfig.*\.json$/,
  /^vite\.config\./,
  /^vitest\.config\./,
  /^eslint\.config\./,
  /^\.prettierrc/,
  /^\.prettierignore$/,
  /^\.github\//,
  /^scripts\//,
  /^\.gitignore$/,
];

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
  for (const pattern of forbiddenPatterns) {
    if (pattern.test(path)) {
      failures.push(`tarball includes forbidden entry: ${path} (matches ${pattern})`);
    }
  }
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
