import { createHash, randomBytes } from "node:crypto";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import { db } from "./db";

import { sealKey, openKey } from "./key-copy";

function digest(secret: string) {
  return createHash("sha256").update(secret).digest();
}

export async function listKeys(projectId: number) {
  const [rows] = await db().execute<RowDataPacket[]>(
    "SELECT id, label, key_prefix, revoked_at FROM project_api_keys WHERE project_id = ? ORDER BY id DESC", [projectId],
  );
  return rows.map(row => ({
    id: Number(row.id), label: String(row.label), prefix: String(row.key_prefix), revoked: row.revoked_at !== null,
  }));
}

export async function issueKey(projectId: number, label: string) {
  const prefix = "alba_" + randomBytes(4).toString("hex");
  const secret = prefix + "_" + randomBytes(32).toString("base64url");
  const hash = digest(secret);
  const sealed = await sealKey(secret, hash);
  const connection = await db().getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute<ResultSetHeader>(
      "INSERT INTO project_api_keys (project_id, label, key_prefix, secret_hash) VALUES (?, ?, ?, ?)",
      [projectId, label, prefix, hash],
    );
    await connection.execute("INSERT INTO project_api_key_copies (key_id, sealed) VALUES (?, ?)", [result.insertId, sealed]);
    await connection.commit();
    return { id: result.insertId, secret };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function checkProjectKey(slug: string, secret: string) {
  const [rows] = await db().execute<RowDataPacket[]>(
    `SELECT 1 FROM project_api_keys k JOIN projects p ON p.id = k.project_id
     WHERE p.slug = ? AND k.secret_hash = ? AND k.revoked_at IS NULL`, [slug, digest(secret)],
  );
  return rows.length === 1;
}

export async function readKeyCopy(projectId: number, id: number) {
  const [rows] = await db().execute<RowDataPacket[]>(
    `SELECT k.secret_hash, c.sealed FROM project_api_keys k
     LEFT JOIN project_api_key_copies c ON c.key_id = k.id
     WHERE k.id = ? AND k.project_id = ? AND k.revoked_at IS NULL`, [id, projectId],
  );
  if (!rows[0]) throw new Error("Key tidak aktif.");
  return rows[0].sealed ? openKey(rows[0].sealed, rows[0].secret_hash) : null;
}

export async function storeOriginal(projectId: number, id: number, secret: string) {
  const hash = digest(secret);
  const [result] = await db().execute<ResultSetHeader>(
    `INSERT INTO project_api_key_copies (key_id, sealed)
     SELECT id, ? FROM project_api_keys WHERE project_id = ? AND id = ? AND secret_hash = ? AND revoked_at IS NULL
     ON DUPLICATE KEY UPDATE key_id = project_api_key_copies.key_id`, [await sealKey(secret, hash), projectId, id, hash],
  );
  return result.affectedRows > 0;
}
