import { transformAsync } from "@babel/core";
import * as esbuild from "esbuild";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const mirror = path.join(root, ".gui-build");
const output = path.join(root, "dist", "gui.cjs");

// Every local module reachable from the GUI entry must be listed here so it
// can be transpiled (Solid JSX via babel-preset-solid) before bundling.
const entry = "src/gui.tsx";
const guiModules = [
  entry,
  "src/gui-contract.ts",
  "src/gui/helpers.ts",
  "src/config/defaults.ts",
  "src/config/types.ts",
];

const externals = [
  "solid-js",
  "solid-js/web",
  "solid-js/store",
  "@opencode/client/solid",
  "@opencode/plugin/gui/file",
  "@opencode/plugin/gui/review",
  "@opencode/plugin/gui/browser",
];

async function transpile(relativePath) {
  const sourcePath = path.join(root, relativePath);
  const code = await readFile(sourcePath, "utf8");
  const transformed = await transformAsync(code, {
    filename: sourcePath,
    presets: [
      ["babel-preset-solid", { generate: "dom", hydratable: false }],
      ["@babel/preset-typescript", { allExtensions: true, isTSX: true }],
    ],
    sourceMaps: false,
  });
  if (!transformed?.code) throw new Error(`Babel produced no output for ${relativePath}`);
  const targetPath = path.join(mirror, relativePath.replace(/\.(tsx|ts)$/, ".js"));
  await mkdir(path.dirname(targetPath), { recursive: true });
  await writeFile(targetPath, transformed.code);
  return targetPath;
}

try {
  await rm(mirror, { recursive: true, force: true });
  for (const modulePath of guiModules) {
    await transpile(modulePath);
  }

  const entryPoint = path.join(mirror, entry.replace(/\.(tsx|ts)$/, ".js"));
  await mkdir(path.dirname(output), { recursive: true });
  await esbuild.build({
    entryPoints: [entryPoint],
    bundle: true,
    outfile: output,
    format: "cjs",
    platform: "browser",
    external: externals,
    logLevel: "info",
  });
} finally {
  await rm(mirror, { recursive: true, force: true });
}

const bundle = await readFile(output, "utf8");
if (!bundle.includes("module.exports")) {
  throw new Error("dist/gui.cjs does not look like a CommonJS bundle");
}
console.log(`Built ${path.relative(root, output)}`);
