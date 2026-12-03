"use client";

import { useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { newKey, changeKey, copyKey, restoreCopy } from "./actions";

type KeySummary = { id: number; label: string; prefix: string; revoked: boolean };

export default function KeyManager({ slug, keys }: { slug: string; keys: KeySummary[] }) {
  const [editing, setEditing] = useState(false);
  const [issued, setIssued] = useState<{id: number; secret: string} | null>(null);
  const [notice, setNotice] = useState("");
  const [legacy, setLegacy] = useState<KeySummary | null>(null);
  const [busy, startTransition] = useTransition();

  function copy(key: KeySummary) {
    startTransition(async () => {
      try {
        const secret = await copyKey(slug, key.id);
        if (!secret) { setLegacy(key); setNotice(""); return; }
        try {
          await navigator.clipboard.writeText(secret);
          setNotice("API key disalin.");
        } catch {
          setIssued({id: key.id, secret});
          setNotice("Pilih dan salin API key secara manual.");
        }
      } catch { setNotice("API key gagal disalin. Muat ulang dan coba lagi."); }
    });
  }

  function update(key: KeySummary, operation: "revoke" | "delete") {
    const revoke = operation === "revoke";
    if (!window.confirm(`${revoke ? "Cabut akses" : "Hapus permanen"} untuk API key “${key.label}”?`)) return;
    startTransition(async () => {
      try {
        const changed = await changeKey(slug, key.id, operation);
        if (issued?.id === key.id) setIssued(null);
        setNotice(changed ? (revoke ? "Akses API key dicabut." : "API key dihapus.") : "Status API key sudah berubah.");
      } catch { setNotice("Perubahan gagal disimpan. Coba lagi."); }
    });
  }

  return <div className="projects">
    <div className="project-heading">
      <h2>API key</h2>
      {!editing && <button className="primary" onClick={() => {setEditing(true); setNotice("");}}>+ Tambah API key</button>}
    </div>
    {editing && <form className="project-form" action={async data => {
      try {
        const result = await newKey(slug, String(data.get("label") || ""));
        if (!result.key) { setNotice(result.error || "API key gagal dibuat."); return; }
        setIssued(result.key);
        setEditing(false);
        setNotice("");
      } catch { setNotice("API key gagal disimpan. Coba lagi."); }
    }}>
      <label htmlFor="label">Nama API key</label>
      <input autoFocus id="label" name="label" placeholder="misalnya Backend portfolio" required maxLength={80} />
      <div className="form-buttons"><CreateButton /><button type="button" className="secondary" onClick={() => setEditing(false)}>Batal</button></div>
    </form>}
    {issued && <div className="new-secret">
      <label htmlFor="secret">API key lengkap</label>
      <input readOnly id="secret" value={issued.secret} onFocus={e => e.target.select()} />
      <div className="form-buttons"><button className="primary" onClick={async () => {
        try { await navigator.clipboard.writeText(issued.secret); setNotice("API key disalin."); }
        catch { setNotice("Pilih teks API key dan salin secara manual."); }
      }}>Salin API key</button>
      <button className="secondary" onClick={() => setIssued(null)}>Selesai</button></div>
    </div>}
    {legacy && <form className="project-form" action={async data => {
      try {
        const valid = await restoreCopy(slug, legacy.id, String(data.get("original") || "").trim());
        if (!valid) { setNotice("Nilai key tidak cocok atau sudah dicabut."); return; }
        setLegacy(null);
        setNotice("Salinan tersimpan. Klik Salin API key.");
      } catch { setNotice("Salinan gagal disimpan."); }
    }}>
      <label htmlFor="original">API key asli untuk {legacy.label}</label>
      <small>Key lama hanya memiliki hash. Masukkan nilai asli sekali untuk mengaktifkan salin, atau buat key baru jika nilai asli sudah hilang.</small>
      <input id="original" name="original" autoComplete="off" type="password" required />
      <div className="form-buttons"><button className="primary">Simpan salinan</button><button className="secondary" type="button" onClick={() => setLegacy(null)}>Batal</button></div>
    </form>}
    {notice && <p role="status">{notice}</p>}
    {!keys.length ? <p className="empty">Belum ada API key untuk project ini.</p> :
      <ul>{keys.map(key => <li key={key.id}>
        <div><strong>{key.label}</strong><div><code>{key.prefix}…</code> · {key.revoked ? "Dicabut" : "Aktif"}</div></div>
        <div className="form-buttons">
          {!key.revoked && <button className="secondary" disabled={busy} onClick={() => copy(key)}>Salin API key</button>}
          {!key.revoked && <button disabled={busy} className="secondary" onClick={() => update(key, "revoke")}>Cabut akses</button>}
          <button disabled={busy} className="secondary" onClick={() => update(key, "delete")}>Hapus</button>
        </div>
      </li>)}</ul>}
  </div>;
}


function CreateButton() {
  const { pending } = useFormStatus();
  return <button className="primary" disabled={pending}>{pending ? "Membuat…" : "Buat API key"}</button>;
}
