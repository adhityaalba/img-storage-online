import { checkProjectKey } from "../../../../../lib/api-keys";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const token = /^Bearer (alba_[a-f0-9]{8}_[A-Za-z0-9_-]{43})$/i.exec(request.headers.get("authorization") || "")?.[1];
  const headers = { "Cache-Control": "no-store" };
  if (!token || !(await checkProjectKey(slug, token))) {
    return Response.json({ error: "API key tidak valid untuk project ini." }, { status: 401, headers });
  }
  return Response.json({ project: slug }, { headers });
}
