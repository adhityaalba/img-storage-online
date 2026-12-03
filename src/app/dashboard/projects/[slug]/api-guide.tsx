"use client";

import { useEffect, useState } from "react";
import { assetTypes, maxAssetMiB } from "../../../../lib/asset-format";

export default function ApiGuide({ slug }: { slug: string }) {
  const [origin, setOrigin] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const base = `${origin}/${slug}/`;
  const url = base + "logo.svg";
  const auth = '-H "Authorization: Bearer $ALBA_API_KEY"';
  const svg = '-H "Content-Type: image/svg+xml"';
  const examples = [
    { method: "GET", title: "Ambil aset", description: "Akses publik. Gunakan URL ini sebagai src gambar atau video.", command: `curl --fail "${url}" -o logo.svg`, result: "200 · Isi file asli" },
    { method: "POST", title: "Upload aset baru", description: "Kirim isi file langsung sebagai body. Nama file di akhir URL menentukan lokasi penyimpanan.", command: `curl -X POST ${auth} ${svg} --data-binary @logo.svg "${url}"`, result: "201 · JSON berisi url aset" },
    { method: "PUT", title: "Ganti isi aset", description: "Unggah seluruh file pengganti ke URL aset yang sudah ada. Website lain tetap menggunakan URL yang sama.", command: `curl -X PUT ${auth} ${svg} --data-binary @logo-baru.svg "${url}"`, result: "200 · JSON berisi url aset" },
    { method: "DELETE", title: "Hapus aset", description: "File dihapus dari penyimpanan. URL tersebut kemudian mengembalikan 404.", command: `curl -X DELETE ${auth} "${url}"`, result: "204 · Tanpa body" },
  ];

  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setMessage(label + " disalin."); }
    catch { setMessage("Pilih teks dan salin secara manual."); }
  }

  return <article className="projects api-guide">
    <div className="project-heading"><h2>Panduan API aset</h2>
      <button className="secondary" disabled={!origin} onClick={() => copy(base, "URL API")}>Salin URL API</button>
    </div>
    <p>Base URL project <code>{base}</code></p>
    <p>Untuk mengubah aset, simpan API key project di environment backend sebagai <code>ALBA_API_KEY</code>. Contoh berikut memakai file SVG dan perintah cURL.</p>
    {examples.map(example => <details key={example.method} open={example.method === "GET"}>
      <summary><code>{example.method}</code> {example.title}</summary>
      <p>{example.description}</p>
      <pre><code>{example.command}</code></pre>
      <div className="project-heading"><small>{example.result}</small>
        <button className="secondary" disabled={!origin} onClick={() => copy(example.command, "Contoh " + example.method)}>Salin contoh</button>
      </div>
    </details>)}
    <p><strong>Format file</strong> · {Object.keys(assetTypes).join(", ")}. Maksimal {maxAssetMiB} MiB per file. Sesuaikan Content-Type dengan formatnya, misalnya <code>image/png</code> atau <code>video/mp4</code>.</p>
    <p><strong>Respons error</strong> · 400 nama atau body tidak valid, 401 key salah atau dicabut, 404 aset belum ada, 409 nama sudah digunakan, 413 file terlalu besar, 415 format atau Content-Type tidak sesuai. Pesan tersedia pada properti JSON <code>error</code>.</p>
    <span role="status">{message}</span>
  </article>;
}
