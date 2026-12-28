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

## Fase 2

- **Landing dan katalog publik:** hero, kategori, rail, FAQ, CTA, dan produk dibaca dari PostgreSQL. Seed lokal menyediakan 24 item, 6 kategori, dan 13 bagian konten. Foto asli belum disediakan, jadi semua gambar produk memakai SVG buatan proyek dengan penanda placeholder yang terlihat.
- **ClothingRail:** rail menampilkan maksimal empat item unggulan. Hover, fokus keyboard, dan tap mengubah tampilan angle menjadi front; panah serta swipe menggeser daftar. Semua animasi menghormati `prefers-reduced-motion`.
- **Filter tanggal:** filter explore menyingkirkan item yang memiliki rentang `Availability` bertabrakan. Reservasi belum dihitung sampai fase booking, dan kalender owner/detail baru dilanjutkan setelah alur ketersediaan fase 3–4.
- **Konten sosial:** testimonial seed diberi label “Konten contoh”; bukan testimoni pengguna sungguhan.
- **Foto placeholder:** aset SVG kategori asli disimpan di `public/placeholders/`; tidak mengambil logo, teks, atau foto dari referensi visual.
- **Login dari detail:** `callbackURL` diterima hanya bila berupa path relatif satu-origin (`/…`, bukan `//…`), lalu dipakai untuk email dan Google sign-in.
- **Verifikasi UI:** screenshot Firefox headless ditinjau pada viewport 360 px untuk `/`, `/explore`, dan `/item/sample-01`; homepage, explore, dan item juga memberi HTTP 200 pada server lokal.

## Fase 3

- **Aktivasi pemilik:** pengguna terdaftar dapat mengaktifkan peran `OWNER` sendiri setelah email diverifikasi. Aksi server membaca sesi dan menulis audit log; form tidak menerima user ID.
- **Draft dan moderasi:** form membuat listing `DRAFT`; kirim untuk review hanya mengizinkan draft/rejected milik sesi dan mensyaratkan foto tampak depan non-placeholder. Admin hanya mengubah status `PENDING_REVIEW`; penolakan wajib disertai alasan, persetujuan saja mengubah status menjadi `PUBLISHED`.
- **Upload lokal:** tanpa kunci Cloudinary, pengembangan memakai `public/uploads/<itemId>/` dengan nama UUID. Folder di-ignore Git. Simpanan lokal ini untuk dev satu mesin dan tidak persisten pada deployment serverless.
- **Cloudinary produksi:** backend mengunggah via HTTPS Basic Auth dan `CLOUDINARY_API_SECRET` tidak pernah sampai ke browser. Semua `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, dan `CLOUDINARY_API_SECRET` harus disediakan berpasangan; tanpa ketiganya upload non-lokal menolak dengan pesan konfigurasi.
- **Privasi upload:** hanya PNG/WebP tervalidasi dari header file, maksimum 5 MB per file dan 15 MB per request; pembersih metadata menghapus EXIF/XMP/ICC dan metadata teks umum. Batas 12 request upload per jam per user memakai tabel `RateLimit`.
- **Kalender pemilik:** `Availability` dipakai untuk rentang blok manual. Booking aktif belum ada, sehingga benturan booking level database diselesaikan di fase 4.

## Fase 4

- **Rentang sewa tanggal inklusif:** input kalender adalah tanggal sipil; booking menyimpan batas hari UTC pada timestamp tanpa waktu lokal. Constraint memakai `tsrange(startDate, endDate + interval '1 day', '[)')`, sehingga hari akhir ikut dikunci.
- **Batas approval/pembayaran:** permintaan memiliki 24 jam untuk keputusan pemilik. Approval menetapkan tenggat pembayaran 2 jam. Expiry dievaluasi pada pemuatan halaman pesanan/pemilik dan sebelum request/block kalender baru; deploy terjadwal disiapkan pada fase 8.
- **Status aktif penahan tanggal:** `REQUESTED`, `APPROVED`, `PAID`, `HANDED_OVER`, `RETURNED`, `OVERDUE`, dan `DISPUTED` menahan tanggal. `REJECTED`, `EXPIRED`, `CANCELLED`, dan `COMPLETED` melepaskannya.
- **Pengiriman manual:** penyewa memilih ambil sendiri atau kirim. Pemilik menetapkan ongkir ketika menyetujui permintaan; ongkir dan semua harga tetap integer Rupiah. Biaya sewa, deposit, komisi, bagian pemilik, dan total disimpan sebagai snapshot.
- **Pembatalan:** fase ini menyediakan batal untuk `REQUESTED`/`APPROVED`; refund pembatalan yang sudah dibayar menunggu integrasi payment/refund di fase 5–6.
- **Uji exclusion:** transaksi sementara memasukkan booking dengan rentang bertumpuk terhadap item demo, PostgreSQL menolak insert kedua, dan savepoint mengembalikan semua fixture tanpa perubahan permanen.

## Fase 5

- **Snap server redirect:** checkout membuat transaksi lewat API Snap server-side memakai harga booking tersimpan dan server key. Order memakai `<booking-code>-P<attempt>`; sesi `PENDING` yang masih ada dipakai kembali, percobaan gagal dibatasi lima kali. Client key divalidasi sebagai bagian konfigurasi Midtrans tetapi tidak dikirim ke browser karena alur memakai redirect hosted Snap.
- **Verifikasi webhook:** mengikuti dokumentasi Midtrans saat implementasi: Signature Secret Key terpisah digunakan untuk SHA-512 `order_id + status_code + gross_amount + signature_secret`; order dan integer Rupiah harus cocok. Hanya capture/settlement dengan fraud status `accept` mengubah booking menjadi PAID. Sukses setelah booking tutup dicatat sebagai `LATE_SUCCESS` untuk tindak lanjut manual, tidak mengaktifkan booking.
- **Kontak pesanan:** nomor telepon dan alamat ditulis hanya saat checkout dan hanya untuk booking penyewa sendiri. UI penyewa menampilkannya setelah status melewati pembayaran. Data tidak dimasukkan ke payload audit.
- **Email:** permintaan booking, keputusan pemilik, dan pembayaran terkonfirmasi mengirim Resend dengan idempotency key tetap. Lokal tanpa Resend mencatat pratinjau di terminal. Kegagalan email tidak membatalkan transisi bisnis.
- **Batas pengujian provider:** kredensial Midtrans dan Resend tidak tersedia. Unit signature/nominal dan build aplikasi lolos, tetapi request sandbox, webhook provider, serta inbox email sungguhan belum bisa diverifikasi sampai akun disiapkan.

## Fase 6

- **Foto kondisi:** kedua pihak wajib mengirim satu foto PNG/WebP maksimum 5 MB pada tahap serah-terima dan pengembalian. File diproses dengan sanitizer yang sama seperti upload listing dan memakai kuota upload per akun. Perubahan tahap booking otomatis hanya terjadi setelah pemilik dan penyewa sama-sama mengirim bukti.
- **Overdue dan sengketa:** lewat tenggat pengembalian diproses saat halaman booking/pemilik dibuka (lazy evaluation). Penyewa bisa membuka sengketa pada booking yang telah dibayar; admin memilih resolusi selesai atau batal. Tidak ada refund otomatis untuk sengketa batal karena aturan biaya/potongan sengketa tidak ditentukan PRD.
- **Refund deposit dan payout:** penyelesaian oleh admin membuat ledger PENDING untuk refund penuh deposit dan bagian pemilik. Admin dapat mengurangi refund dengan alasan dan menandai transfer manual; URL bukti transfer wajib untuk payout. Sistem tidak mengklaim transfer terjadi, hanya mencatat tindakan admin.
- **Ulasan:** penyewa bisa memberi rating 1–5 dan teks setelah booking COMPLETED; satu ulasan per penyewa per booking. Ulasan tampil di halaman produk.
- **Validasi alur:** migrasi `20261229100000_completion` menambah tabel tanpa menghapus data dan berhasil dijalankan di database lokal. Unit test tidak menguji transaksi dengan provider pembayaran nyata; E2E skenario penuh masih bergantung pada akun Midtrans sandbox.

## Fase 7

- **CMS section:** hanya tipe hero, FAQ, langkah, testimonial, dan ajakan pemilik yang diterima. JSON divalidasi dengan schema per tipe; draft tidak muncul di landing, publish/visibility/order memicu revalidasi. Editor mengizinkan edit JSON untuk section yang tersedia dan draft hero baru.
- **Theme:** allowlist warna hex enam digit, font (Space Grotesk, Manrope, Arial), radius (sm/md/lg), dan mode terang/gelap. Perubahan diterbitkan langsung pada record theme; header logo dapat berupa URL HTTPS yang divalidasi dan gambar memakai Next Image unoptimized supaya domain bebas tanpa mengubah konfigurasi host.
- **Master data:** kategori tetap pada tabel Category; ukuran/warna/kota disimpan di MasterOption dengan nilai nonaktif dipertahankan. Catalog filter memakai master options aktif bila tersedia, dan memakai nilai listing sebagai fallback untuk mempertahankan data lama.
- **Business settings:** nilai default asumsi PRD 15%, 1 hari, denda 1×, jeda cuci 1 hari, keputusan 24 jam, dan bayar 120 menit. Perubahan baru dipakai booking berikutnya; snapshot pesanan lama dipertahankan.
- **Audit:** editor konten, tema, master data, pengaturan, penyelesaian, refund, dan payout membuat AuditLog. Migrasi `20261229113000_master_option` menambah tabel additive; kedua migrasi fase ini diterapkan di DB lokal tanpa reset.
- **Pengujian:** validasi CMS dan tema mendapat 2 unit test. Pengujian tidak mengubah transaksi database.

## Fase 8

- **Model 3D:** belum ada model GLB dari pemilik proyek, sehingga item default memakai galeri foto. Admin dapat unggah GLB versi 2 maksimum 5 MiB; magic header, versi, dan byte length divalidasi. Di detail item, model-viewer Google versi 4.4.0 baru dimuat saat disclosure dibuka dan foto tetap fallback. Development menyimpan file lokal; deployment memerlukan Cloudinary raw upload keys. Upload besar atau GLB invalid ditolak.
- **SEO:** metadata root dan per-item, Open Graph lokal buatan proyek, `sitemap.xml` dari listing published/kategori aktif, `robots.txt` menutup rute akun/admin/API. `/terms` dan `/privacy` diberi noindex dan dikeluarkan dari sitemap karena isi legal masih draft.
- **Loading/error/akses:** route-level loading skeleton, error boundary retry, not-found, reduced-motion skeleton, dan skip link keyboard. Halaman menggunakan landmark main dan label form yang ada.
- **E2E dan Lighthouse:** 3 tes Playwright ditambahkan untuk landing, katalog, detail/OG, dan horizontal overflow 360 px. Percobaan runner gagal sebelum membuka browser karena Chromium headless shell tidak ada; unduh lewat jaringan berhenti pada 10%. HTTP smoke lokal membuktikan `/`, `/explore`, `/how-it-works`, `/terms`, `/privacy`, `/robots.txt`, `/sitemap.xml`, dan `/item/sample-01` semuanya 200. Lighthouse belum dijalankan, jadi target performa/aksesibilitas/SEO tidak diklaim tercapai.
- **Deploy:** belum dilakukan karena tidak ada akun/domain/config deployment atau kredensial provider dari pemilik proyek.
