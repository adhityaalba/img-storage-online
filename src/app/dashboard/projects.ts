import { storageRoot } from "../../lib/storage-root";
import { mkdir, lstat } from "node:fs/promises";
import path from "node:path";

import type { RowDataPacket } from "mysql2";
import { db } from "../../lib/db";


const reserved = new Set(["api", "dashboard", "storage"]);
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function listProjects() {
  const [rows] = await db().query<RowDataPacket[]>("SELECT slug FROM projects ORDER BY slug");
  return rows.map(row => String(row.slug));
}

export async function findProject(slug: string) {
  const [rows] = await db().execute<RowDataPacket[]>("SELECT id FROM projects WHERE slug = ?", [slug]);
  return rows[0] ? Number(rows[0].id) : null;
}

export async function createProjectFolder(slug: string) {
  if (slug.length > 64 || !slugPattern.test(slug)) {
    return "Gunakan 1–64 karakter berupa huruf kecil, angka, atau tanda hubung antar kata.";
  }
  if (reserved.has(slug)) return "Nama ini sudah digunakan aplikasi. Pilih nama lain.";

  const connection = await db().getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute("INSERT INTO projects (slug) VALUES (?)", [slug]);
    const storage = storageRoot();
    await mkdir(storage, { recursive: true });
    const folder = path.join(storage, slug);
    try {
      await mkdir(folder);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST" || !(await lstat(folder)).isDirectory()) throw error;
    }
    await connection.commit();
    return null;
  } catch (error) {
    await connection.rollback();
    if ((error as NodeJS.ErrnoException).code === "ER_DUP_ENTRY") return "Project dengan nama ini sudah ada.";
    throw error;
  } finally {
    connection.release();
  }
}
