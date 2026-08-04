import pdf from "pdf-parse";
import mammoth from "mammoth";

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/**
 * Extract plain text from an uploaded file buffer.
 *
 * @param {{ mimetype: string, buffer: Buffer, originalname: string }} file
 *   The file object provided by multer (memoryStorage).
 * @returns {Promise<string>} Extracted plain text.
 * @throws {Error} If the file type is not PDF or DOCX.
 */
export async function extractFileDetails(file) {
  const { mimetype, buffer, originalname } = file;
  const fileBase64 = buffer ? buffer.toString("base64") : "";

  if (mimetype === "application/pdf") {
    let text = "";
    try {
      const data = await pdf(buffer);
      text = data.text || "";
    } catch (_err) {
      text = "";
    }
    return { text, fileBase64, mimeType: mimetype, originalname };
  }

  if (mimetype === DOCX_MIME) {
    const result = await mammoth.extractRawText({ buffer });
    return { text: result.value || "", fileBase64, mimeType: mimetype, originalname };
  }

  throw new Error(
    `Unsupported file type "${mimetype}" for "${originalname}". ` +
      "Please upload a PDF (.pdf) or Word document (.docx)."
  );
}

export async function extractText(file) {
  const details = await extractFileDetails(file);
  return details.text;
}

