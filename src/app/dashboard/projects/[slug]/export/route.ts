import { hasAdminAccess } from "../../../../../lib/admin";
import { createWriteStream } from "node:fs";
import { mkdtemp, open, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { RowDataPacket } from "mysql2";
import { ZipFile } from "yazl";
import { db } from "../../../../../lib/db";
import { AssetError, failure } from "../../../../../lib/asset-storage";
import { readProjectEntries } from "../../../../../lib/project-files";

export const dynamic = "force-dynamic";

async function writeArchive(slug: string, destination: string, signal: AbortSignal) {
  const connection = await db().getConnection();
  try {
    await connection.beginTransaction();
    // Hold the project read lock until every file is archived, independently of download speed.
    const [projects] = await connection.execute<RowDataPacket[]>(
      "SELECT id FROM projects WHERE slug = ? LOCK IN SHARE MODE", [slug],
    );
    if (!projects.length) throw new AssetError(404, "Project tidak ditemukan.");
    const {root, entries} = await readProjectEntries(slug);
    const zip = new ZipFile();
    const output = zip.outputStream as Readable;
    zip.on("error", error => output.destroy(error));
    zip.addEmptyDirectory(slug + "/");
    for (const entry of entries) {
      const archived = slug + "/" + entry.name;
      if (entry.directory) zip.addEmptyDirectory(archived + "/");
      else zip.addFile(path.join(root, entry.name), archived, {compress: false});
    }
    zip.end();
    await pipeline(output, createWriteStream(destination, {flags: "wx", mode: 0o600}), {signal});
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally { connection.release(); }
}

export async function GET(request: Request, ctx: {params: Promise<{slug: string}>}) {
  if (!(await hasAdminAccess())) return new Response(null, {status: 401});
  const {slug} = await ctx.params;
  const temp = await mkdtemp(path.join(tmpdir(), "alba-export-"));
  const zipPath = path.join(temp, "project.zip");
  try {
    await writeArchive(slug, zipPath, request.signal);
    const file = await open(zipPath);
    try {
      const {size} = await file.stat();
      return new Response(Readable.toWeb(file.createReadStream()) as ReadableStream<Uint8Array>, {
        headers: {
          "Content-Type": "application/zip", "Content-Length": String(size),
          "Content-Disposition": `attachment; filename="${slug}.zip"`, "Cache-Control": "no-store",
        },
      });
    } catch (error) { await file.close(); throw error; }
  } catch (error) { return failure(error); }
  finally {
    // POSIX keeps the open download handle readable after unlink.
    await rm(temp, {recursive: true, force: true});
  }
}
