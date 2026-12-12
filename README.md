# Irfan Kusnadi — CV Digital & Portfolio (PWA)

## Isi folder
| File | Fungsi |
|---|---|
| `public/index.html` | Website + Admin Panel |
| `public/config.js` | Project URL dan publishable/anon key |
| `public/sw.js`, `manifest.webmanifest`, `icon-*.png` | PWA |
| `public/_headers`, `_redirects` | Header keamanan dan routing Netlify |
| `netlify.toml`, `build-config.js` | Build Netlify (deploy lewat Git) |
| `supabase-schema.sql` | Tabel, RLS, Storage, data awal |
| `.env.example` | Contoh environment variable |

## 1. Buat project Supabase
Daftar di https://supabase.com, klik **New project**, pilih region Singapore, tunggu sampai aktif.

## 2. Jalankan SQL
Buka **SQL Editor**, tempel seluruh isi `supabase-schema.sql`, klik **Run**.
Jika muncul peringatan "destructive operation", itu karena perintah `drop policy/trigger if exists`; lanjutkan.

## 3. Buat akun admin
1. **Authentication > Users > Add user > Create new user**. Isi email dan password kuat, centang **Auto Confirm User**.
2. Di **SQL Editor** jalankan (ganti emailnya):
   ```sql
   insert into public.app_admins (user_id)
   select id from auth.users where email = 'email-kamu@contoh.com'
   on conflict do nothing;
   ```
3. **Authentication > Sign In / Providers**: matikan **Allow new users to sign up**.

## 4. Storage
Bucket `portfolio` (publik, maks. 5 MB, JPG/PNG/WebP) beserta policy-nya sudah dibuat oleh SQL. Cukup cek di menu **Storage**.
Bucket publik berarti gambar bisa dibuka siapa pun yang tahu URL-nya, termasuk gambar karya berstatus draf (nama filenya acak). Jangan unggah file rahasia.

## 5. Isi konfigurasi
Ambil **Project URL** dan **Publishable key** (atau **anon** key) di **Project Settings > API Keys**.
Isi ke `public/config.js`:
```js
window.APP_CONFIG = {
  SUPABASE_URL: "https://xxxx.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_xxxx"
};
```
Key ini memang untuk browser; keamanan data dijaga RLS. **Jangan pernah** memakai `service_role` / `sb_secret_`.

## 6. Jalankan di komputer (opsional)
```bash
cd public
python3 -m http.server 8000
```
Buka http://localhost:8000. Jangan dibuka dengan klik ganda file (`file://`).

## 7. Deploy ke Netlify
**Cara A, tanpa Git (paling cepat):** isi `config.js`, buka https://app.netlify.com/drop, lalu seret **folder `public`** (bukan folder proyek).

**Cara B, lewat GitHub:** push folder proyek, di Netlify pilih **Add new site > Import an existing project**. Tambahkan environment variable `SUPABASE_URL` dan `SUPABASE_ANON_KEY` di **Site configuration > Environment variables**, lalu deploy. Saat build, `build-config.js` menulis `config.js` dari variabel itu (browser tidak bisa membaca environment variable server secara langsung). Setelah mengubah variabel, deploy ulang.

HTTPS aktif otomatis.

## 8. Isi konten
Buka `https://situs-kamu.netlify.app/#/admin`, login, lalu lengkapi:
1. **Profil**: foto, status ketersediaan, lokasi.
2. **Kontak**: nomor WhatsApp, email, Instagram. Tombol WhatsApp baru muncul setelah nomor diisi.
3. **Portfolio**: unggah karya.
4. **Tentang Saya, Pengalaman, Pendidikan, Skills**: periksa data awal. Tanggal kerja sengaja dikosongkan. Urutan diatur dengan tombol ↑ ↓.

## 9. Uji pemasangan PWA
- **Android (Chrome):** menu ⋮ > **Instal aplikasi**, atau tombol unduh di pojok kanan atas.
- **iPhone (Safari):** tombol Bagikan > **Tambah ke Layar Utama**.
- Uji offline: buka sekali, aktifkan mode pesawat, buka lagi. Data terakhir tampil dengan label "Mode offline". Gambar dari Storage dan perubahan data tetap butuh internet.

## Download CV
Tombol **Download CV** membuka dialog cetak; pilih **Simpan sebagai PDF**. Di browser dalam aplikasi (Instagram, WhatsApp) atau iPhone mode terpasang, dialog cetak bisa tidak muncul; buka di Safari/Chrome.

## Memperbarui website
Setelah mengubah file di `public/`, naikkan `VERSION` di `sw.js` (misalnya `ik-v2`), lalu deploy. Pengunjung akan melihat tombol "Muat ulang". Perubahan konten lewat Admin Panel tidak perlu deploy.

## Cek setelah online
- [ ] Login dan logout admin
- [ ] Tambah, ubah, sembunyikan, hapus satu karya
- [ ] Ganti foto profil
- [ ] Draf tidak tampil di jendela incognito
- [ ] Tombol WhatsApp membuka chat yang benar
- [ ] Download CV di HP
- [ ] Instal PWA

## Status pengujian
Sudah diuji lokal: SQL dan aturan RLS di PostgreSQL 16 (dengan tiruan skema `auth`/`storage`), alur website dan admin di Chromium dengan database tiruan, offline, dan kriteria installability Chrome.
Belum diuji: project Supabase asli, Netlify asli, perangkat iPhone/Android fisik, dan ikon Lucide (CDN tidak terjangkau saat pengujian).

## Jika bermasalah
| Gejala | Penyebab umum |
|---|---|
| "Website belum dihubungkan" | `config.js` kosong |
| "Akun ini tidak terdaftar sebagai admin" | Langkah 3.2 belum dijalankan |
| "Koneksi ke database gagal" | URL/key salah, SQL belum dijalankan, atau project Supabase sedang di-pause |
