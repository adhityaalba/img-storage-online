import { readdir, lstat } from "node:fs/promises";
import path from "node:path";
import { projectDirectory } from "./asset-storage";

export type ProjectEntry = {name: string; size: number; directory: boolean};

export async function readProjectEntries(slug: string) {
  const root = await projectDirectory(slug);
  const entries: ProjectEntry[] = [];
  async function visit(relative: string) {
    for (const entry of await readdir(path.join(root, relative), {withFileTypes: true})) {
      // Ignore partial uploads and filesystem metadata on the development SSD.
      if (entry.name.startsWith(".upload-") || entry.name.startsWith("._") || entry.name === ".DS_Store") continue;
      const name = path.posix.join(relative, entry.name);
      if (entry.isDirectory()) {
        entries.push({name, size: 0, directory: true});
        await visit(name);
      } else if (entry.isFile()) {
        const stat = await lstat(path.join(root, name)).catch(error => {
          if (error.code === "ENOENT") return null;
          throw error;
        });
        if (stat?.isFile()) entries.push({name, size: stat.size, directory: false});
      }
    }
  }
  await visit("");
  return {root, entries: entries.sort((a, b) => a.name.localeCompare(b.name))};
}
