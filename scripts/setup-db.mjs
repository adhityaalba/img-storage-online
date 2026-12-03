import { readFile, readdir } from "node:fs/promises";
import mysql from "mysql2/promise";

const { DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD } = process.env;
if (!DB_HOST || !DB_NAME || !DB_USER || !DB_PASSWORD) throw new Error("Konfigurasi database belum lengkap.");
const connection = await mysql.createConnection({
  allowPublicKeyRetrieval: DB_HOST === "127.0.0.1",
    host: DB_HOST, port: Number(DB_PORT || 3306), database: DB_NAME, user: DB_USER, password: DB_PASSWORD,
});
try {
  for (const migration of ["001_projects_and_keys.sql", "002_key_copies.sql"]) {
    const sql = await readFile(new URL(`../database/${migration}`, import.meta.url), "utf8");
    for (const query of sql.split(";").filter(s => s.trim())) await connection.query(query);
  }
  let entries;
  try {
    entries = await readdir(process.env.ASSET_STORAGE_ROOT || "storage", {withFileTypes: true});
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    entries = [];
  }
  for (const entry of entries) {
    if (entry.isDirectory() && entry.name.length <= 64 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.name)) {
      await connection.execute("INSERT INTO projects (slug) VALUES (?) ON DUPLICATE KEY UPDATE slug = projects.slug", [entry.name]);
    }
  }
  console.log("Skema project dan API key siap.");
} finally {
  await connection.end();
}
