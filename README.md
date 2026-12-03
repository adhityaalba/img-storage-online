# Alba Storage

Project Next.js untuk img.adhityaalba.com. Halaman awal tersedia di `/dashboard`. Endpoint `GET /api/health` mengembalikan status proses aplikasi.

## Pengembangan lokal

Gunakan Node.js 24 dan npm. Volume SSD lokal memakai exFAT sehingga instalasi di volume itu perlu opsi `--no-bin-links`.

```sh
npm ci --no-bin-links
npm run dev
```

Buka http://localhost:3000/dashboard. Jalankan `npm run typecheck` untuk pemeriksaan TypeScript dan `npm run build` untuk build produksi.

## Hostinger

Pilih Aplikasi Web Node.js, preset Next.js, Node.js 24, npm, dan root repository. Gunakan `main` untuk deployment produksi dan `develop` untuk pengembangan lokal. Pengelolaan project, autentikasi, upload, dan export ZIP masih dalam rancangan.
