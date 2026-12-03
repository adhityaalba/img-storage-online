import { readFile } from "node:fs/promises";
import path from "node:path";

export async function applySchema(connection) {
  for (const migration of ["001_projects_and_keys.sql", "002_key_copies.sql"]) {
    const sql = await readFile(path.join(process.cwd(), "database", migration), "utf8");
    for (const query of sql.split(";").filter(s => s.trim())) await connection.query(query);
  }
}
