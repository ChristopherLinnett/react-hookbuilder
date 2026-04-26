#!/usr/bin/env node
// Confirms ESLint actually rejects the deliberate rules-of-hooks violation
// in src/__lint__/fails.tsx. The regular `npm run lint` ignores that file;
// this script runs ESLint against it directly and inverts the exit code.

import { spawnSync } from "node:child_process";

const result = spawnSync(
  "npx",
  ["eslint", "--no-ignore", "src/__lint__/fails.tsx"],
  { stdio: "inherit", shell: false },
);

if (result.status === 0) {
  console.error(
    "lint-fixtures FAILED: expected ESLint to reject src/__lint__/fails.tsx, got exit 0",
  );
  process.exit(1);
}

console.log("lint-fixtures OK: ESLint correctly rejects the deliberate violation");
