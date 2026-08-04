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
export async function extractText(file) {
  const { mimetype, buffer, originalname } = file;

  if (mimetype === "application/pdf") {
    const data = await pdf(buffer);
    return data.text;
  }

  if (mimetype === DOCX_MIME) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  throw new Error(
    `Unsupported file type "${mimetype}" for "${originalname}". ` +
      "Please upload a PDF (.pdf) or Word document (.docx)."
  );
}
