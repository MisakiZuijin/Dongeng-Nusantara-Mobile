# Panduan Upload Google Play Store — Dongeng Nusantara

Dokumen ini berisi seluruh data siap salin untuk mengisi **Google Play Console** (`com.ti23a2.dongengnusantara`).

---

## 1. Informasi Store Listing (Bahasa Indonesia)

- **Nama Aplikasi (maks. 30 karakter):**
  `Dongeng Nusantara`
- **Deskripsi Singkat (maks. 80 karakter — 76 karakter):**
  `Dongeng rakyat Indonesia beranimasi, narasi suara & audio tidur ramah anak.`
- **Kategori:** `Education` (Pendidikan) atau `Books & Reference`
- **Tag:** Cerita Anak, Dongeng Nusantara, Audio Tidur, Edukasi, Budaya Indonesia

### Deskripsi Lengkap (Siap Salin)
```text
Hidupkan kembali kehangatan dongeng warisan Nusantara sebelum tidur!

Dongeng Nusantara adalah aplikasi buku cerita rakyat Indonesia beranimasi interaktif yang dirancang khusus untuk anak usia 3–10 tahun—bebas iklan pihak ketiga dan aman untuk keluarga.

FITUR UTAMA:
• Koleksi Cerita Rakyat Nusantara: Timun Mas & Buto Ijo (Jawa Tengah), Sang Kancil & Kawanan Buaya (Jawa Barat), Legenda Danau Toba (Sumatera Utara), Bawang Merah & Bawang Putih (Riau), Legenda Pesut Mahakam (Kalimantan Timur), Kebijaksanaan Nene Mallomo (Sulawesi Selatan), dan Legenda Burung Cendrawasih (Papua), serta cerita terbaru yang diperbarui secara berkala.
• Ilustrasi Hidup & Animasi Otomatis: Adegan cerita bergerak otomatis mengikuti alur narasi lengkap dengan efek suara ramah anak dan musik latar khas daerah.
• Narasi Suara & Karaoke Kata-per-Kata: Membantu anak belajar membaca sambil mendengarkan dongeng dengan sorotan kata yang sinkron.
• Audio Pengantar Tidur (Bedtime Audio): Alunan lembut Gamelan & suara alam Nusantara dengan pengatur waktu tidur otomatis.
• Multi Profil Anak & Tantangan 7 Malam: Simpan progres baca, cerita favorit, dan pencapaian membaca untuk setiap anak di rumah.
• Kendali Orang Tua (Parental Gate): Pengaturan akun dan profil terlindungi verifikasi orang tua atau PIN 4 digit, dilengkapi mode baca offline & sinkronisasi akun keluarga.

Aman untuk anak • Tanpa iklan pihak ketiga • Kaya pesan moral budaya Indonesia.
```

---

## 2. Aset Visual yang Sudah Disiapkan

- **App Icon (`512 × 512 px` PNG):** `mobile/play-store/assets/app-icon-512x512.png`
- **Feature Graphic (`1024 × 500 px` PNG):** `mobile/play-store/assets/feature-graphic-1024x500.png`
- **Screenshot HP (Disarankan ambil 4–6 screenshot 9:16 dari APK/Web):**
  1. Beranda Dongeng Nusantara (pilihan pulau & cerita unggulan)
  2. Layar Pembaca Cerita dengan animasi hidup & sorotan karaoke
  3. Audio Pengantar Tidur (Bedtime Audio)
  4. Pilihan Profil Anak & Tantangan 7 Malam
  5. Pengaturan Orang Tua (Parental Gate)

---

## 3. URL Kebijakan Privasi & Hapus Akun (GitHub Pages)

File HTML siap tayang sudah dibuat di folder `mobile/docs/`:
- `mobile/docs/index.html`
- `mobile/docs/privacy-policy.html`
- `mobile/docs/delete-account.html`

**Cara mengaktifkan gratis via GitHub Pages (1 menit):**
1. Push commit terbaru ke repository GitHub `MisakiZuijin/Dongeng-Nusantara-Mobile`.
2. Buka repository di GitHub → **Settings** → **Pages**.
3. Pada **Source**, pilih **Deploy from a branch** → branch `master`, folder **`/docs`** → klik **Save**.
4. Setelah 1–2 menit, URL publik Anda siap dipakai di Play Console:
   - **Privacy Policy URL:** `https://misakizuijin.github.io/Dongeng-Nusantara-Mobile/privacy-policy.html`
   - **Delete Account URL:** `https://misakizuijin.github.io/Dongeng-Nusantara-Mobile/delete-account.html`

---

## 4. Panduan Pengisian Kuesioner Google Play Console

### A. App Access (Akun Demo Reviewer — Wajib!)
- Pilih: **All or some functionality in my app is restricted**
- Tambahkan kredensial 1 akun Keluarga demo (buat 1 akun biasa lewat menu *Daftar Sekarang* di aplikasi) agar reviewer Google Play bisa menguji fitur login + sinkronisasi.
- Cantumkan catatan: *"App also supports instant Guest Mode ('Lanjut sebagai Tamu'). Parental Settings is protected by a math multiplication Parental Gate."*

### B. Target Audience & Content (Families Policy)
- **Target Age Group:** Centang **5 and under**, **6–8**, dan **9–12**.
- **Ads:** Pilih **No, my app does not contain ads**.
- **Designed for Families:** Aplikasi sudah memakai **Parental Gate**, bebas iklan pihak ketiga, dan tidak meminta izin berbahaya (`RECORD_AUDIO` sudah dihapus & diblokir di `app.json`).

### C. Data Safety Form
- **Does your app collect or share any of the required user data types?** → **Yes** (hanya jika pengguna membuat Akun Keluarga).
- **Is all of the user data collected by your app encrypted in transit?** → **Yes** (HTTPS/TLS ke Supabase).
- **Do you provide a way for users to request that their data is deleted?** → **Yes**, isi dengan URL `delete-account.html`.
- **Data types collected (App functionality only, NOT shared with third parties, Optional):**
  - *Personal info → Name* (Nama orang tua / panggilan profil anak)
  - *Personal info → Email address* (Login Akun Keluarga via Supabase Auth)
  - *App activity → App interactions / Other actions* (Riwayat halaman baca & cerita favorit)

### D. Content Rating (IARC)
- Jawab **No** pada seluruh pertanyaan kekerasan, konten dewasa, bahasa kasar, perjudian, dan berbagi lokasi/chat bebas → rating otomatis **3+ / Everyone**.

---

## 5. Langkah Build `.aab` Produksi & Upload ke Play Console

1. Pastikan migrasi RPC `delete_own_account()` sudah dijalankan di **Supabase Dashboard → SQL Editor** dari file:
   `mobile/supabase/migrations/20261221000001_delete_own_account_rpc.sql`
2. Jalankan build Android App Bundle (`.aab`) di folder `mobile`:
   ```bash
   cd mobile
   npx eas-cli login
   npx eas-cli build --platform android --profile production
   ```
3. Unduh file `.aab` hasil build dari dashboard Expo EAS, lalu upload ke **Google Play Console → Testing → Closed testing** (untuk akun Personal baru, selesaikan minimal 12 tester selama 14 hari sebelum rilis ke **Production**).
