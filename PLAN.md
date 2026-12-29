# Loopwear — Rencana Implementasi

Rencana ini mengikuti fase pada `Prd Loopwear.md` §14. Fase dikerjakan berurutan; setelah laporan fase, tunggu instruksi **“lanjut”** kecuali pengguna meminta pengerjaan beruntun.

## Checklist per fase

- [x] **Fase 1 — Fondasi**
  - [x] Verifikasi dokumentasi resmi dan versi stabil Next.js 16, React 19, TypeScript, Tailwind CSS, shadcn/ui, Prisma, Better Auth, Zod, Vitest, dan toolchain terkait; versi dipin di `package.json` dan `package-lock.json`.
  - [x] Setup aplikasi, konfigurasi TypeScript strict, lint, typecheck, test, dan build.
  - [x] Skema PostgreSQL/Prisma, migrasi awal, dan seed idempoten (admin, pengguna, kategori, produk placeholder, konten, tema).
  - [x] Auth email/password, verifikasi email, reset password satu jam, sesi aman, logout, rate limit database, dan pemeriksaan peran server. Google OAuth siap dikonfigurasi jika kredensial tersedia.
  - [x] Layout responsif, token tema dari database, dan halaman terlindungi admin/pemilik/penyewa.
  - [x] `.env.example`; `.env` lokal di-ignore Git dan tidak masuk commit.
  - [x] Jalankan lint, typecheck, test, build; semua lolos pada verifikasi akhir fase.
  - [x] Perbarui `PLAN.md` dan `DECISIONS.md`; commit fitur fase ini.
- [x] **Fase 2 — Katalog**
  - [x] Landing dengan hero, ClothingRail, kategori, produk unggulan, FAQ, konten contoh berlabel, CTA pemilik, dan footer; konten bisnis dibaca dari database.
  - [x] `ClothingRail` empat item, angle→front saat hover/fokus/tap, kontrol panah, swipe/scroll horizontal, reduced motion, dan data item dari database.
  - [x] Explore: pencarian, filter kategori/ukuran/warna/harga/kota/tanggal, sorting, pagination; filter tersimpan di URL.
  - [x] Detail item dengan galeri Front/Back, zoom, ukuran, kondisi, harga/deposit, pemilik, dan produk serupa; ilustrasi placeholder diberi label.
  - [x] Tinjau screenshot Firefox pada 360 px untuk landing, explore, dan detail.
  - [x] Lint, typecheck, test, build, dan HTTP smoke test; perbarui `PLAN.md` dan `DECISIONS.md`; commit.
  - [ ] Kalender detail dan ulasan menunggu alur ketersediaan/booking fase 3–4 dan ulasan fase 6.
- [x] **Fase 3 — Pemilik**
  - [x] Aktivasi peran pemilik dengan verifikasi email wajib.
  - [x] Form listing draft dengan validasi server Zod untuk deskripsi, kategori, ukuran, pengukuran, harga, deposit, warna, dan kondisi.
  - [x] Upload foto angle/front/back PNG/WebP, cek signature file, batas 5 MB, pembersihan EXIF/XMP/teks, dan limit upload per akun.
  - [x] Penyimpanan upload lokal saat development dan dukungan Cloudinary server-side untuk non-lokal.
  - [x] Kalender blokir milik sendiri; tanggal bentrok ditolak dan blok dapat dihapus.
  - [x] Dashboard pemilik dan halaman antrean moderasi admin.
  - [x] Moderasi setujui/tolak dengan alasan dan audit log; publik hanya membaca status `PUBLISHED`.
  - [x] Lint, typecheck, test, build, dan pemeriksaan HTTP tanpa sesi; perbarui `PLAN.md` dan `DECISIONS.md`; commit.
- [x] **Fase 4 — Booking**
  - [x] Pengajuan sewa bertanggal, tanggal blokir dihormati, harga/komisi/deposit disimpan sebagai integer snapshot.
  - [x] Modul state machine tunggal dan validasi otorisasi sesi/kepemilikan pada aksi penyewa/pemilik.
  - [x] Exclusion constraint PostgreSQL `btree_gist` mencegah rentang tanggal aktif bentrok, termasuk request bersamaan.
  - [x] Persetujuan/penolakan pemilik, ongkir manual, timeout 24 jam untuk keputusan/2 jam untuk bayar, pembatalan sebelum bayar, daftar dan detail pesanan.
  - [x] Uji insert dua booking tumpang tindih dalam transaksi lokal: booking kedua ditolak; semua fixture di-rollback.
  - [x] Lint, typecheck, test, build; perbarui `PLAN.md` dan `DECISIONS.md`; commit.
- [ ] **Fase 5 — Payment**
  - [x] Midtrans Snap redirect dibuat server-side dengan nominal/item dari server, order unik, reuse sesi pending, dan retry terbatas.
  - [x] Webhook signature key tervalidasi, order/nominal dicocokkan, notifikasi diproses idempoten dan hanya webhook yang mengubah status lunas.
  - [x] Checkout penyewa, penyimpanan nomor/alamat, privasi kontak sebelum PAID, email transaksi Resend idempotent dan logging lokal tanpa kredensial.
  - [x] Lint, typecheck, 10 unit test, build; perbarui `PLAN.md` dan `DECISIONS.md`; commit.
  - [ ] Bayar Midtrans sandbox sampai status `PAID`; menunggu akun/kredensial sandbox.
- [ ] **Fase 6 — Penyelesaian**
  - [x] Upload foto kondisi PNG/WebP tervalidasi untuk serah-terima/pengembalian; masing-masing penyewa dan pemilik harus mengirim bukti.
  - [x] Status overdue dievaluasi pada halaman booking; sengketa bisa diajukan penyewa dan diselesaikan admin.
  - [x] Setelah kedua bukti kembali ada, admin menutup pesanan dan membuat refund deposit serta payout pending; admin mencatat potongan dan URL bukti transfer, pemilik melihat saldo, penyewa bisa memberi ulasan.
  - [x] Lint, typecheck, 10 unit test, build; migrasi diterapkan tanpa reset; perbarui `PLAN.md` dan `DECISIONS.md`; commit.
  - [ ] Skenario transaksi E2E penuh belum bisa dijalankan karena kredensial Midtrans sandbox belum tersedia.
- [x] **Fase 7 — CMS**
  - [x] Editor section landing JSON tervalidasi dengan draft/publish, visibilitas, urutan, pratinjau lewat data form, dan revalidasi halaman.
  - [x] Editor tema warna/font/logo/radius/mode terang-gelap dengan allowlist, pratinjau token, audit, dan token CSS dipakai global tanpa deploy.
  - [x] Master kategori/ukuran/warna/kota, aturan bisnis dapat diubah, dashboard admin transaksi/komisi/keuangan, dan audit log.
  - [x] Lint, typecheck, 12 unit test, build; migrasi master data diterapkan tanpa reset; perbarui `PLAN.md` dan `DECISIONS.md`; commit.
- [ ] **Fase 8 — 3D dan poles**
  - [x] Viewer GLB opsional via lazy load, upload admin dibatasi 5 MB dan cek header GLB v2; foto tetap jadi fallback.
  - [x] Metadata/Open Graph, sitemap dinamis produk/kategori, robots, loading/error/not-found, panduan cara kerja dan skip link aksesibilitas.
  - [x] Tambah 3 tes Playwright publik/mobile dan jalankan HTTP smoke test (semua 200); lint, typecheck, 13 unit test, build lolos.
  - [x] Tiga tes Playwright E2E publik/mobile lulus setelah Chromium terpasang dan DB lokal dihidupkan kembali.
  - [ ] Target Lighthouse belum terukur. Deploy Vercel belum disiapkan karena tidak ada konfigurasi akun/domain.
  - [x] Perbarui `PLAN.md` dan `DECISIONS.md`; commit implementasi fase.

## Struktur folder yang direncanakan

```text
.
├── src/app/                     # App Router, route groups, halaman, route handlers
│   ├── (auth)/                  # Login, register, forgot/reset password
│   ├── explore/                 # Katalog dan filter URL
│   ├── item/[slug]/             # Detail pakaian
│   ├── owner/                   # Dashboard/listing/booking/earnings pemilik
│   ├── admin/                   # Admin panel
│   └── api/                     # Auth, webhook, dan endpoint yang diperlukan
├── src/components/              # UI, layout, ClothingRail, galeri, form
├── src/lib/                     # Auth, DB, katalog, validasi, otorisasi, pricing
├── src/generated/prisma/        # Prisma Client hasil generate (tidak diedit manual)
├── prisma/                      # schema.prisma, migrations, seed
├── public/                      # Aset lokal non-rahasia dan placeholder yang diberi label
├── tests/                       # Unit/integrasi dan Playwright E2E
├── .env.example
├── DECISIONS.md
└── PLAN.md
```

Struktur dapat disesuaikan jika dokumentasi versi terpilih atau kebutuhan App Router mengharuskan perubahan; catat alasannya di `DECISIONS.md`.

## Environment variables yang diperkirakan

Variabel opsional diberi keterangan agar pengembangan lokal tanpa integrasi belum siap tetap bisa berjalan. `.env.example` hanya memuat nama dan placeholder instruksional, tidak berisi kredensial nyata.

| Variabel | Kegunaan | Fase |
|---|---|---|
| `DATABASE_URL` | URL koneksi PostgreSQL untuk aplikasi/Prisma | 1 |
| `DIRECT_URL` | Koneksi langsung PostgreSQL untuk migrasi bila provider memerlukan | 1 |
| `BETTER_AUTH_SECRET` | Secret sesi/auth; buat nilai acak lokal, jangan commit | 1 |
| `BETTER_AUTH_URL` | URL dasar auth/aplikasi lokal atau deployment | 1 |
| `GOOGLE_CLIENT_ID` | Google OAuth, dari Google Cloud Console | 1 |
| `GOOGLE_CLIENT_SECRET` | Google OAuth, dari Google Cloud Console | 1 |
| `RESEND_API_KEY` | Email verifikasi, reset password, dan transaksi | 1/5 |
| `EMAIL_FROM` | Pengirim email terverifikasi di Resend | 1/5 |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud untuk media pakaian | 3 |
| `CLOUDINARY_API_KEY` | Kredensial upload server Cloudinary | 3 |
| `CLOUDINARY_API_SECRET` | Secret Cloudinary server-side | 3 |
| `MIDTRANS_SERVER_KEY` | Midtrans Snap dan validasi webhook sandbox/produksi | 5 |
| `MIDTRANS_CLIENT_KEY` | Midtrans Snap client | 5 |
| `MIDTRANS_IS_PRODUCTION` | Pilih sandbox/produksi; default pengembangan sandbox | 5 |
| `OBJECT_STORAGE_*` | Endpoint/bucket/region/credentials untuk GLB bila fase 8 memakai object storage terpisah | 8 |
| `NEXT_PUBLIC_APP_URL` | URL publik untuk tautan, metadata, dan redirect | 1 |
| `SEED_ADMIN_EMAIL` | Email admin awal untuk seed lokal | 1 |
| `SEED_ADMIN_PASSWORD` | Password admin awal lokal; wajib diganti dan tidak boleh menjadi kredensial produksi tertanam | 1 |
| `SEED_DEMO_PASSWORD` | Password bersama akun demo lokal untuk seed idempoten | 1 |

Kebutuhan dan nama final akan diverifikasi terhadap dokumentasi resmi library/provider saat fase terkait dikerjakan. Kunci privat tidak boleh memakai prefix `NEXT_PUBLIC_`.
