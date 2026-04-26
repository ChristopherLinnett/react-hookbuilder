#!/usr/bin/env node
// Validates the CI workflow file's structural shape so silent breakage of
// the matrix or step list (e.g. accidentally deleting `npm test` from the
// pipeline) is caught locally and in CI itself.

import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const workflowPath = resolve(root, ".github/workflows/ci.yml");

const requiredNodeVersions = ["20.x", "22.x"];
const requiredStepCommands = [
  "npm ci",
  "npm run typecheck",
  "npm run lint",
  "npm run lint:fixtures",
  "npm run format:check",
  "npm test",
  "npm run build",
  "node scripts/verify-dist.mjs",
];

export function checkCIYaml() {
  const yaml = parse(readFileSync(workflowPath, "utf8"));

  // YAML's `on:` key is parsed as boolean `true` because of the YAML 1.1
  // truthy alias. The actual key in the parsed object is `true`.
  const triggers = yaml.on ?? yaml[true];
  if (!triggers || !("push" in triggers) || !("pull_request" in triggers)) {
    throw new Error("ci.yml: must declare both `push` and `pull_request` triggers");
  }

  const job = yaml.jobs?.verify;
  if (!job) throw new Error("ci.yml: missing job `verify`");

  const versions = job.strategy?.matrix?.["node-version"] ?? [];
  for (const v of requiredNodeVersions) {
    if (!versions.includes(v)) {
      throw new Error(`ci.yml: matrix must include node-version ${v}`);
    }
  }

  const runCommands = (job.steps ?? [])
    .map((step) => step.run)
    .filter((run) => typeof run === "string")
    .map((run) => run.trim());

  for (const required of requiredStepCommands) {
    if (!runCommands.some((cmd) => cmd === required)) {
      throw new Error(`ci.yml: missing required step \`run: ${required}\``);
    }
  }

  return {
    versions,
    stepCount: job.steps.length,
    runCount: runCommands.length,
  };
}

// Cross-platform direct-execution guard: compare the resolved filesystem
// paths rather than stringly comparing `file://${argv[1]}`, which never
// matches on Windows (different path separators + URL escaping).
if (
  process.argv[1] &&
  resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])
) {
  try {
    const summary = checkCIYaml();
    console.log(
      `check-ci-yaml OK: matrix=${summary.versions.join(",")} steps=${summary.stepCount} run=${summary.runCount}`,
    );
  } catch (e) {
    console.error(`check-ci-yaml FAILED: ${e.message}`);
    process.exit(1);
  }
}
