import { fork } from "node:child_process";
import { fail } from "../security.js";
let busy = 0;
export async function extract(file) {
  if (file.size > 5242880) throw fail(413, "Maximum file size is 5 MB.");
  const pdf =
    /\.pdf$/i.test(file.originalname) &&
    file.buffer.subarray(0, 5).toString() === "%PDF-";
  const word =
    /\.docx$/i.test(file.originalname) &&
    file.buffer.length >= 4 &&
    file.buffer.readUInt32LE(0) === 0x04034b50;
  if (!pdf && !word) throw fail(400, "Choose a valid PDF or DOCX file.");
  if (busy >= 4) throw fail(503, "Document processing is busy. Please retry.");
  const worker = fork(new URL("./parser.js", import.meta.url), [], {
    execArgv: ["--max-old-space-size=192"],
    serialization: "advanced",
    windowsHide: true,
    env: { SystemRoot: process.env.SystemRoot, TEMP: process.env.TEMP },
    stdio: ["ignore", "ignore", "ignore", "ipc"],
  });
  busy++;
  let timer;
  try {
    const text = await new Promise((resolve, reject) => {
      const invalid = () =>
        reject(
          fail(
            422,
            "Unreadable, encrypted or overly complex document. Try a simpler PDF or paste the text.",
          ),
        );
      timer = setTimeout(invalid, 12000);
      worker.once("message", resolve);
      worker.once("error", invalid);
      worker.once("exit", invalid);
      worker.send({ pdf, bytes: file.buffer }, (err) => {
        if (err) invalid();
      });
    });
    if (!pdf && !text)
      throw fail(422, "No text in this DOCX. Upload a PDF or paste the text.");
    if (text.length > 60000)
      throw fail(413, "Resume exceeds 60,000 characters.");
    return {
      text,
      pdf: pdf ? file.buffer : null,
      name: file.originalname.slice(0, 160),
    };
  } finally {
    clearTimeout(timer);
    worker.kill();
    busy--;
  }
}
