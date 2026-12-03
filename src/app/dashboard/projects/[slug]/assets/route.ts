import { mutateAsset } from "../../../../../lib/asset-storage";

export async function POST(request: Request, ctx: {params: Promise<{slug: string}>}) {
  const {slug} = await ctx.params;
  const filename = new URL(request.url).searchParams.get("filename") || "";
  return mutateAsset(request, {project: slug, filename}, "local-dashboard");
}
