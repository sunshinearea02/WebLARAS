# LARAS versi Next.js (sedang dipindah bertahap)

Web LARAS yang baru, dibuat dengan **Next.js 16 + Tailwind CSS 3**. Tampilannya meniru persis web Laravel,
termasuk palet warnanya (`tailwind.config.js` = salinan `resources/views/partials/theme.blade.php`).
Web Laravel tetap online sampai semua halaman selesai dipindah.

## Status pemindahan

| Halaman | Status |
|---|---|
| Beranda `/` | ✅ Next.js (posko dari database + cuaca BMKG) |
| Edukasi `/edukasi` | ✅ Next.js |
| Kontak Darurat `/kontak-darurat` | ✅ Next.js (peta Leaflet) |
| Pemantauan & Evakuasi `/peta-evakuasi` | ✅ Next.js (peta, rute, laporan jalan wajib foto + lokasi GPS). Petugas: angka sensor per titik, menu + di peta (lapor hambatan, tambah posko, tambah node), Edit lokasi node & Nonaktifkan posko di pop-up, Verifikasi / Hapus laporan jalan di pop-up laporan |
| Check-in Warga `/check-in` | ✅ Next.js: warga melihat daftar & cari keluarga; petugas melihat form check-in + tabel data warga per posko (bisa hapus) |
| Login petugas `/login` | ✅ Next.js (tabel `users` yang sama, password bcrypt). Belum berbagi sesi dengan Laravel |
| Kelola Petugas `/petugas` (Laravel: `/register`) | ✅ Next.js, khusus admin: setujui / tolak pendaftar kader, buat akun kader/admin (hash `$2y$`, tetap bisa login di Laravel). Form daftar mandiri `/daftar` masih di Laravel |
| Dashboard Sensor `/data-teknis` | ✅ Next.js, khusus petugas (status, bacaan sensor, daya node, grafik riwayat, prediksi 1 jam) |
| Data Lanskap `/lanskap`, `/lanskap/isi`, `/lanskap/panduan` | ✅ Next.js: daftar & panduan untuk umum; isi, edit, hapus khusus petugas |
| Tanya LARAS (pop-up di semua halaman, `/api/chatbot`) | ✅ Next.js: pop-up chat, `/tanya-laras` lama dialihkan ke pop-up. Gemini 2.5 Flash dengan data sensor, BMKG, node & posko; tanpa `GEMINI_API_KEY` memakai jawaban cadangan berbasis aturan |
| Daftar kader `/daftar` | ✅ Next.js: akun kader berstatus PENDING sampai disetujui admin di `/petugas` |
| Kelola Warga (nomor WA) `/kontak-warga` | ✅ Next.js (admin & kader): tambah / hapus nomor per desa. Tidak mengirim WA; pengiriman tetap lewat alur Laravel/n8n |
| Verifikasi peringatan & `/api/n8n/alert-tick` | ⏳ tetap di Laravel (verifikasi lewat WhatsApp) |

## Online (Vercel)

Project Vercel **laras-system** (https://laras-system.vercel.app): Root Directory `laras-next`, production branch `laras-nextjs`.
Env: `DATABASE_URL` (Supabase Transaction pooler, port 6543), `SESSION_SECRET`, `GEMINI_API_KEY` (opsional).
Web Laravel tetap di project **web-laras** dari branch `main`.

## Menjalankan di laptop

```
npm install
copy .env.example .env.local   (lalu isi DATABASE_URL)
npm run dev
```

Untuk uji lokal, `DATABASE_URL=sqlite:C:/path/laras.sqlite` (SQLite bawaan Node, tidak perlu pasang apa-apa).

## Deploy ke Vercel (proyek baru, terpisah dari Laravel)

1. Vercel → **Add New → Project** → pilih repo `WebLARAS`.
2. **Root Directory**: `laras-next`. Framework terdeteksi otomatis: Next.js.
3. **Environment Variables**:
   - `DATABASE_URL` = URL Postgres Supabase, sama dengan yang dipakai Laravel
     (Supabase → Project Settings → Database → Connection string, pilih *Transaction pooler*, port 6543).
   - `NEXT_PUBLIC_LARAS_LEGACY_URL` = `https://web-laras.vercel.app`
   - `GEMINI_API_KEY` = kunci Gemini untuk Tanya LARAS (opsional; tanpa ini chatbot memakai jawaban cadangan)
   - `SESSION_SECRET` = teks acak minimal 32 karakter (kunci cookie login), misalnya dari `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`
4. Deploy. Web Laravel di `web-laras.vercel.app` tidak berubah.

## Struktur

```
src/app/            halaman (page.js) per alamat
src/components/     Navbar, Footer, tombol mengambang
src/lib/db.js       koneksi database (Postgres atau SQLite), hanya di server
src/lib/sensor.js   rumus data sensor (hujan per jam, guncangan, status node), sama dengan Laravel
src/lib/bmkg.js     prakiraan cuaca BMKG
src/lib/laras.js    konfigurasi wilayah, posko, kontak darurat (= config/laras.php)
```
