import { unzipSync, strFromU8, zipSync, strToU8 } from "fflate";
export function save(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function docx(data) {
  let seen = false;
  const parts = unzipSync(data, {
    filter: (f) => {
      if (f.name !== "word/document.xml") return false;
      if (seen || f.originalSize > 4 * 1024 * 1024 || f.originalSize < 1)
        throw Error("Invalid or oversized Word document.");
      seen = true;
      return true;
    },
  });
  if (!seen) throw Error("Invalid DOCX.");
  const xml = strFromU8(parts["word/document.xml"]);
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw Error("Unsupported XML in DOCX.");
  const document = new DOMParser().parseFromString(xml, "application/xml");
  if (document.querySelector("parsererror"))
    throw Error("Invalid Word document.");
  return [...document.getElementsByTagNameNS("*", "p")]
    .map((p) => p.textContent)
    .join("\n");
}
export async function extract(
  file,
  status = () => {},
  lang = "eng",
  layout = [],
) {
  if (file.size > 5 * 1024 * 1024) throw Error("Choose a file under 5 MB.");
  const ext = file.name.split(".").pop().toLowerCase();
  let worker, task;
  const ocr = async (image, n) => {
    status("Reading scan " + n + " · Loading OCR…");
    if (!worker) {
      const { createWorker } = await import("tesseract.js");
      const base = location.origin + "/ocr";
      worker = await createWorker(lang, 1, {
        workerPath: base + "/worker.min.js",
        corePath: base + "/core.js",
        langPath: base,
        workerBlobURL: false,
        cacheMethod: "none",
        logger: ({ status: s, progress }) => {
          if (s === "recognizing text")
            status(
              "Reading scan " + n + " · " + Math.round(progress * 100) + "%",
            );
        },
      });
    }
    return (await worker.recognize(image)).data.text;
  };
  try {
    let text = "";
    status("Reading " + file.name);
    if (ext === "docx") text = docx(new Uint8Array(await file.arrayBuffer()));
    else if (ext === "txt") text = await file.text();
    else if (["png", "jpg", "jpeg"].includes(ext)) {
      const b = await createImageBitmap(file);
      try {
        if (b.width * b.height > 16000000)
          throw Error("Choose an image under 16 megapixels.");
      } finally {
        b.close();
      }
      text = await ocr(file, 1);
    } else if (ext === "pdf") {
      const pdf = await import("pdfjs-dist");
      pdf.GlobalWorkerOptions.workerSrc = (
        await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
      ).default;
      pdf.GlobalWorkerOptions.rendererSrc = (
        await import("pdfjs-dist/build/pdf.renderer.min.mjs?url")
      ).default;
      task = pdf.getDocument({
        data: new Uint8Array(await file.arrayBuffer()),
        isEvalSupported: false,
        maxImageSize: 16000000,
        stopAtErrors: true,
      });
      task.onPassword = (update) => update(new Error("Password protected"));
      const doc = await task.promise;
      if (doc.numPages > 20) throw Error("PDFs are limited to 20 pages.");
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n);
        const content = await page.getTextContent();
        const spans = content.items.filter((x) => x.str?.trim());
        const sizes = spans.map((x) => Math.round(x.height)).filter(Boolean);
        const gap = spans.some(
          (x, i) =>
            i &&
            Math.abs(x.transform[5] - spans[i - 1].transform[5]) < 3 &&
            x.transform[4] - spans[i - 1].transform[4] - spans[i - 1].width >
              60,
        );
        const ys = [
          ...new Set(spans.map((x) => Math.round(x.transform[5]))),
        ].sort((a, b) => b - a);
        const tight = ys.some((y, i) => i && ys[i - 1] - y < 6);
        layout.push(
          !spans.length
            ? "Scanned page"
            : new Set(spans.map((x) => x.fontName)).size +
                " font runs by face · " +
                (sizes.some((x) => x < 9)
                  ? "Small text detected"
                  : "No tiny text detected") +
                " · " +
                (gap ? "Possible columns or wide gaps" : "Single flow likely") +
                (tight ? " · Check tight spacing" : ""),
        );
        let line = content.items
          .map((i) =>
            i.str ? i.str + (i.hasEOL ? "\n" : " ") : i.hasEOL ? "\n" : "",
          )
          .join("");
        if (!line.trim()) {
          const canvas = document.createElement("canvas"),
            v = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({
            scale: Math.min(2.5, 2200 / Math.max(v.width, v.height)),
          });
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          await page.render({
            canvasContext: canvas.getContext("2d"),
            viewport,
          }).promise;
          line = await ocr(canvas, n);
          canvas.width = 0;
        }
        text += line.trim() + "\n";
        page.cleanup();
        if (text.length > 60000) break;
      }
    } else throw Error("Choose a PDF, DOCX, TXT, JPEG or PNG file.");
    text = text.trim();
    if (!text) throw Error("No readable text. Paste your resume instead.");
    if (text.length > 60000)
      throw Error("Please shorten the document to 60,000 characters.");
    return text;
  } catch (err) {
    if (
      /^(Choose |Please |PDFs |No readable |Invalid |Unsupported )/.test(
        err.message,
      )
    )
      throw err;
    throw Error(
      "Could not read this file. Check that it opens without a password or paste the text.",
    );
  } finally {
    await worker?.terminate();
    await task?.destroy();
    status("");
  }
}
export const escapeHTML = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export function exportDocx(text, headers) {
  const xml = (s) =>
    strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + s);
  const body = text
    .split("\n")
    .map(
      (line, i) =>
        "<w:p><w:r>" +
        (!i || headers.includes(line)
          ? '<w:rPr><w:b/><w:sz w:val="' + (i ? 25 : 34) + '"/></w:rPr>'
          : "") +
        '<w:t xml:space="preserve">' +
        escapeHTML(line) +
        "</w:t></w:r></w:p>",
    )
    .join("");
  return zipSync({
    "[Content_Types].xml": xml(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    ),
    "_rels/.rels": xml(
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    ),
    "word/document.xml": xml(
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
        body +
        "</w:body></w:document>",
    ),
  });
}
