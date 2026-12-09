# NaskahCV — Template CV ATS-Friendly (Tanpa Database & Tanpa AI)

Aplikasi web open-source untuk menyusun CV siap ATS berbasis template siap pakai tanpa login, tanpa database, dan tanpa AI automation—lengkap dengan editor interaktif, pratinjau kertas A4 satu kolom secara langsung, dan ekspor file Microsoft Word (`.docx`) serta PDF.

## Fitur Utama

- **Template CV Siap Pakai (ID & EN)**: Tersedia template *Lulusan Baru (Fresh Graduate)*, *Profesional Berpengalaman*, *Mahasiswa & Pelamar Magang*, *English ATS Resume*, dan *Mulai dari Kosong*.
- **Bantuan Pengisian Terstruktur**: Dilengkapi contoh kerangka kalimat ringkasan profesional, contoh poin pengalaman kerja dengan kata kerja aktif, dan tombol tambah cepat keterampilan.
- **Tanpa Database & Tanpa AI**: Seluruh perubahan draft disimpan otomatis di `localStorage` browser pengguna tanpa mengirim data ke database atau layanan AI eksternal.
- **Ekspor Word (`.docx`) & PDF Asli**: Menghasilkan file `.docx` dan `.pdf` A4 satu kolom dengan teks yang dapat diseleksi, disalin, dan disunting ulang.
- **Pemeriksaan Kelengkapan & Keterbacaan ATS**: Panel cek fakta lokal untuk memastikan kontak, struktur satu kolom, dan bagian inti CV sudah lengkap.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

## Pengujian & Build

```bash
npm test
npm run lint
npm run build
```
