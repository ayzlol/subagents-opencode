import { transformAsync } from "@babel/core"
import { spawnSync } from "node:child_process"
import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..")
const source = path.join(root, "src", "gui.tsx")
const temp = path.join(root, "src", ".gui.build.js")
const output = path.join(root, "dist", "gui.cjs")

const code = await readFile(source, "utf8")
const transformed = await transformAsync(code, {
  filename: source,
  presets: [
    ["babel-preset-solid", { generate: "dom", hydratable: false }],
    ["@babel/preset-typescript", { allExtensions: true, isTSX: true }],
  ],
  sourceMaps: false,
})

if (!transformed?.code) throw new Error("Babel produced no output for src/gui.tsx")

await mkdir(path.dirname(temp), { recursive: true })
await mkdir(path.dirname(output), { recursive: true })
await writeFile(temp, transformed.code)

const externals = [
  "solid-js",
  "solid-js/web",
  "solid-js/store",
  "@opencode/client/solid",
  "@opencode/plugin/gui/file",
  "@opencode/plugin/gui/review",
  "@opencode/plugin/gui/browser",
]
const args = ["build", temp, "--outfile", output, "--format", "cjs", "--target", "browser"]
for (const name of externals) args.push("--external", name)

const result = spawnSync("bun", args, { cwd: root, stdio: "inherit" })
await rm(temp, { force: true })

if (result.status !== 0) {
  throw new Error(`bun build failed with status ${result.status ?? "unknown"}`)
}

const bundle = await readFile(output, "utf8")
if (!bundle.includes("module.exports")) {
  throw new Error("dist/gui.cjs does not look like a CommonJS bundle")
}
console.log(`Built ${path.relative(root, output)}`)
