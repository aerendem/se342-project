// Dead-simple file helpers for the MVP (FR-10 / V-06).
// 1-5 files per submission, max 20 MiB each, PDF/ZIP/DOCX only.

export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export const MAX_FILES = 5;

const EXTENSIONS: Record<string, string> = {
  pdf: "application/pdf",
  zip: "application/zip",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export function mediaTypeForName(name: string): string | null {
  const ext = name.split(".").pop()?.toLowerCase();
  return ext ? (EXTENSIONS[ext] ?? null) : null;
}

export function hasExpectedMagic(name: string, bytes: Uint8Array): boolean {
  const media = mediaTypeForName(name);
  if (!media || bytes.length === 0) return false;
  if (media === "application/pdf") {
    return new TextDecoder().decode(bytes.subarray(0, 4)) === "%PDF";
  }
  // ZIP and DOCX both start with PK\x03\x04
  return bytes[0] === 0x50 && bytes[1] === 0x4b;
}

export function sha256Hex(bytes: Uint8Array): string {
  return new Bun.CryptoHasher("sha256").update(bytes).digest("hex");
}

export function safeFileName(name: string): string {
  const cleaned = name.replace(/[^A-Za-z0-9._-]/g, "_").slice(-200);
  return cleaned.length > 1 ? cleaned : "dosya.pdf";
}
