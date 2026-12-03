"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { addProject } from "./actions";

function FormButtons({ cancel }: { cancel: () => void }) {
  const { pending } = useFormStatus();
  return <div className="form-buttons">
    <button className="primary" disabled={pending}>{pending ? "Menyimpan…" : "Buat project"}</button>
    <button type="button" className="secondary" disabled={pending} onClick={cancel}>Batal</button>
  </div>;
}

export default function ProjectForm() {
  const [open, setOpen] = useState(false);
  const [slug, setSlug] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();
  function toggle() {
    setError("");
    setSlug("");
    setOpen(!open);
  }
  return (
    <>
      <div className="project-heading">
        <h2>Project</h2>
        {!open && <button className="primary" onClick={toggle}>+ Tambah project</button>}
      </div>
      {open && <form className="project-form" action={async data => {
        const result = await addProject(data);
        if (result.error) { setError(result.error); return; }
        setOpen(false);
        router.push(`/dashboard/projects/${result.slug}`);
      }}>
        <label htmlFor="slug">Nama project (slug)</label>
        <input id="slug" name="slug" value={slug} onChange={e => setSlug(e.target.value)}
          autoFocus autoComplete="off" required maxLength={64} placeholder="misalnya portfolio" aria-describedby="folder-preview" />
        <small id="folder-preview">Folder penyimpanan <code>storage/{slug || "{project}"}/</code></small>
        {error && <p role="alert">{error}</p>}
        <FormButtons cancel={toggle} />
      </form>}
    </>
  );
}
