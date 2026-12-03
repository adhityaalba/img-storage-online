import { hasAdminAccess } from "./admin";
import { storageRoot } from "./storage-root";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { lstat, open, rename, unlink } from "node:fs/promises";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { RowDataPacket } from "mysql2";
import { db } from "./db";
import { assetTypes, maxAssetMiB } from "./asset-format";
import { checkProjectKey } from "./api-keys";

const maxBytes = maxAssetMiB * 1024 * 1024;

export class AssetError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export async function projectDirectory(project: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project) || project.length > 64) throw new AssetError(400, "Nama project tidak valid.");
  const directory = path.resolve(storageRoot(), project);
  if (!(await lstat(directory)).isDirectory()) throw new AssetError(404, "Folder project tidak tersedia.");
  return directory;
}

export async function locate({ project, filename }: {project: string; filename: string}) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,119}$/.test(filename)) throw new AssetError(400, "Nama file tidak valid.");
  const extension = path.extname(filename).slice(1).toLowerCase();
  if (!Object.hasOwn(assetTypes, extension)) throw new AssetError(415, "Format aset belum didukung.");
  const directory = await projectDirectory(project);
  return {directory, target: path.join(directory, filename), mime: assetTypes[extension]};
}

export function failure(error: unknown) {
  if (error instanceof AssetError) return Response.json({error: error.message}, {status: error.status});
  if ((error as NodeJS.ErrnoException)?.code === "ENOENT") return Response.json({error: "Aset tidak ditemukan."}, {status: 404});
  return Response.json({error: "Penyimpanan aset tidak tersedia."}, {status: 500});
}

// Complete the write in a temporary file so readers only see complete versions.
async function receive(request: Request, temporary: string) {
  if (!request.body) throw new AssetError(400, "Isi file kosong.");
  if (Number(request.headers.get("content-length")) > maxBytes) throw new AssetError(413, "File terlalu besar.");
  let size = 0;
  const limit = new Transform({transform(chunk, _, next) {
    size += chunk.length;
    if (size > maxBytes) next(new AssetError(413, "File terlalu besar."));
    else next(null, chunk);
  }});
  const file = await open(temporary, "wx", 0o600);
  try {
    await pipeline(Readable.from(request.body as unknown as AsyncIterable<Uint8Array>), limit, file.createWriteStream());
    if (size === 0) throw new AssetError(400, "Isi file kosong.");
  } finally { await file.close(); }
}

export async function mutateAsset(
  request: Request,
  params: {project: string; filename: string},
  access: "api-key" | "dashboard",
) {
  let temporary: string | undefined;
  try {
    let token: string | undefined;
    if (access === "api-key") {
      token = /^Bearer (alba_[a-f0-9]{8}_[A-Za-z0-9_-]{43})$/i.exec(request.headers.get("authorization") || "")?.[1];
      if (!token || !(await checkProjectKey(params.project, token))) throw new AssetError(401, "API key tidak valid untuk project ini.");
    } else {
      if (!(await hasAdminAccess()) || request.method !== "POST" ||
          request.headers.get("x-alba-dashboard") !== "upload") throw new AssetError(403, "Upload dashboard tidak tersedia.");
    }
    const {directory, target, mime} = await locate(params);
    if (request.method !== "DELETE") {
      if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== mime)
        throw new AssetError(415, "Content-Type harus sesuai dengan ekstensi file.");
      temporary = path.join(directory, ".upload-" + randomUUID());
      await receive(request, temporary);
    }
    const connection = await db().getConnection();
    try {
      await connection.beginTransaction();
      // Serialize publication and deletion within this project across server processes.
      const [projects] = await connection.execute<RowDataPacket[]>(
        "SELECT id FROM projects WHERE slug = ? FOR UPDATE", [params.project],
      );
      if (!projects.length) throw new AssetError(404, "Project tidak ditemukan.");
      if (token) {
        const [keys] = await connection.execute<RowDataPacket[]>(
          "SELECT id FROM project_api_keys WHERE project_id = ? AND secret_hash = ? AND revoked_at IS NULL FOR UPDATE",
          [projects[0].id, createHash("sha256").update(token).digest()],
        );
        if (!keys.length) throw new AssetError(401, "API key sudah tidak aktif.");
      }
      const existing = await lstat(target).catch(error => { if (error.code === "ENOENT") return null; throw error; });
      if (existing && !existing.isFile()) throw new AssetError(409, "Nama ini sudah digunakan.");
      if (request.method === "POST" && existing) throw new AssetError(409, "Aset sudah ada. Gunakan PUT untuk menggantinya.");
      if (request.method !== "POST" && !existing) throw new AssetError(404, "Aset tidak ditemukan.");
      if (temporary) { await rename(temporary, target); temporary = undefined; }
      else await unlink(target);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally { connection.release(); }
    if (request.method === "DELETE") return new Response(null, {status: 204});
    const address = new URL(request.url);
    const host = request.headers.get("host");
    if (process.env.NODE_ENV === "development" && host && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) address.host = host;
    const origin = process.env.ASSET_PUBLIC_ORIGIN || address.origin;
    const url = new URL(`/${params.project}/${params.filename}`, origin).href;
    return Response.json({url}, {status: request.method === "POST" ? 201 : 200, headers: {Location: url}});
  } catch (error) { return failure(error); }
  finally { if (temporary) await unlink(temporary).catch(error => { if (error.code !== "ENOENT") throw error; }); }
}
