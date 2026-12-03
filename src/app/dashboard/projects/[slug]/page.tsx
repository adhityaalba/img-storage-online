import { requireAdmin } from "../../../../lib/admin";
import { prepareDashboard } from "../../../../lib/dashboard-setup";
import AssetPanel from "./asset-panel";
import { readProjectEntries } from "../../../../lib/project-files";
import ApiGuide from "./api-guide";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listKeys } from "../../../../lib/api-keys";
import { findProject } from "../../projects";
import KeyManager from "./key-manager";

export const dynamic = "force-dynamic";

const pageSize = 10;

export default async function ProjectPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string | string[]; q?: string | string[] }>;
}) {
  await requireAdmin();
  await prepareDashboard();
  const { slug } = await params;
  const id = await findProject(slug);
  if (!id) notFound();
  const [{entries}, keys] = await Promise.all([readProjectEntries(slug), listKeys(id)]);
  const files = entries.filter(entry => !entry.directory);
  const {page: requested, q} = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  const term = query.toLowerCase();
  const matches = term ? files.filter(file => {
    const filename = file.name.slice(file.name.lastIndexOf("/") + 1);
    return filename.toLowerCase().includes(term);
  }) : files;
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = typeof requested === "string" && /^\d+$/.test(requested)
    ? Math.max(1, Math.min(Number(requested), pages)) : 1;
  const offset = (page - 1) * pageSize;
  return <main>
    <header><span className="mark" aria-hidden="true">a.</span> Alba Storage</header>
    <section>
      <Link href="/dashboard">← Semua project</Link>
      <h1 className="project-title">{slug}</h1>
      <p className="eyebrow">storage/{slug}/</p>
      <AssetPanel slug={slug} assets={matches.slice(offset, offset + pageSize)} total={files.length}
        query={query} matchCount={matches.length}
        page={page} pages={pages} offset={offset} publicOrigin={process.env.ASSET_PUBLIC_ORIGIN} />
      <KeyManager key={slug} slug={slug} keys={keys} />
      <ApiGuide slug={slug} />
    </section>
  </main>;
}
