# Loopwear

Marketplace sewa pakaian berbasis Next.js, Prisma, dan PostgreSQL. UI dan seed demo berbahasa Indonesia; gambar katalog seed ditandai sebagai placeholder.

## Persyaratan

- Node.js yang mendukung package lock proyek (Node 22+ disarankan)
- npm
- Docker Engine/Desktop untuk PostgreSQL lokal

## Menyalakan setelah laptop restart

Pastikan Docker Engine/Desktop sudah berjalan. Dari terminal proyek:

```bash
cd /home/aang/Projects/LoopWear
docker ps --filter name=loopwear-postgres
```

Jika container tidak tampil sebagai `Up`, mulai lagi:

```bash
docker start loopwear-postgres
```

Lalu nyalakan Next.js:

```bash
npm run dev
```

Buka <http://localhost:3000>. Biarkan terminal `npm run dev` tetap berjalan. Matikan server dengan `Ctrl+C`; data PostgreSQL tetap tersimpan di volume Docker `loopwear_pgdata`.

## Setup pertama kali

1. Pasang dependencies:

   ```bash
   npm ci
   ```

2. Siapkan `.env` lokal:

   ```bash
   cp .env.example .env
   ```

   Isi `DATABASE_URL` dan `DIRECT_URL` dengan user/password/database PostgreSQL lokal yang sama. Untuk port host standar proyek, bentuk URL-nya:

   ```text
   postgresql://loopwear:DB_PASSWORD@localhost:55432/loopwear?schema=public
   ```

   Ganti `DB_PASSWORD` dengan password lokal pilihanmu. Jika password punya karakter khusus URL, encode karakter itu. Isi juga:

   - `BETTER_AUTH_SECRET`: buat dengan `openssl rand -base64 32`
   - `BETTER_AUTH_URL=http://localhost:3000`
   - `NEXT_PUBLIC_APP_URL=http://localhost:3000`
   - `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_DEMO_PASSWORD`

   `.env` diabaikan Git. Jangan commit file itu atau kredensial asli.

3. Buat container PostgreSQL hanya jika `loopwear-postgres` belum ada. Gunakan password yang sama dengan URL di `.env`:

   ```bash
   docker run -d \
     --name loopwear-postgres \
     --restart unless-stopped \
     -e POSTGRES_USER=loopwear \
     -e POSTGRES_PASSWORD='GANTI_DENGAN_PASSWORD_LOKAL' \
     -e POSTGRES_DB=loopwear \
     -p 55432:5432 \
     -v loopwear_pgdata:/var/lib/postgresql/data \
     postgres:17-alpine
   ```

   Jika container sudah ada tetapi berhenti, pakai `docker start loopwear-postgres`; jangan buat container kedua dengan nama yang sama.

4. Generate Prisma Client dan terapkan migrasi:

   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```

5. Isi data demo:

   ```bash
   npm run db:seed
   ```

   Seed memakai upsert dan tidak menghapus data. Seed membuat akun admin, tiga akun pemilik, tiga akun penyewa, enam kategori, 24 listing placeholder, dan konten landing.

6. Jalankan web:

   ```bash
   npm run dev
   ```

## Akun lokal

- Admin: email dari `SEED_ADMIN_EMAIL`, password dari `SEED_ADMIN_PASSWORD`.
- Pemilik demo: `owner1@example.test`, `owner2@example.test`, `owner3@example.test`.
- Penyewa demo: `renter1@example.test`, `renter2@example.test`, `renter3@example.test`.
- Semua akun demo memakai password `SEED_DEMO_PASSWORD`.

Seed menandai email akun demo sebagai terverifikasi. Ganti password demo dan jangan gunakan akun seed untuk produksi.

## Email, pembayaran, dan upload

- Tanpa Resend, link verifikasi/reset lokal dicetak di terminal server. Untuk email sungguhan, buat API key Resend, verifikasi domain pengirim, lalu isi `RESEND_API_KEY` dan `EMAIL_FROM`.
- Untuk pembayaran sandbox, siapkan akun Midtrans Sandbox dan isi `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, serta `MIDTRANS_SIGNATURE_KEY`; biarkan `MIDTRANS_IS_PRODUCTION=false`. Jangan isi nilai palsu.
- Upload lokal berjalan saat development. Untuk upload Cloudinary pada deployment, isi `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, dan `CLOUDINARY_API_SECRET`.
- Fitur 3D menerima GLB maksimal 5 MB. Upload lokal tersimpan di `public/uploads`; file upload lokal tidak di-commit.

Integrasi provider tidak aktif bila kredensialnya belum disediakan. `.env.example` hanya berisi nama variabel dan contoh non-rahasia.

## Perintah pengembangan

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Playwright E2E memerlukan browser Chromium headless dan database lokal yang sudah di-seed:

```bash
npx playwright install chromium --only-shell
npm run test:e2e
```

Tes E2E saat ini memeriksa landing/katalog, detail produk beserta metadata Open Graph, dan overflow horizontal pada viewport 360 px.

## Troubleshooting

**`ECONNREFUSED localhost:55432`** — pastikan Docker hidup dan container DB berjalan:

```bash
docker ps -a --filter name=loopwear-postgres
docker start loopwear-postgres
npx prisma migrate status
```

Kalau container DB benar-benar tidak ada, cek apakah volume `loopwear_pgdata` masih tersedia sebelum membuat container baru. Jangan menjalankan `prisma migrate reset`; perintah itu menghapus data database.

**Port 3000 sudah dipakai** — hentikan server lama dengan `Ctrl+C`, atau cek terminal yang menjalankan `npm run dev`.

**Link verifikasi email tidak terlihat di inbox** — tanpa Resend, periksa output terminal yang menjalankan server development.

## Status

Landing, katalog, akun, listing, booking, CMS, admin, dan alur penyelesaian tersedia di lokal. Pembayaran Midtrans sungguhan memerlukan kredensial sandbox. Lighthouse belum dijalankan; halaman legal masih berupa draf.
