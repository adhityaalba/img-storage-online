# Alba Storage

Project Next.js untuk img.adhityaalba.com. Halaman awal tersedia di `/dashboard`. Endpoint `GET /api/health` mengembalikan status proses aplikasi.

## Pengembangan lokal

Gunakan Node.js 24 dan npm. Volume SSD lokal memakai exFAT sehingga instalasi di volume itu perlu opsi `--no-bin-links`.

```sh
npm ci --no-bin-links
npm run db:setup
npm run dev -- --hostname 127.0.0.1 --port 3020
```

Buka http://127.0.0.1:3020/dashboard. Jalankan `npm run typecheck` untuk pemeriksaan TypeScript dan `npm run build` untuk build produksi.

### Database development

MySQL lokal untuk instalasi ini menggunakan database `imgstorage_dev` di `127.0.0.1:33320`. Konfigurasi aplikasi ada di `.env.local` (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME). Setelah Mac dimulai ulang, jalankan instance lokal sebelum memulai Next.js:

```sh
/opt/homebrew/opt/mysql@8.4/bin/mysqld --defaults-file="$HOME/Library/Application Support/AlbaStorage/mysql.cnf" --daemonize
```

Perintah `npm run db:setup` menerapkan skema dan mendaftarkan folder project lama dari `storage/`. Tabel `projects` menyimpan slug unik. Tabel `project_api_keys` berisi label, prefix, hash SHA-256, waktu pembuatan dan pencabutan, serta foreign key ke project. Salinan key baru dienkripsi dengan AES-256-GCM memakai API_KEY_COPY_SECRET (64 karakter hex acak di environment server). Pertahankan nilai ini untuk membaca salinan yang sudah disimpan. Untuk key lama, masukkan nilai asli sekali lewat tombol Salin API key. Pencabutan mempertahankan riwayat key.

Untuk memeriksa key, panggil `GET /api/v1/projects/{slug}` dengan header `Authorization: Bearer <api-key>`. Respons sukses mengembalikan slug project.

## Hostinger

Pilih Aplikasi Web Node.js, preset Next.js, Node.js 24, npm, dan root repository. Gunakan `main` untuk deployment produksi dan `develop` untuk pengembangan lokal. Dashboard pengelolaan key saat ini berjalan dalam mode development. API aset melayani GET publik serta POST, PUT, DELETE dengan bearer key di /{project}/{file}. Untuk deployment, atur ASSET_STORAGE_ROOT ke direktori persisten di luar folder build. Halaman detail project lokal menampilkan daftar aset, upload, dan export ZIP berisi folder project. Akses admin produksi masih dalam rancangan.
