import { describe, expect, it } from "vitest";
import { extractTextFromFile, MAX_TEXT_CHARS } from "../src/extract";

/** A zip that holds only a central directory, claiming `size` bytes for one entry. */
function zipClaiming(name: string, size: number): Uint8Array<ArrayBuffer> {
  const nameBytes = new TextEncoder().encode(name);
  const central = new Uint8Array(46 + nameBytes.length);
  const centralView = new DataView(central.buffer);
  centralView.setUint32(0, 0x02014b50, true);
  centralView.setUint32(24, size, true);
  centralView.setUint16(28, nameBytes.length, true);
  central.set(nameBytes, 46);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(10, 1, true);
  endView.setUint32(12, central.length, true);
  endView.setUint32(16, 0, true);
  const zip = new Uint8Array(central.length + end.length);
  zip.set(central);
  zip.set(end, central.length);
  return zip;
}

describe("file extraction limits", () => {
  it("reads a normal text file", async () => {
    const text = "Built a Python service used by 200 customers.";
    expect(await extractTextFromFile(new File([text], "resume.txt"))).toBe(text);
  });

  it("rejects extracted text over the character cap with an actionable message", async () => {
    const file = new File(["Built a service. ".repeat(MAX_TEXT_CHARS / 10)], "resume.txt");
    await expect(extractTextFromFile(file)).rejects.toThrow(/too much text.*Paste only the relevant part/);
  });

  it("rejects a DOCX with oversized document XML before extracting it", async () => {
    const file = new File([zipClaiming("word/document.xml", 44_000_000)], "bomb.docx");
    await expect(extractTextFromFile(file)).rejects.toThrow(/far more document data than a normal resume/);
  });

  it("does not count images or other non-XML parts toward the DOCX limit", async () => {
    const file = new File([zipClaiming("word/media/photo.png", 40_000_000)], "photo.docx");
    const message = await extractTextFromFile(file).then(() => "", (error: Error) => error.message);
    expect(message).not.toMatch(/far more document data/);
  });
});
