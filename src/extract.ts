export const MAX_FILE_BYTES = 8 * 1024 * 1024;
export const ACCEPTED_EXTENSIONS = [".txt", ".md", ".pdf", ".docx"];

export class FileExtractionError extends Error {}

function extension(name: string): string {
  const index = name.lastIndexOf(".");
  return index >= 0 ? name.slice(index).toLowerCase() : "";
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
  } else if (ext === ".docx") {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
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
  return cleaned;
}
