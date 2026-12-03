import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function encryptionKey() {
  const key = process.env.API_KEY_COPY_SECRET;
  if (!key || !/^[0-9a-f]{64}$/i.test(key)) throw new Error("Konfigurasi enkripsi API key belum tersedia.");
  return Buffer.from(key, "hex");
}

export function sealKey(secret: string, hash: Buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  cipher.setAAD(hash);
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]);
}

export function openKey(sealed: Buffer, hash: Buffer) {
  const cipher = createDecipheriv("aes-256-gcm", encryptionKey(), sealed.subarray(0, 12));
  cipher.setAAD(hash);
  cipher.setAuthTag(sealed.subarray(12, 28));
  return Buffer.concat([cipher.update(sealed.subarray(28)), cipher.final()]).toString("utf8");
}
