export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ service: "img-storage-online", status: "ok" }, {
    headers: { "Cache-Control": "no-store" },
  });
}
