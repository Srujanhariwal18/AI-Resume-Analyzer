const workerData = await new Promise((resolve) =>
  process.once("message", resolve),
);
const buffer = Buffer.from(workerData.bytes);
async function pdfText() {
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: buffer });
  try {
    if ((await parser.getInfo()).total > 20) throw Error();
    return (await parser.getText({ pageJoiner: "" })).text;
  } finally {
    await parser.destroy();
  }
}
async function docxText() {
  const { default: zip } = await import("yauzl");
  await new Promise((resolve, reject) =>
    zip.fromBuffer(buffer, { lazyEntries: true }, (err, archive) => {
      if (err) return reject(err);
      let total = 0,
        found = false;
      archive.on("error", reject);
      archive.on("end", () => (found ? resolve() : reject(Error())));
      archive.on("entry", (e) => {
        total += e.uncompressedSize;
        if (
          total > 20 * 1024 * 1024 ||
          archive.entryCount > 500 ||
          e.isEncrypted()
        )
          return reject(Error());
        if (e.fileName === "word/document.xml") found = true;
        archive.readEntry();
      });
      archive.readEntry();
    }),
  );
  const { default: mammoth } = await import("mammoth");
  return (await mammoth.extractRawText({ buffer })).value;
}
const text = await (workerData.pdf ? pdfText() : docxText());
process.send(text.trim());
