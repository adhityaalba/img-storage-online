"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import Form from "next/form";
import { useRouter } from "next/navigation";
import { assetTypes, maxAssetMiB } from "../../../../lib/asset-format";
import type {ProjectEntry} from "../../../../lib/project-files";

function displaySize(bytes: number) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KiB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MiB";
}

type AssetPanelProps = {
  slug: string;
  assets: ProjectEntry[];
  total: number;
  query: string;
  matchCount: number;
  page: number;
  pages: number;
  offset: number;
  publicOrigin?: string;
};

export default function AssetPanel({slug, assets, total, query, matchCount, page, pages, offset, publicOrigin}: AssetPanelProps) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [copied, setCopied] = useState("");
  const [manualUrl, setManualUrl] = useState("");
  async function copyUrl(name: string, href: string) {
    const url = new URL(href, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(name);
      setManualUrl("");
    } catch {
      setCopied("");
      setManualUrl(url);
    }
  }

  const panel = "/dashboard/projects/" + encodeURIComponent(slug);
  async function upload(files: File[]) {
    if (busy || !files.length) return;
    setBusy(true);
    setErrors([]);
    const failures: string[] = [];
    let saved = 0;
    try {
      for (const [index, file] of files.entries()) {
        setStatus(`Mengunggah ${index + 1}/${files.length} · ${file.name}`);
        const ext = file.name.split(".").pop()?.toLowerCase() || "";
        try {
          if (!Object.hasOwn(assetTypes, ext)) throw new Error("Format file belum didukung.");
          if (file.size > maxAssetMiB * 1024 * 1024) throw new Error("File terlalu besar.");
          const response = await fetch(panel + "/assets?filename=" + encodeURIComponent(file.name), {
            method: "POST", body: file, headers: {"Content-Type": assetTypes[ext], "X-Alba-Dashboard": "upload"},
          });
          if (!response.ok) {
            const detail = await response.json().catch(() => null);
            throw new Error(detail?.error || `Upload gagal (HTTP ${response.status}).`);
          }
          saved++;
        } catch (error) {
          failures.push(file.name + " — " + (error instanceof Error ? error.message : "Upload gagal."));
        }
      }
      setErrors(failures);
      setStatus(`${saved} dari ${files.length} file berhasil diunggah.`);
      if (saved) router.refresh();
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }
  return <div className="projects asset-panel">
    <div className="project-heading">
      <h2>Aset <small>({total})</small></h2>
      <div className="form-buttons">
        <a className="export-link" href={panel + "/export"} download={slug + ".zip"}>Export ZIP</a>
        <button className="primary" disabled={busy} onClick={() => input.current?.click()}>{busy ? "Mengunggah…" : "Upload file"}</button>
        <input ref={input} type="file" aria-label="Pilih file aset" hidden multiple
          accept={Object.keys(assetTypes).map(ext => "." + ext).join(",")}
          onChange={e => void upload(Array.from(e.target.files || []))} />
      </div>
    </div>
    <p className="asset-hint">Gambar atau video, hingga {maxAssetMiB} MiB per file. Gunakan nama file tanpa spasi.</p>
    <Form className="asset-search" role="search" aria-label="Pencarian aset" action={panel} scroll={false}>
      <label htmlFor="asset-query">Cari nama file</label>
      <div>
        <input key={query} id="asset-query" type="search" name="q" defaultValue={query} placeholder="Masukkan sebagian nama file" />
        <button className="secondary" type="submit">Cari</button>
        {query && <Link href={panel} scroll={false}>Hapus pencarian</Link>}
      </div>
    </Form>
    {query && <p role="status">{matchCount} aset cocok dengan “{query}”.</p>}
    <div role="status" aria-live="polite">{status}</div>
    {errors.length > 0 && <ul role="alert">{errors.map((error,i) => <li key={i}>{error}</li>)}</ul>}
    {total === 0 ? <p className="empty">Belum ada aset di project ini.</p> : matchCount === 0 ? null :
      <ul className="asset-list" aria-label="Daftar aset">{assets.map(asset => {
        const isPublic = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,119}$/.test(asset.name)
          && Object.hasOwn(assetTypes, asset.name.split(".").pop()?.toLowerCase() || "");
        const pathname = `/${encodeURIComponent(slug)}/${encodeURIComponent(asset.name)}`;
        const href = publicOrigin ? new URL(pathname, publicOrigin).href : pathname;
        return <li key={asset.name}>
          {isPublic ? <a href={href} target="_blank" rel="noreferrer">{asset.name}</a> : <span>{asset.name}</span>}
          <small>{displaySize(asset.size)}</small>
          <button type="button" className="secondary copy-url" disabled={!isPublic}
            title={isPublic ? asset.name : "File ini hanya tersedia dalam ekspor ZIP"}
            aria-label={`Salin URL ${asset.name}`} onClick={() => void copyUrl(asset.name, href)}>
            {copied === asset.name ? "Tersalin ✓" : "Salin URL"}
          </button>
        </li>;
      })}</ul>}
    {manualUrl && <label className="manual-copy">Salin URL secara manual
      <input aria-label="URL aset" value={manualUrl} readOnly onFocus={event => event.target.select()} />
    </label>}
    {pages > 1 && <nav className="asset-pagination" aria-label="Halaman daftar aset">
      <small>{offset + 1}–{offset + assets.length} dari {matchCount} aset</small>
      <div>
        {page > 1 ? <Link href={{pathname: panel, query: {...(query && {q: query}), page: page - 1}}} scroll={false} aria-label="Halaman sebelumnya">←</Link>
          : <button disabled aria-label="Halaman sebelumnya">←</button>}
        <span>Halaman {page} / {pages}</span>
        {page < pages ? <Link href={{pathname: panel, query: {...(query && {q: query}), page: page + 1}}} scroll={false} aria-label="Halaman berikutnya">→</Link>
          : <button disabled aria-label="Halaman berikutnya">→</button>}
      </div>
    </nav>}
  </div>;
}
