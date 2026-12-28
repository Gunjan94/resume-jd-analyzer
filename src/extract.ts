export const MAX_FILE_BYTES = 8 * 1024 * 1024;
export const MAX_TEXT_CHARS = 300_000;
export const MAX_PDF_PAGES = 30;
const MAX_DOCX_XML_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_EXTENSIONS = [".txt", ".md", ".pdf", ".docx"];

export const TOO_MUCH_TEXT = `That file has too much text (over ${MAX_TEXT_CHARS.toLocaleString("en-US")} characters). Paste only the relevant part instead.`;

export class FileExtractionError extends Error {}

function extension(name: string): string {
  const index = name.lastIndexOf(".");
  return index >= 0 ? name.slice(index).toLowerCase() : "";
}

/**
 * Total uncompressed size of the XML parts of a DOCX, read from the zip central
 * directory without inflating anything. Returns 0 if the file is not a zip, so
 * the DOCX reader can report its own error.
 */
function docxXmlBytes(buffer: ArrayBuffer): number {
  const view = new DataView(buffer);
  const searchFrom = Math.max(0, buffer.byteLength - 22 - 0xffff);
  let end = -1;
  for (let at = buffer.byteLength - 22; at >= searchFrom; at -= 1) {
    if (view.getUint32(at, true) === 0x06054b50) {
      end = at;
      break;
    }
  }
  if (end < 0) return 0;
  const entries = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  let total = 0;
  for (let index = 0; index < entries && at + 46 <= buffer.byteLength && view.getUint32(at, true) === 0x02014b50; index += 1) {
    const nameLength = view.getUint16(at + 28, true);
    const extraLength = view.getUint16(at + 30, true);
    const commentLength = view.getUint16(at + 32, true);
    if (at + 46 + nameLength > buffer.byteLength) break;
    const name = new TextDecoder().decode(new Uint8Array(buffer, at + 46, nameLength));
    if (name.startsWith("word/") && name.endsWith(".xml")) total += view.getUint32(at + 24, true);
    at += 46 + nameLength + extraLength + commentLength;
  }
  return total;
}

export async function extractTextFromFile(file: File): Promise<string> {
  if (file.size > MAX_FILE_BYTES) {
    throw new FileExtractionError("Choose a file smaller than 8 MB.");
  }
  const ext = extension(file.name);
  let text = "";
  if (ext === ".txt" || ext === ".md") {
    text = await file.text();
  } else if (ext === ".pdf") {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
    const data = new Uint8Array(await file.arrayBuffer());
    const document = await pdfjs.getDocument({ data }).promise;
    try {
      if (document.numPages > MAX_PDF_PAGES) {
        throw new FileExtractionError(
          `That PDF has ${document.numPages} pages. RoleFit reads up to ${MAX_PDF_PAGES}. Paste the relevant pages instead.`,
        );
      }
      const pages: string[] = [];
      for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
        const page = await document.getPage(pageNumber);
        const content = await page.getTextContent();
        let pageText = "";
        for (const item of content.items) {
          if (!("str" in item)) continue;
          pageText += item.str;
          pageText += item.hasEOL ? "\n" : " ";
        }
        pages.push(pageText.trim());
      }
      text = pages.join("\n");
    } finally {
      await document.destroy();
    }
  } else if (ext === ".docx") {
    const buffer = await file.arrayBuffer();
    if (docxXmlBytes(buffer) > MAX_DOCX_XML_BYTES) {
      throw new FileExtractionError(
        "That DOCX holds far more document data than a normal resume (over 5 MB of XML). Export it as a PDF or paste the text instead.",
      );
    }
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    text = result.value;
  } else {
    throw new FileExtractionError("Choose a PDF, DOCX, TXT or Markdown file. Older .doc files are not supported.");
  }

  const cleaned = text.replace(/\u0000/g, " ").trim();
  if (cleaned.length < 40) {
    throw new FileExtractionError(
      "There is not enough readable text in that file. If it is a scanned PDF, paste the text instead.",
    );
  }
  if (cleaned.length > MAX_TEXT_CHARS) {
    throw new FileExtractionError(TOO_MUCH_TEXT);
  }
  return cleaned;
}
