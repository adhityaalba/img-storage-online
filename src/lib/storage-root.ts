import path from "node:path";
import { homedir } from "node:os";

export function storageRoot() {
  const configured = process.env.ASSET_STORAGE_ROOT;
  if (configured) {
    if (process.env.NODE_ENV === "production" && !path.isAbsolute(configured)) {
      throw new Error("ASSET_STORAGE_ROOT produksi harus berupa path absolut.");
    }
    return path.resolve(configured);
  }
  if (process.env.NODE_ENV === "production") {
    return path.join(homedir(), "domains", "img.adhityaalba.com", "storage");
  }
  return path.resolve("storage");
}
