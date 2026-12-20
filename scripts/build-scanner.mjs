import { build } from "esbuild";
import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const dir = "public/ocr-runtime";
await mkdir(dir, { recursive: true });
await build({
  entryPoints: ["app/cards/scan-label.worker.ts"],
  outfile: dir + "/scan.js",
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2020",
  minify: true,
  alias: { "onnxruntime-web": "onnxruntime-web/wasm" },
  external: ["fs", "path", "crypto"],
});
for (const extension of ["wasm", "mjs"]) {
  const name = "ort-wasm-simd-threaded." + extension;
  await copyFile(require.resolve("onnxruntime-web/" + name), dir + "/" + name);
}

for (const [source, name] of [
  ["zxing-wasm/reader/zxing_reader.wasm", "zxing_reader.wasm"],
  ["tesseract.js/dist/worker.min.js", "worker.min.js"],
  ["tesseract.js/dist/worker.min.js.LICENSE.txt", "worker.min.js.LICENSE.txt"],
  ["tesseract.js-core/tesseract-core-lstm.wasm.js", "vie-core.wasm.js"],
]) {
  await copyFile(require.resolve(source), dir + "/" + name);
}
