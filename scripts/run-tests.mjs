import { spawnSync } from "node:child_process";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const buildDir = await mkdtemp(path.join(os.tmpdir(), "opencode-subagents-test-"));

const tscBin = path.join(root, "node_modules", "typescript", "bin", "tsc");
const compile = spawnSync(
  process.execPath,
  [
    tscBin,
    "src/core/runner.ts",
    "src/core/run-tool.ts",
    "src/core/summary.ts",
    "src/core/agents.ts",
    "src/config/validate.ts",
    "src/config/defaults.ts",
    "src/config/store.ts",
    "src/config/types.ts",
    "src/ui/model-catalog.ts",
    "src/ui/agent-form-state.ts",
    "--outDir",
    buildDir,
    "--module",
    "nodenext",
    "--target",
    "es2022",
    "--moduleResolution",
    "nodenext",
    "--strict",
    "--skipLibCheck",
  ],
  { cwd: root, stdio: "inherit" },
);
if (compile.status !== 0) {
  await rm(buildDir, { recursive: true, force: true });
  process.exit(compile.status ?? 1);
}

let exitCode = 1;
try {
  const testDir = path.join(root, "tests");
  const testFiles = (await readdir(testDir))
    .filter((name) => name.endsWith(".test.mjs"))
    .sort()
    .map((name) => path.join(testDir, name));
  const run = spawnSync(process.execPath, ["--test", ...testFiles], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, SUBAGENTS_BUILD_DIR: buildDir },
  });
  exitCode = run.status ?? 1;
} finally {
  if (process.env.TEST_KEEP !== "1") {
    await rm(buildDir, { recursive: true, force: true });
  } else {
    console.log(`kept build dir: ${buildDir}`);
  }
}
process.exit(exitCode);
