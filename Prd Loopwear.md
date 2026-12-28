# PRD: Loopwear
**From your closet to someone else’s next look.**
Versi 1.0 · 28 Desember 2026

---

## 0. Instruksi untuk AI Agent (baca dulu)
1. Kerjakan **per fase** (bagian 14), berurutan. Jangan lanjut sebelum kriteria selesai fase terpenuhi.
2. Di akhir tiap fase jalankan `lint`, `typecheck`, `test`, `build`. Semua harus lolos. Laporkan hasilnya.
3. TypeScript `strict`. Tanpa `any` tanpa alasan tertulis.
4. **Tidak boleh ada konten hardcode** untuk teks, banner, kategori, produk, tema, dan tarif. Semua dari database.
5. Validasi input dengan Zod di server. Cek peran dan kepemilikan data di setiap Server Action dan Route Handler, bukan hanya di UI.
6. Uang disimpan sebagai integer Rupiah. Waktu disimpan UTC, ditampilkan `Asia/Jakarta`.
7. Rahasia hanya di `.env`; sediakan `.env.example`.
8. Jika ada yang ambigu, pakai asumsi di bagian 15, catat di `DECISIONS.md`, lanjutkan.
9. Pakai versi stabil terbaru tiap library, cek dokumentasi resminya, dan kunci di lockfile.

## 1. Ringkasan
Loopwear adalah marketplace sewa pakaian antar orang: kaos, dress, cosplay, kostum Halloween, prom dress, dan busana acara khusus. Pemilik menitipkan daftar pakaian, penyewa memesan per tanggal, Loopwear mengonfirmasi, menghubungkan keduanya, dan mengambil komisi.

**Tujuan MVP:** satu transaksi sewa bisa berjalan utuh, dari upload pakaian sampai pakaian kembali dan pemilik tercatat menerima bayaran.

**Di luar MVP:** aplikasi mobile native, chat realtime, integrasi API kurir, try-on AR, multi-bahasa, pencairan otomatis.

## 2. Peran Pengguna
| Peran | Bisa apa |
|---|---|
| Guest | Lihat landing, katalog, detail produk |
| Penyewa | Pesan, bayar, lacak pesanan, ulasan |
| Pemilik | Daftarkan pakaian, atur kalender, setujui pesanan, lihat pendapatan |
| Admin | Moderasi, kelola transaksi, atur tampilan dan konten |

Satu akun bisa menjadi penyewa sekaligus pemilik.

## 3. Tech Stack
| Lapisan | Pilihan |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS + shadcn/ui, tema via CSS variables |
| Animasi | Motion |
| 3D (opsional) | three.js, React Three Fiber, drei |
| Database | PostgreSQL (Supabase atau Neon) |
| ORM | Prisma |
| Auth | Better Auth (email + Google) |
| File | Cloudinary (gambar), object storage (file GLB) |
| Payment | Midtrans Snap (sandbox dulu) |
| Email | Resend |
| Form | React Hook Form + Zod |
| Test | Vitest + Playwright |
| Deploy | Vercel |

Catatan: di Next.js 16, `middleware.ts` digantikan `proxy.ts`.

## 4. Arah Desain (UI)
Referensi: https://dribbble.com/shots/27858549-Roobinium-Wear-Fashion-Ecommerce-Website-Product-Experience (dari screenshot pemilik proyek). Tiru gaya dan interaksinya. **Jangan** menyalin logo, nama, teks, atau foto Roobinium.

### Token default (bisa diubah admin)
| Token | Nilai |
|---|---|
| Aksen | `#4579F5` |
| Teks / gelap | `#27252C` |
| Latar halaman | `#F3F1EB` |
| Font judul | Space Grotesk Medium |
| Font isi | Manrope |

### Gaya
- Editorial minimalis: latar krem polos, banyak ruang kosong, garis pemisah tipis, tanpa bayangan berat.
- Header: logo `loopwear` (suku kata kedua berwarna aksen), label kecil di tengah, menu huruf kapital kecil di kanan (Collection, About, Bag).
- Hero: judul sangat besar 2 baris rata kiri, diakhiri titik berwarna aksen; keterangan kecil di kanan.
- Label kecil: huruf kapital, spasi huruf lebar, warna aksen atau abu.
- Tombol utama: biru, sudut sedikit membulat. Toggle segmen: pilihan aktif gelap.
- Pilihan warna berbentuk hang tag (label gantung).
- Mobile first; hormati `prefers-reduced-motion`; kontras WCAG AA (teks kecil di latar krem jangan terlalu pucat).

### Komponen utama: `ClothingRail`
- Garis rel horizontal dengan penutup di kedua ujung; 4 pakaian tergantung pada hanger kayu.
- Di bawah tiap item: nomor (01–04), nama, warna.
- Tombol panah kiri/kanan untuk geser; di mobile bisa swipe (1–2 item terlihat).
- Diam: pakaian tampak serong. Hover, fokus, atau tap: berputar menghadap depan, sedikit membesar, hanger berayun halus.
- Klik: buka detail produk.
- Data item dari database; admin memilih pakaian mana yang tampil.

## 5. Sitemap
**Publik**
`/` (landing) · `/explore` (homepage katalog) · `/item/[slug]` · `/how-it-works` · `/login` · `/register` · `/forgot-password` · `/reset-password` · `/terms` · `/privacy`

**Penyewa**
`/checkout/[bookingId]` · `/orders` · `/orders/[id]` · `/wishlist` · `/profile`

**Pemilik**
`/owner` · `/owner/items` · `/owner/items/new` · `/owner/bookings` · `/owner/earnings`

**Admin**
`/admin` · `/admin/users` · `/admin/items` · `/admin/bookings` · `/admin/payments` · `/admin/payouts` · `/admin/categories` · `/admin/content` · `/admin/theme` · `/admin/settings`

## 6. Fitur per Halaman
### Landing `/`
Section: hero, ClothingRail, kategori, produk unggulan, “How It Works” (6 langkah), ajakan jadi pemilik, testimoni, FAQ, footer. Urutan, tampil/sembunyi, teks, dan gambar tiap section diatur dari admin.

### Explore `/explore`
Pencarian; filter kategori, ukuran, warna, harga, kota, dan tanggal tersedia; urutkan; pagination. Filter tersimpan di URL.

### Detail produk
Toggle Front/Back, galeri foto, viewer 3D (jika ada GLB), ukuran dan panjang-lebar dalam cm, kondisi, harga per hari, deposit, kalender ketersediaan, info pemilik, ulasan, produk serupa.

### Checkout
Tanggal, metode serah terima (ambil sendiri atau dikirim), alamat, rincian biaya, persetujuan syarat, bayar.

### Dashboard pemilik
Form multi-langkah dengan draft: info, ukuran, foto (wajib depan; disarankan serong dan belakang), harga dan deposit, kalender blokir. Lihat pesanan, setujui/tolak, konfirmasi serah dan terima kembali, riwayat pendapatan.

### Akun: register, login, logout
- **Register:** nama, email, password (min. 8 karakter), atau Google. Verifikasi email wajib sebelum memesan atau mendaftarkan pakaian.
- **Login:** email + password atau Google. Setelah masuk, kembali ke halaman asal; admin ke `/admin`.
- **Logout:** tombol di menu profil (desktop dan mobile), sidebar pemilik, dan sidebar admin. Sesi dihapus di server, lalu diarahkan ke `/`. Halaman terlindungi tidak bisa dibuka lagi, termasuk lewat tombol back.
- **Lupa password:** tautan reset via email, sekali pakai, berlaku 1 jam.
- **Header:** guest melihat “Login”; pengguna masuk melihat menu profil (Pesanan, Wishlist, Dashboard Pemilik, Profil, Logout).
- **Keamanan:** password di-hash oleh Better Auth, cookie `HttpOnly` dan `Secure`, rate limit, pesan error tidak membocorkan apakah email terdaftar. Akun yang diblokir langsung kehilangan sesi.
- Peran admin tidak bisa didaftarkan lewat form publik.

## 7. Admin Panel (inti “changeable”)
- **Ringkasan:** jumlah transaksi, nilai transaksi, komisi, pesanan menunggu tindakan.
- **Moderasi:** setujui/tolak pakaian dengan alasan; blokir pengguna.
- **Pesanan:** lihat, ubah status sesuai aturan, tangani sengketa, potong/kembalikan deposit.
- **Pencairan:** daftar saldo pemilik, tandai sudah ditransfer, unggah bukti.
- **Content editor:** kelola section landing, banner, FAQ, testimoni, halaman statis. Ada preview, draft, publish.
- **Theme editor:** logo, warna, font (dari daftar), radius, tema terang/gelap. Berubah tanpa deploy ulang.
- **Master data:** kategori, ukuran, warna, kota.
- **Pengaturan:** persen komisi, denda telat, batas waktu bayar, lama jeda cuci.
- **Audit log:** siapa mengubah apa, kapan.

Implementasi: konten disimpan sebagai JSON tervalidasi Zod per tipe section. Setelah publish, panggil revalidasi cache.

## 8. Alur Bisnis
### Status pakaian
`DRAFT → PENDING_REVIEW → PUBLISHED | REJECTED`; `PUBLISHED ↔ PAUSED`

### Status pesanan
```
REQUESTED → APPROVED → PAID → HANDED_OVER → RETURNED → COMPLETED
     ↓          ↓        ↓          ↓            ↓
 REJECTED   EXPIRED  CANCELLED   OVERDUE     DISPUTED
```
1. Penyewa mengajukan pesanan (`REQUESTED`).
2. Pemilik/admin mengonfirmasi (`APPROVED`), tanggal ditahan.
3. Penyewa membayar dalam 2 jam, jika tidak `EXPIRED` dan tanggal dilepas.
4. Setelah `PAID`, kontak kedua pihak baru ditampilkan.
5. Serah terima: kedua pihak unggah foto kondisi.
6. Kembali: unggah foto kondisi lagi.
7. `COMPLETED`: deposit dikembalikan, saldo pemilik bertambah.

Transisi hanya lewat satu modul state machine; transisi tidak sah ditolak dan diuji.

### Perhitungan
- `biaya_sewa = harga_per_hari × jumlah_hari`
- `total_bayar = biaya_sewa + deposit + ongkir`
- `komisi = biaya_sewa × persen_komisi`
- `hak_pemilik = biaya_sewa − komisi`
- Deposit dan ongkir tidak kena komisi.
- Simpan snapshot harga dan persen komisi di tiap pesanan.

## 9. Pembayaran
- Buat transaksi Midtrans Snap dari server; nominal dihitung server.
- Status hanya diubah oleh webhook yang **signature-nya valid**, bukan oleh redirect browser.
- Webhook idempoten (notifikasi ganda tidak memproses dua kali).
- Cocokkan nominal dan `order_id`.
- MVP: pengembalian deposit dan pencairan pemilik diproses manual oleh admin dan dicatat.

## 10. Interaksi 3D
### Level 1: efek 3D dari foto (wajib, masuk MVP)
- Tiap pakaian punya 3 gambar PNG/WebP transparan: `angle` (serong), `front`, `back`.
- Rail: transisi `angle` → `front` memakai crossfade, `rotateY`, dan scale (Motion).
- Detail produk: toggle **Front / Back**, zoom, pilihan warna bila ada, tombol “Explore this piece” di kartu.
- Pemilik mengunggah foto pakaian di hanger dengan panduan posisi; latar dihapus otomatis (mis. add-on Cloudinary), admin memeriksa hasilnya.
- Semua gambar disamakan ukuran kanvas dan posisi gantungannya agar sejajar di rel.
- Jika foto `angle` atau `back` tidak ada, tampilkan `front` saja.

### Level 2: model 3D asli (opsional, fase akhir)
- Untuk item pilihan yang punya file GLB (diunggah admin): putar bebas dan zoom dengan React Three Fiber.
- Target di bawah 5 MB, lazy load, fallback ke Level 1.

## 11. Model Data
| Tabel | Kolom utama |
|---|---|
| User | id, name, email, phone, role, city, status |
| Item | id, ownerId, categoryId, title, slug, description, size, measurements, condition, pricePerDay, deposit, status, model3dUrl |
| ItemImage | id, itemId, url, view (ANGLE/FRONT/BACK/DETAIL), order |
| Category | id, name, slug, image, active |
| Availability | id, itemId, startDate, endDate, reason |
| Booking | id, code, itemId, renterId, startDate, endDate, status, rentFee, deposit, shippingFee, commissionRate, commission, ownerAmount, total, expiresAt |
| ConditionPhoto | id, bookingId, stage, uploadedById, url |
| Payment | id, bookingId, provider, providerOrderId, amount, status, rawPayload |
| Payout | id, ownerId, amount, status, proofUrl, paidAt |
| DepositRefund | id, bookingId, amount, deduction, reason, status |
| Review | id, bookingId, authorId, rating, comment |
| Wishlist | userId, itemId |
| ContentSection | id, page, type, order, data (JSON), visible, status |
| ThemeSetting | id, tokens (JSON), logoUrl |
| AppSetting | key, value |
| AuditLog | id, actorId, action, entity, entityId, diff, createdAt |

**Wajib:** cegah double booking di level database (exclusion constraint PostgreSQL pada rentang tanggal untuk status aktif, lewat migrasi SQL).

## 12. Keamanan dan Privasi
- Rate limit pada login, register, pesanan, dan upload.
- Validasi tipe dan ukuran file; hapus metadata EXIF.
- Alamat dan nomor HP hanya terlihat oleh pihak pesanan yang sudah dibayar dan admin.
- Kebijakan privasi dan persetujuan sesuai UU PDP.
- Tidak menyimpan data kartu pembayaran.

## 13. Kebutuhan Non-Fungsional
- Lighthouse mobile ≥ 85 (Performance), ≥ 90 (Accessibility, SEO).
- SEO: metadata per halaman, sitemap, Open Graph.
- Semua halaman punya state loading, kosong, dan error.
- Bahasa UI: Indonesia; slogan tetap bahasa Inggris.
- Sediakan seed: 1 admin, 3 pemilik, 3 penyewa, 6 kategori, 24 pakaian, konten landing.

## 14. Rencana Eksekusi
| Fase | Isi | Selesai jika |
|---|---|---|
| 1. Fondasi | Setup, database, auth, peran, layout, tema, seed | Register, login, logout, dan reset password jalan untuk 3 peran; halaman terlindungi sesuai peran |
| 2. Katalog | Landing, ClothingRail, explore, detail Front/Back, data dari DB | Rail berputar saat hover/tap; filter jalan; responsif di 360 px |
| 3. Pemilik | Upload pakaian, kalender, moderasi admin | Pakaian baru tampil setelah disetujui |
| 4. Booking | Pesanan, state machine, anti double booking | Dua pesanan bentrok: hanya satu lolos |
| 5. Payment | Midtrans sandbox, webhook, email | Bayar sandbox mengubah status jadi `PAID` |
| 6. Penyelesaian | Foto kondisi, deposit, payout, ulasan | Satu transaksi utuh sampai `COMPLETED` |
| 7. CMS | Content dan theme editor, audit log | Admin ubah hero dan warna tanpa deploy |
| 8. 3D dan poles | Viewer GLB (opsional), SEO, performa, E2E, deploy | Target bagian 13 tercapai |

**Skenario E2E wajib:** pemilik upload → admin setujui → penyewa pesan → disetujui → bayar → serah → kembali → selesai → payout tercatat.

## 15. Asumsi (ubah jika tidak sesuai)
| Hal | Asumsi |
|---|---|
| Pasar | Indonesia, Rupiah |
| Komisi | 15% dari biaya sewa |
| Minimal sewa | 1 hari |
| Denda telat | 1× harga harian per hari, dipotong dari deposit |
| Jeda cuci | 1 hari setelah pakaian kembali |
| Serah terima | Ambil sendiri atau kirim manual dengan input ongkir oleh pemilik saat menyetujui |
| Pembatalan | Penuh jika lebih dari 3 hari sebelum sewa; selain itu 50% biaya sewa. Deposit selalu kembali |
| Konfirmasi | Pemilik punya 24 jam, lalu `EXPIRED` |
