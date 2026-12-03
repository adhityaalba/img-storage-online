"use server";

import type { ResultSetHeader } from "mysql2";
import { revalidatePath } from "next/cache";
import { db } from "../../../../lib/db";
import { issueKey, readKeyCopy, storeOriginal } from "../../../../lib/api-keys";
import { findProject } from "../../projects";

async function localProject(slug: string) {
  if (process.env.NODE_ENV !== "development") throw new Error("Pengelolaan tersedia di server development lokal.");
  const projectId = await findProject(slug);
  if (!projectId) throw new Error("Project tidak ditemukan.");
  return projectId;
}

export async function newKey(slug: string, name: string) {
  const projectId = await localProject(slug);
  const label = name.trim();
  if (!label || label.length > 80) return { error: "Isi nama API key sepanjang 1–80 karakter." };
  const key = await issueKey(projectId, label);
  revalidatePath(`/dashboard/projects/${slug}`);
  return { key };
}

export async function changeKey(slug: string, id: number, operation: "delete" | "revoke") {
  const projectId = await localProject(slug);
  if (operation !== "delete" && operation !== "revoke") return false;
  const sql = operation === "revoke"
    ? "UPDATE project_api_keys SET revoked_at = CURRENT_TIMESTAMP WHERE id = ? AND project_id = ? AND revoked_at IS NULL"
    : "DELETE FROM project_api_keys WHERE id = ? AND project_id = ?";
  const [result] = await db().execute<ResultSetHeader>(sql, [id, projectId]);
  revalidatePath(`/dashboard/projects/${slug}`);
  return result.affectedRows === 1;
}

export async function copyKey(slug: string, id: number) {
  return readKeyCopy(await localProject(slug), id);
}

export async function restoreCopy(slug: string, id: number, original: string) {
  return storeOriginal(await localProject(slug), id, original);
}
