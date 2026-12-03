import { constants } from "node:fs";
import { open } from "node:fs/promises";
import { Readable } from "node:stream";
import { AssetError, failure, locate, mutateAsset } from "../../../lib/asset-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{project: string; filename: string}> };

export async function GET(_request: Request, ctx: Context) {
  try {
    const {target, mime} = await locate(await ctx.params);
    const file = await open(target, constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
      const stat = await file.stat();
      if (!stat.isFile()) throw new AssetError(404, "Aset tidak ditemukan.");
      const headers = {
        "Content-Type": mime, "Content-Length": String(stat.size), "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'",
        "Access-Control-Allow-Origin": "*",
      };
      return new Response(Readable.toWeb(file.createReadStream()) as ReadableStream<Uint8Array>, {headers});
    } catch (error) { await file.close(); throw error; }
  } catch (error) { return failure(error); }
}

async function mutate(request: Request, ctx: Context) {
  return mutateAsset(request, await ctx.params, "api-key");
}

export { mutate as POST, mutate as PUT, mutate as DELETE };
