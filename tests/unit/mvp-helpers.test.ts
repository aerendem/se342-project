import { expect, test } from "bun:test";
import { hasExpectedMagic, mediaTypeForName, safeFileName, sha256Hex } from "../../src/helpers";

test("MVP-01 | PDF/ZIP/DOCX uzantıları medya türüne eşlenir, diğerleri reddedilir", () => {
  expect(mediaTypeForName("rapor.PDF")).toBe("application/pdf");
  expect(mediaTypeForName("arsiv.zip")).toBe("application/zip");
  expect(mediaTypeForName("odev.docx")).toBe("application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  expect(mediaTypeForName("not.txt")).toBeNull();
  expect(mediaTypeForName("script.exe")).toBeNull();
});

test("MVP-02 | uzantı içeriği doğrulaması sahte dosyayı reddeder", () => {
  const pdf = new TextEncoder().encode("%PDF-1.7 demo");
  const fakePdf = new TextEncoder().encode("PK plain text");
  const zip = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2]);
  expect(hasExpectedMagic("a.pdf", pdf)).toBe(true);
  expect(hasExpectedMagic("a.pdf", fakePdf)).toBe(false);
  expect(hasExpectedMagic("a.zip", zip)).toBe(true);
  expect(hasExpectedMagic("a.pdf", new Uint8Array())).toBe(false);
});

test("MVP-03 | sha256 sabittir ve dosya adı güvenli hâle gelir", () => {
  expect(sha256Hex(new TextEncoder().encode("demo"))).toBe("2a97516c354b68848cdbd8f54a226a0a55b21ed138e207ad6c5cbb9c00aa5aea");
  expect(safeFileName("../gizli dosya.pdf")).not.toContain("/");
  expect(safeFileName("")).toBe("dosya.pdf");
});
