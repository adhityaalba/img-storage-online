import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { storageRoot } from "./storage-root";

type Purpose = "admin-session" | "api-key-copy";

async function loadSecret(purpose: Purpose) {
  const directory = path.join(storageRoot(), ".alba-private");
  const file = path.join(directory, purpose);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const value = await readFile(file);
      if (value.length === 32) return value;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      const value = randomBytes(32);
      try {
        await writeFile(file, value, { flag: "wx", mode: 0o600 });
        return value;
      } catch (writeError) {
        if ((writeError as NodeJS.ErrnoException).code !== "EEXIST") throw writeError;
      }
    }
    // A second worker may still be writing the newly created file.
    await delay(25);
  }
  throw new Error("Gagal membaca kunci internal dari storage.");
}

const keys = new Map<Purpose, Promise<Buffer>>();
export function serverSecret(purpose: Purpose) {
  let secret = keys.get(purpose);
  if (!secret) {
    secret = loadSecret(purpose).catch(error => {
      keys.delete(purpose);
      throw error;
    });
    keys.set(purpose, secret);
  }
  return secret;
}
