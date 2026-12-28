# Loopwear — Keputusan Implementasi

## Fase 1

- **Prisma:** memakai Prisma ORM 7.10.1, versi stabil terakhir di major 7 yang didukung adaptor Prisma Better Auth. Dokumentasi Better Auth menyatakan adaptor tersebut belum mendukung Prisma 8. Prisma 7 dipakai melalui driver adapter PostgreSQL dan konfigurasi Prisma 7.
- **Akun ganda:** `User.roles` adalah array. Akun penyewa mendapat `RENTER`; pemilik mendapat `RENTER` dan `OWNER`; admin mendapat `ADMIN`. Form publik tidak menerima peran. Admin hanya dibuat oleh seed/server.
- **Batas waktu booking:** konfirmasi pemilik selama 24 jam dimulai setelah permintaan `REQUESTED`; masa bayar 2 jam dimulai setelah status berubah ke `APPROVED`. Keputusan ini melengkapi urutan waktu yang belum eksplisit di PRD.
- **Seed lokal:** admin dan akun demo mendapat password acak dari `.env` lokal yang berizin file terbatas dan diabaikan Git. Seed memakai upsert, tidak menghapus data. Akun contoh memakai email `.test`/`.local`, semua foto produk diberi tanda placeholder.
- **Email lokal:** tanpa kredensial Resend, aplikasi lokal mencetak tautan verifikasi/reset ke terminal. Seed menonaktifkan pengiriman email. Produksi wajib menyediakan Resend dan `EMAIL_FROM` yang sudah diverifikasi.
- **Google OAuth:** hanya ditampilkan bila kedua kredensial Google ada. Kredensial didapat dari Google Cloud Console dan URI redirect Better Auth diarahkan ke `https://<domain>/api/auth/callback/google` (lokal: `http://localhost:3000/api/auth/callback/google`). Belum diuji karena kredensial belum tersedia.
- **Konten awal:** hero, langkah how-it-works, tema, kategori, dan produk contoh diisi melalui seed ke database. Fallback pada kode hanya dipakai ketika database belum tersedia atau data tema/konten tidak valid; copy auth merupakan label antarmuka.
- **Rate limit:** memakai penyimpanan database Better Auth, bukan memori proses, agar counter tetap tersedia pada deployment serverless. Tabel `RateLimit` dimasukkan ke migrasi Prisma.
- **Build lokal:** `npm run build` memakai `next build --webpack`. Pada runner ini, build Turbopack gagal membuka port internal (`EPERM`); mode Webpack resmi Next.js berhasil. Konfigurasi Next memakai TypeScript compiler API karena runner CLI TypeScript mengembalikan stdout kosong saat Next meminta `--showConfig`.
- **Komponen UI:** shadcn/ui diinisialisasi dengan CLI resmi pada proyek Tailwind 4/Next 16. Button berasal dari source lokal `src/components/ui`; token shadcn terhubung ke warna tema Loopwear. Font Geist bawaan preset tidak dipakai karena PRD menetapkan Space Grotesk dan Manrope.
- **Advisori dependensi:** Prisma 7.10.1 dipertahankan karena batas kompatibilitas Better Auth. Override transitive `effect`, `mysql2`, dan `esbuild` ke rilisan patch yang telah diaudit untuk menghindari advisori tanpa upgrade major Prisma. `npm audit` terakhir melaporkan 0 vulnerabilities.

## Asumsi kerja berikutnya

- Nilai seed bisnis awal mengikuti PRD: komisi 15%, denda harian 1× harga harian, jeda cuci 1 hari, dan minimum sewa 1 hari.
- Foto/GLB, Midtrans, Cloudinary, Resend produksi, dan Google OAuth baru bisa diverifikasi setelah pemilik proyek menyediakan akun/kunci untuk fase yang menggunakannya.
