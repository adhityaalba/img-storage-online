import { requireAdmin } from "../../lib/admin";
import { prepareDashboard } from "../../lib/dashboard-setup";
import { logout } from "./login/actions";
import Link from "next/link";
import ProjectForm from "./project-form";
import { listProjects } from "./projects";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  await requireAdmin();
  await prepareDashboard();
  const projects = await listProjects();

  return (
    <main>
      <header><span className="mark" aria-hidden="true">a.</span> Alba Storage
        <form action={logout} className="admin-logout"><button>Keluar</button></form>
      </header>
      <section>
        <p className="eyebrow">Dashboard</p>
        <h1>Penyimpanan aset</h1>
        <p className="intro">Layanan gambar dan video untuk website Adhitya Alba.</p>
        <div className="projects">
          <ProjectForm />
          {projects.length > 0
            ? <ul>{projects.map(slug => <li key={slug}><Link href={`/dashboard/projects/${slug}`}><strong>{slug}</strong></Link><code>storage/{slug}/</code></li>)}</ul>
            : <p className="empty">Belum ada project.</p>}
        </div>
        <dl>
          <div><dt>Format URL aset</dt><dd><code>img.adhityaalba.com/&#123;project&#125;/&#123;file&#125;</code></dd></div>
          <div><dt>Status aplikasi</dt><dd><a href="/api/health">Periksa API <span aria-hidden="true">↗</span></a></dd></div>
        </dl>
      </section>
    </main>
  );
}
