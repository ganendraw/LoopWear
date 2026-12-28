# Loopwear — Rencana Implementasi

Rencana ini mengikuti fase pada `Prd Loopwear.md` §14. Kerjakan satu fase per giliran dan tunggu instruksi **“lanjut”** setelah laporan tiap fase.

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
- [ ] **Fase 2 — Katalog**
  - [ ] Landing dengan section, kategori, produk unggulan, FAQ, testimoni, dan footer berbasis database/CMS.
  - [ ] `ClothingRail` empat item, efek angle→front, kontrol keyboard/tap/swipe, reduced motion, dan data item dari database.
  - [ ] Explore: pencarian, filter, sorting, pagination, tanggal tersedia; filter tersimpan di URL.
  - [ ] Detail item: galeri, Front/Back, zoom, ukuran, kondisi, kalender, pemilik, ulasan, produk serupa; placeholder foto yang jelas jika foto belum tersedia.
  - [ ] Pastikan layout berfungsi pada lebar 360 px.
  - [ ] Lint, typecheck, test, build; perbarui `PLAN.md` dan `DECISIONS.md`; commit.
- [ ] **Fase 3 — Pemilik**
  - [ ] Form listing bertahap dengan draft, validasi server Zod, upload foto aman, dan kalender ketersediaan/blokir.
  - [ ] Dashboard pemilik untuk daftar dan status pakaian/pesanan.
  - [ ] Moderasi admin setujui/tolak dengan alasan; hanya item disetujui yang tampil publik.
  - [ ] Lint, typecheck, test, build; perbarui `PLAN.md` dan `DECISIONS.md`; commit.
- [ ] **Fase 4 — Booking**
  - [ ] Pengajuan booking dan perhitungan Rupiah integer dengan snapshot tarif/komisi.
  - [ ] Satu modul state machine tervalidasi dan otorisasi peran/kepemilikan pada setiap server action/handler.
  - [ ] Anti double-booking lewat exclusion constraint PostgreSQL pada rentang tanggal dan migrasi SQL.
  - [ ] Persetujuan pemilik, ongkir manual, expiry, pembatalan, dan halaman pesanan.
  - [ ] Uji dua booking bentrok: paling banyak satu berhasil.
  - [ ] Lint, typecheck, test, build; perbarui `PLAN.md` dan `DECISIONS.md`; commit.
- [ ] **Fase 5 — Payment**
  - [ ] Midtrans Snap sandbox dibuat server-side dengan nominal dari server.
  - [ ] Webhook signature, pencocokan order/nominal, idempotensi, dan perubahan status hanya melalui webhook tervalidasi.
  - [ ] Email transaksional Resend dan alur gagal/berhasil.
  - [ ] Lint, typecheck, test, build; perbarui `PLAN.md` dan `DECISIONS.md`; commit.
- [ ] **Fase 6 — Penyelesaian**
  - [ ] Foto kondisi saat serah terima dan pengembalian dengan validasi upload.
  - [ ] Penanganan overdue/sengketa, refund deposit manual, saldo/payout pemilik manual dengan bukti, dan ulasan.
  - [ ] Selesaikan skenario E2E transaksi sampai `COMPLETED` dan payout tercatat.
  - [ ] Lint, typecheck, test, build; perbarui `PLAN.md` dan `DECISIONS.md`; commit.
- [ ] **Fase 7 — CMS**
  - [ ] Editor konten section/banner/FAQ/testimoni/halaman statis dengan draft, preview, publish, validasi JSON Zod, dan revalidasi cache.
  - [ ] Editor tema dari token CSS, pilihan font, radius, logo, tema terang/gelap.
  - [ ] Master kategori/ukuran/warna/kota, pengaturan bisnis, dashboard admin, audit log.
  - [ ] Lint, typecheck, test, build; perbarui `PLAN.md` dan `DECISIONS.md`; commit.
- [ ] **Fase 8 — 3D dan poles**
  - [ ] Viewer GLB opsional, lazy load, batas ukuran dan fallback ke foto.
  - [ ] SEO metadata, sitemap, Open Graph, loading/empty/error state, aksesibilitas, performa, serta E2E.
  - [ ] Verifikasi target Lighthouse bagian 13 dan siapkan deploy Vercel bila konfigurasi tersedia.
  - [ ] Lint, typecheck, test, build; perbarui `PLAN.md` dan `DECISIONS.md`; commit.

## Struktur folder yang direncanakan

```text
.
├── app/                         # App Router, route groups, halaman, route handlers
│   ├── (public)/                # Landing, katalog, detail, halaman informasi
│   ├── (auth)/                  # Login, register, forgot/reset password
│   ├── (renter)/                # Checkout, orders, wishlist, profile
│   ├── owner/                   # Dashboard/listing/booking/earnings pemilik
│   ├── admin/                   # Admin panel
│   └── api/                     # Auth, webhook, dan endpoint yang diperlukan
├── components/                  # Komponen UI, layout, ClothingRail, form
├── lib/                         # Auth, DB, validasi, otorisasi, state machine, pricing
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

Kebutuhan dan nama final akan diverifikasi terhadap dokumentasi resmi library/provider saat fase terkait dikerjakan. Kunci privat tidak boleh memakai prefix `NEXT_PUBLIC_`.
