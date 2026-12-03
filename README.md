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

Perintah `npm run db:setup` menerapkan skema dan mendaftarkan folder project lama dari `storage/`. Tabel `projects` menyimpan slug unik. Tabel `project_api_keys` berisi label, prefix, hash SHA-256, waktu pembuatan dan pencabutan, serta foreign key ke project. Salinan API key dienkripsi dengan AES-256-GCM. Aplikasi membuat kunci enkripsi dan kunci sesi otomatis di `storage/.alba-private/`. Sertakan direktori privat ini dalam backup bersama database dan aset. Instalasi lama yang sudah memakai `API_KEY_COPY_SECRET` harus mempertahankan nilainya untuk membaca salinan lama. Instalasi baru cukup memakai variabel MySQL.

Untuk memeriksa key, panggil `GET /api/v1/projects/{slug}` dengan header `Authorization: Bearer <api-key>`.

## Hostinger

Pilih Aplikasi Web Node.js, preset Next.js, Node.js 24, npm, dan root repository. Deploy dari `main`. Atur DB_HOST, DB_PORT, DB_NAME, DB_USER, dan DB_PASSWORD. User database perlu izin membuat tabel untuk inisialisasi skema saat admin membuka dashboard.

Buka `/dashboard` untuk login dan mengelola project, API key, upload, dan ekspor ZIP. Kredensial admin ditetapkan di kode. Siapa pun yang mengetahuinya memiliki akses pengelolaan seluruh project. Aset tersedia melalui GET publik. POST, PUT, dan DELETE pada URL aset memerlukan bearer key milik project.

Di produksi direktori aset default adalah `~/domains/img.adhityaalba.com/storage`. Untuk instalasi yang sudah menyimpan aset di direktori lain, set `ASSET_STORAGE_ROOT` ke path absolut direktori persisten tersebut sebelum deploy. Proses Node.js memerlukan akses baca dan tulis di sana.
