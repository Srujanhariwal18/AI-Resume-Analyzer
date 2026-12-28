import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
const assets = {
  ...Object.fromEntries(
    ["hin", "kan"].map((l) => [
      "ocr/" + l + ".traineddata.gz",
      "@tesseract.js-data/" + l + "/4.0.0_best_int/" + l + ".traineddata.gz",
    ]),
  ),
  "ocr/worker.min.js": "tesseract.js/dist/worker.min.js",
  "ocr/core.js": "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "ocr/eng.traineddata.gz":
    "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
  "language/en.aff": "dictionary-en/index.aff",
  "language/en.dic": "dictionary-en/index.dic",
  "language/LICENSE.txt": "dictionary-en/license",
};
const source = (name) => readFileSync(resolve("node_modules", assets[name]));
export default defineConfig({
  worker: { format: "es" },
  plugins: [
    react(),
    {
      name: "career-offline",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const name = req.url.split("?")[0].slice(1);
          if (!Object.hasOwn(assets, name)) return next();
          res.setHeader(
            "Content-Type",
            name.endsWith(".js")
              ? "application/javascript"
              : "application/octet-stream",
          );
          res.end(source(name));
        });
      },
      generateBundle() {
        for (const fileName of Object.keys(assets))
          this.emitFile({ type: "asset", fileName, source: source(fileName) });
      },
      writeBundle({ dir }) {
        const files = [
          "/index.html",
          "/icon.svg",
          "/journey.svg",
          "/app.webmanifest",
          ...Object.keys(assets).map((a) => "/" + a),
          ...readdirSync(resolve(dir, "assets"))
            .filter((name) => !name.startsWith("device.worker-"))
            .map((a) => "/assets/" + a),
        ];
        const template = readFileSync("offline-worker.js", "utf8");
        const hash = createHash("sha256").update(template);
        for (const f of files) hash.update(f).update(readFileSync(dir + f));
        writeFileSync(
          resolve(dir, "sw.js"),
          'const cacheName="careerlens-' +
            hash.digest("hex").slice(0, 14) +
            '", urls=' +
            JSON.stringify(files) +
            ";\n" +
            template,
        );
      },
    },
  ],
  test: { include: ["src/**/*.test.{js,jsx}"] },
  server: {
    port: 5173,
    proxy: { "/api": { target: "http://localhost:5000", changeOrigin: true } },
  },
});
