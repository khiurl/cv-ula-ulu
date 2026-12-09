# PRODUCT REQUIREMENTS DOCUMENT (PRD)

# ATS-Friendly CV Generator --- Open-Source MVP

**Dokumen:** PRD + Spesifikasi Implementasi untuk AI Coding Agent\
**Versi:** 1.0\
**Status:** Siap dieksekusi\
**Bahasa dokumen:** Bahasa Indonesia\
**Jenis produk:** Aplikasi web open-source, gratis, tanpa login\
**Prioritas:** MVP yang berfungsi end-to-end, aman, mudah dijalankan,
dan mudah dikembangkan

------------------------------------------------------------------------

## 0. Instruksi Utama untuk AI Coding Agent

Bangun aplikasi sesuai dokumen ini sebagai aplikasi yang benar-benar
berfungsi, bukan sekadar mockup atau tampilan statis.

**Prioritas utama:** 1. Implementasikan alur lengkap dari input cerita
hingga CV dapat diedit, tersimpan, dan diunduh sebagai PDF maupun DOCX.
2. Pertahankan seluruh batasan MVP dan aturan bisnis yang dijelaskan di
dokumen ini. 3. Jangan mengarang data pengguna, pengalaman, pendidikan,
sertifikasi, pencapaian, atau keterampilan. 4. Pastikan aplikasi tetap
dapat dijalankan secara lokal tanpa API Key dengan mock generator. 5.
Terapkan keamanan sesi dan database di sisi server. Jangan mengandalkan
validasi frontend sebagai perlindungan keamanan. 6. Jangan menyatakan
fitur selesai sebelum implementasi dan pengujiannya benar-benar
berhasil.

### Cara bekerja yang diharapkan

-   Periksa struktur repository dan file yang sudah ada sebelum mengubah
    apa pun.
-   Jika repository kosong, inisialisasi proyek menggunakan tech stack
    yang ditentukan.
-   Buat rencana singkat, lalu implementasikan secara bertahap sampai
    seluruh MVP selesai.
-   Jangan berhenti setelah membuat landing page atau kerangka proyek.
-   Jangan mengganti teknologi inti tanpa alasan teknis yang kuat. Jika
    ada hambatan, jelaskan dan pilih alternatif yang paling dekat dengan
    spesifikasi.
-   Gunakan versi dependency yang stabil dan saling kompatibel.
-   Jangan menaruh secret/API key di source code, commit, browser, atau
    file yang dapat diakses publik.
-   Buat `.env.example`, migration SQL, seed/demo data bila diperlukan,
    README, dan automated tests.
-   Jika kredensial layanan eksternal belum tersedia, selesaikan
    implementasi dengan mock mode dan dokumentasikan cara mengaktifkan
    integrasi aslinya.
-   Setelah implementasi, jalankan lint, type-check, test, dan build.
    Perbaiki error yang ditemukan.
-   Jangan mengklaim deployment, integrasi, atau pengujian berhasil jika
    belum benar-benar dilakukan.

------------------------------------------------------------------------

## 1. Ringkasan Produk

### 1.1 Tujuan (Why)

Menyediakan aplikasi web open-source dan gratis yang membantu pencari
kerja menyusun CV ATS-friendly secara mudah. Pengguna cukup menuliskan
cerita bebas mengenai dirinya, pendidikan, pengalaman, organisasi,
proyek, dan keterampilan. Sistem mengubah cerita tersebut menjadi draf
CV yang terstruktur dan profesional.

Pengguna tidak perlu memahami aturan tata letak CV atau menulis kalimat
profesional sejak awal.

### 1.2 Target Pengguna (Who)

-   Fresh graduate.
-   Mahasiswa dan lulusan baru.
-   Career switcher.
-   Pencari kerja umum.
-   Pengguna awam yang belum memahami format CV ATS.

### 1.3 Nilai Utama (What)

Aplikasi mengubah cerita bebas menjadi CV ATS-friendly dengan
karakteristik:

-   Satu kolom dan urutan baca yang jelas.
-   Hitam-putih, sederhana, dan profesional.
-   Heading standar yang mudah dikenali sistem ATS.
-   Teks dapat diedit langsung.
-   Dapat diunduh menjadi PDF dan Microsoft Word (`.docx`).
-   Bahasa output mengikuti bahasa input, terutama Bahasa Indonesia atau
    Bahasa Inggris.
-   Tidak mengarang fakta yang tidak diberikan pengguna.

**Catatan:** Gunakan istilah "ATS-friendly" atau "dirancang agar
kompatibel dengan ATS". Jangan menjanjikan bahwa CV pasti lolos seluruh
sistem ATS karena setiap ATS dapat memiliki aturan parsing yang berbeda.

------------------------------------------------------------------------

## 2. Sasaran dan Batasan MVP

### 2.1 In-Scope

1.  Mode tamu penuh: tanpa registrasi, login, OAuth, atau pembayaran.
2.  Satu kotak input cerita bebas.
3.  Tombol "Gunakan Data Contoh Fiktif" untuk mencoba aplikasi.
4.  Validasi input minimal 30 dan maksimal 4.000 karakter.
5.  AI generator menggunakan provider LLM yang dapat dikonfigurasi.
6.  Mock generator lokal sebagai fallback ketika API Key tidak tersedia,
    kuota habis, atau provider gagal.
7.  Hasil AI berbentuk JSON terstruktur dan divalidasi.
8.  Editor CV untuk mengubah seluruh bagian.
9.  Preview CV secara real-time dengan format dokumen A4 satu kolom.
10. Auto-save draft.
11. Pemulihan draft setelah refresh pada browser dan sesi yang sama.
12. Ekspor PDF dan DOCX.
13. Dukungan Bahasa Indonesia dan Bahasa Inggris.
14. Rate limit maksimal 5 permintaan generate AI per jam per sesi.
15. Pemisahan data dummy dan data pengguna.
16. Responsif pada desktop, tablet, dan perangkat mobile.
17. README, konfigurasi lokal, migration database, dan pengujian.

### 2.2 Out-of-Scope

-   Registrasi akun dan login.
-   OAuth atau integrasi akun media sosial.
-   Halaman profil pengguna.
-   Pembayaran, langganan, dan fitur premium.
-   Unggah CV lama untuk parsing atau perombakan.
-   Banyak template kreatif, warna-warni, atau multi-kolom.
-   Integrasi lowongan kerja.
-   Pengiriman lamaran kerja otomatis.
-   Jaminan skor atau kelulusan ATS.
-   Fitur kolaborasi beberapa pengguna.

Fitur tambahan yang tidak termasuk MVP jangan dibuat sebelum seluruh
kriteria MVP terpenuhi.

------------------------------------------------------------------------

## 3. Pengalaman Pengguna dan Alur Utama

### 3.1 Alur Pengguna

1.  Pengguna membuka URL aplikasi, termasuk melalui jendela
    Incognito/Private Browser.
2.  Aplikasi membuat atau membaca identitas sesi tamu yang aman.
3.  Pengguna melihat halaman utama tanpa diminta login.
4.  Pengguna menulis cerita bebas atau menekan tombol "Gunakan Data
    Contoh Fiktif".
5.  Pengguna menekan tombol "Buat CV ATS".
6.  Backend memvalidasi input dan batas penggunaan.
7.  Backend memproses cerita melalui LLM. Jika provider tidak tersedia,
    aplikasi menggunakan mock generator dan memberi tahu pengguna bahwa
    hasil berasal dari mode demo.
8.  Hasil dikonversi menjadi struktur JSON CV yang tervalidasi.
9.  Aplikasi menampilkan editor dan preview CV.
10. Pengguna mengubah nama, kontak, ringkasan, pengalaman, pendidikan,
    proyek, atau keterampilan.
11. Perubahan disimpan otomatis.
12. Pengguna mengunduh PDF atau DOCX berdasarkan data terakhir yang
    tersimpan.
13. Saat halaman di-refresh, aplikasi memulihkan draft terakhir selama
    token sesi masih tersedia dan draft belum kedaluwarsa.

### 3.2 Kondisi Loading dan Error

Sediakan feedback yang jelas untuk kondisi berikut:

-   Sedang memproses cerita.
-   Sedang menyimpan perubahan.
-   Draft berhasil disimpan.
-   Koneksi database gagal.
-   Provider AI tidak tersedia.
-   Batas generate tercapai.
-   Input terlalu pendek atau terlalu panjang.
-   Hasil AI tidak valid.
-   Ekspor dokumen gagal.
-   Belum ada CV yang dapat diunduh.

Jangan menghapus data editor pengguna ketika terjadi error jaringan atau
kegagalan AI.

------------------------------------------------------------------------

## 4. Spesifikasi UI/UX

### 4.1 Arah Desain

Gunakan gaya **minimalist SaaS**, bersih, profesional, ringan, dan mudah
digunakan.

Panduan visual: - Latar dominan putih atau abu-abu sangat muda. - Teks
utama hitam atau abu-abu gelap. - Satu warna aksen, misalnya biru. -
Tipografi sans-serif yang mudah dibaca. - Spasi dan hierarki visual
konsisten. - Hindari dekorasi berlebihan. - Preview CV harus menyerupai
dokumen A4.

### 4.2 Halaman Utama

Komponen minimum: - Nama/logo aplikasi dan deskripsi singkat. -
Penjelasan bahwa aplikasi gratis dan tidak memerlukan login. - Textarea
untuk cerita bebas. - Counter karakter. - Tombol "Gunakan Data Contoh
Fiktif". - Tombol utama "Buat CV ATS". - Petunjuk singkat mengenai
informasi yang dapat diceritakan. - Validasi dan pesan error yang mudah
dipahami.

Contoh placeholder: "Ceritakan tentang dirimu, pendidikan, pengalaman
kerja atau organisasi, proyek, dan keterampilan yang kamu miliki..."

### 4.3 Halaman Editor dan Preview

Desktop: - Editor di sisi kiri. - Preview dokumen di sisi kanan. -
Preview mengikuti ukuran halaman A4. - Pengguna dapat mengedit bagian CV
melalui form editor dan/atau inline editing.

Mobile: - Gunakan tab atau tampilan bertahap antara "Edit" dan
"Preview". - Tombol simpan dan unduh mudah dijangkau. - Tidak boleh
terjadi horizontal overflow yang mengganggu.

Bagian editor: - Informasi pribadi/kontak. - Ringkasan profesional. -
Pengalaman kerja. - Pendidikan. - Proyek. - Organisasi/aktivitas (jika
ada). - Keterampilan. - Sertifikasi (jika ada).

Semua bagian yang tidak memiliki data boleh disembunyikan dari hasil
ekspor. Pengguna tetap dapat menambah atau menghapus entri bagian yang
relevan.

### 4.4 Standar Preview ATS

-   Satu kolom.
-   Urutan baca dari atas ke bawah.
-   Background putih.
-   Teks hitam.
-   Font sans-serif standar.
-   Heading bagian yang jelas.
-   Tidak menggunakan tabel kompleks, grafik, ikon gambar, foto profil,
    text box mengambang, atau layout multi-kolom.
-   Hindari informasi penting di header/footer dokumen.
-   Gunakan bullet list sederhana untuk deskripsi pengalaman dan proyek.
-   Gunakan ukuran margin dan jarak yang konsisten.

------------------------------------------------------------------------

## 5. Spesifikasi AI Generator

### 5.1 Provider

Gunakan arsitektur provider yang dapat diganti melalui konfigurasi
backend.

Provider awal yang dapat didukung: - Google Gemini API. - Groq API.

Jangan mengunci aplikasi pada satu provider. Buat interface/adaptor
provider agar provider dapat diganti tanpa mengubah logika bisnis utama.

Contoh environment: - `AI_PROVIDER=mock|gemini|groq` -
`GEMINI_API_KEY=` - `GROQ_API_KEY=` - `AI_MODEL=`

Nama model harus dapat dikonfigurasi dan menggunakan model yang
benar-benar tersedia pada provider saat implementasi. Jangan
mengasumsikan model tertentu selalu tersedia.

### 5.2 Perilaku AI

AI bertugas: 1. Mengidentifikasi informasi pribadi yang benar-benar
diberikan. 2. Mengelompokkan informasi ke bagian CV yang sesuai. 3.
Memperbaiki tata bahasa dan ejaan. 4. Menyusun kalimat yang ringkas dan
profesional. 5. Mengubah cerita pengalaman menjadi bullet point yang
jelas tanpa menambah fakta. 6. Mempertahankan angka, tanggal, nama
institusi, jabatan, dan fakta yang diberikan pengguna. 7. Mendeteksi
bahasa input dan menghasilkan CV dalam bahasa yang sama.

AI tidak boleh: - Mengarang nama perusahaan atau institusi. - Mengarang
tanggal, jabatan, gelar, sertifikasi, atau pengalaman. - Mengarang angka
pencapaian atau persentase. - Mengklaim pengguna menguasai skill yang
tidak disebutkan. - Mengubah pengalaman sukarela menjadi pengalaman
kerja berbayar. - Mengubah ketidakpastian menjadi fakta.

Jika informasi tidak tersedia, gunakan string kosong atau array kosong.
Jangan mengisi dengan placeholder seolah-olah itu fakta pengguna.

### 5.3 Structured JSON Contract

Gunakan struktur JSON konsisten berikut sebagai kontrak data utama.
Agent boleh menambahkan field teknis yang benar-benar diperlukan, tetapi
jangan mengubah makna field inti tanpa alasan dan dokumentasi.

``` json
{
  "language": "id",
  "personalInfo": {
    "fullName": "",
    "email": "",
    "phone": "",
    "address": "",
    "linkedin": "",
    "portfolio": ""
  },
  "summary": "",
  "experience": [
    {
      "company": "",
      "position": "",
      "location": "",
      "startDate": "",
      "endDate": "",
      "description": []
    }
  ],
  "education": [
    {
      "institution": "",
      "degree": "",
      "field": "",
      "location": "",
      "startDate": "",
      "endDate": "",
      "description": []
    }
  ],
  "projects": [
    {
      "name": "",
      "role": "",
      "startDate": "",
      "endDate": "",
      "description": [],
      "technologies": []
    }
  ],
  "organizations": [
    {
      "name": "",
      "role": "",
      "startDate": "",
      "endDate": "",
      "description": []
    }
  ],
  "skills": [],
  "certifications": [
    {
      "name": "",
      "issuer": "",
      "date": ""
    }
  ]
}
```

Ketentuan: - `language` bernilai `id` atau `en` untuk bahasa yang
didukung. - Array kosong berarti tidak ada informasi untuk bagian
tersebut. - `description`, `skills`, dan `technologies` berupa array
string. - Validasi struktur menggunakan Zod di backend. - Data yang
tidak sesuai schema harus ditolak atau diperbaiki melalui proses
validasi yang aman; jangan langsung disimpan sebagai CV valid. - Jangan
mempercayai JSON dari LLM sebelum divalidasi.

### 5.4 Mock Generator

Mock generator wajib: - Dapat berjalan tanpa API Key dan tanpa koneksi
provider AI. - Menghasilkan struktur JSON yang sama dengan kontrak AI. -
Menggunakan data contoh fiktif yang jelas ditandai sebagai dummy. -
Tidak mengklaim bahwa hasil mock adalah hasil AI sungguhan. - Dapat
digunakan untuk pengujian lokal dan demonstrasi alur end-to-end. - Tidak
boleh menimpa draft asli pengguna. - Mengembalikan hasil deterministik
dan tervalidasi.

Jika API Key belum diatur, kuota provider habis, atau provider gagal,
gunakan fallback mock hanya jika perilaku tersebut diaktifkan melalui
konfigurasi. Beri notifikasi yang jelas kepada pengguna. Jangan
diam-diam mengganti hasil AI dengan data fiktif yang terlihat seperti
data pengguna.

------------------------------------------------------------------------

## 6. Validasi Input dan Rate Limiting

### 6.1 Validasi Input

-   Minimal: 30 karakter setelah trim.
-   Maksimal: 4.000 karakter.
-   Tolak input kosong.
-   Validasi dilakukan di frontend dan diulang di backend.
-   Input harus diperlakukan sebagai teks tidak tepercaya.
-   Jangan merender input mentah sebagai HTML.
-   Jangan memanggil AI atau menyimpan draft baru ketika validasi input
    gagal.

Pesan validasi yang disarankan: "Ceritakan profil, pendidikan, atau
pengalamanmu minimal 30 karakter agar CV dapat disusun dengan baik."

### 6.2 Rate Limiting

-   Maksimal 5 generate AI per 1 jam per sesi.
-   Hitungan dilakukan dan divalidasi di backend.
-   Jangan hanya menggunakan localStorage atau state frontend.
-   Gunakan penyimpanan server/database yang tahan terhadap manipulasi
    klien.
-   Permintaan generate ke-6 dalam jendela satu jam harus ditolak.
-   Pengguna tetap boleh mengedit dan mengunduh CV terakhir ketika batas
    generate tercapai.
-   Bedakan penggunaan provider AI asli dan mock mode. Tetapkan perilaku
    mock mode melalui konfigurasi dan dokumentasikan.
-   Terapkan perlindungan tambahan terhadap spam/abuse bila diperlukan,
    tanpa menambahkan login.

Pesan batas penggunaan: "Kamu sudah mencapai batas 5 kali pembuatan CV
dalam satu jam. Kamu tetap dapat mengedit dan mengunduh CV terakhir.
Silakan coba lagi setelah batas waktu berakhir."

------------------------------------------------------------------------

## 7. Database dan Penyimpanan

### 7.1 Database

Gunakan Supabase PostgreSQL.

Tabel inti MVP: `cv_drafts`.

Kolom minimum: - `id`: UUID, primary key. - `session_token_hash`: text,
identitas sesi dalam bentuk hash; jangan menyimpan token mentah bila
tidak diperlukan. - `raw_prompt`: text. - `structured_data`: JSONB. -
`is_dummy`: boolean, default false. - `created_at`: timestamptz. -
`updated_at`: timestamptz. - `expires_at`: timestamptz, untuk kebijakan
retensi draft.

Tambahkan indeks yang dibutuhkan untuk pencarian draft berdasarkan sesi
dan tanggal pembaruan.

Bila diperlukan, buat tabel terpisah untuk pencatatan rate limit,
misalnya `generation_events`, dengan kolom minimum: - `id` -
`session_token_hash` - `created_at` - `provider` - `status`

Jangan menyimpan API Key atau token sesi mentah di tabel tersebut.

### 7.2 Session Token

-   Buat token menggunakan cryptographically secure random generator.
-   Panjang entropi minimal 256-bit.
-   Token harus sulit ditebak.
-   Token tidak boleh dibuat dari timestamp, nama pengguna, atau nilai
    berurutan.
-   Simpan token pada mekanisme penyimpanan browser yang sesuai.
-   Pertimbangkan cookie `HttpOnly`, `Secure` pada HTTPS, dan `SameSite`
    yang tepat agar token tidak mudah dicuri melalui JavaScript.
-   Jika localStorage dipakai untuk alasan kompatibilitas, jelaskan
    risiko XSS dan jangan menganggap token di localStorage sebagai
    autentikasi yang aman dengan sendirinya.
-   Backend harus memverifikasi kepemilikan draft untuk setiap operasi
    baca, ubah, dan hapus.
-   Jangan pernah menerima `session_token_hash` arbitrer dari request
    klien sebagai bukti kepemilikan tanpa verifikasi token.
-   Jangan mengirim token sesi ke log atau analytics.

### 7.3 Isolasi dan Keamanan Database

-   Terapkan Row Level Security (RLS) dengan kebijakan yang sesuai
    dengan model sesi yang dipilih.
-   Operasi database harus melewati backend yang memverifikasi sesi,
    atau mekanisme RLS yang benar-benar mengikat identitas sesi.
-   Jangan mengandalkan filter query frontend sebagai perlindungan
    akses.
-   Jangan mengekspos Supabase Service Role Key di browser.
-   Supabase anon/publishable key boleh digunakan di sisi klien hanya
    sesuai desain keamanan dan kebijakan RLS.
-   Jangan membuat policy `USING (true)` atau `WITH CHECK (true)` untuk
    memberi akses bebas ke semua draft.
-   Sediakan migration SQL yang dapat dijalankan ulang dengan aman atau
    mengikuti praktik migration yang konsisten.
-   Tambahkan pengujian bahwa sesi A tidak dapat membaca, mengubah, atau
    menghapus draft sesi B.

**Penting:** Supabase RLS tidak otomatis memahami token acak dari
localStorage. Agent harus merancang jalur autentikasi sesi yang aman.
Jangan mengklaim isolasi sesi aman jika backend hanya menerima token
arbitrer dari browser lalu memakai service role tanpa validasi
kepemilikan yang benar.

### 7.4 Auto-save dan Pemulihan Draft

-   Simpan perubahan editor otomatis dengan debounce agar tidak mengirim
    request pada setiap ketikan.
-   Tampilkan status "Menyimpan...", "Tersimpan", atau pesan gagal.
-   Pulihkan draft terbaru berdasarkan sesi yang telah diverifikasi.
-   Saat refresh, tampilkan draft terakhir yang tersimpan.
-   Hindari race condition antara beberapa operasi save.
-   Jangan menghapus isi editor jika save gagal.
-   Berikan mekanisme retry yang wajar.
-   Draft dummy harus tetap terpisah dari draft asli.

### 7.5 Retensi dan Penghapusan Data

-   Sediakan tindakan untuk menghapus draft pengguna.
-   Tetapkan masa kedaluwarsa, rekomendasi awal 30 hari sejak aktivitas
    terakhir.
-   Jika menggunakan scheduled cleanup, dokumentasikan cara
    mengaktifkannya.
-   Jangan menyatakan draft otomatis terhapus bila mekanisme cleanup
    belum dibuat dan diuji.
-   Jelaskan secara ringkas kebijakan penyimpanan data kepada pengguna.

------------------------------------------------------------------------

## 8. Ekspor PDF dan DOCX

### 8.1 Ketentuan Umum

-   Ekspor menggunakan `structured_data` terbaru dari editor.
-   Dokumen harus berupa teks yang dapat diseleksi dan disalin, bukan
    gambar/screenshot.
-   Tata letak satu kolom dan ATS-friendly.
-   Gunakan ukuran kertas A4.
-   Gunakan font standar dan konsisten.
-   Gunakan heading standar dan bullet list sederhana.
-   Jangan menggunakan tabel kompleks, ikon gambar, grafik, foto, atau
    kolom ganda.
-   Pastikan teks panjang mengalir ke halaman berikutnya dengan benar.
-   Jangan memotong bagian dokumen secara diam-diam.

### 8.2 PDF

-   Hasil PDF harus berisi selectable text.
-   Font harus tertanam atau menggunakan font yang kompatibel.
-   Pastikan karakter Bahasa Indonesia dan simbol umum tampil benar.
-   Hasil PDF harus konsisten dengan preview dan data terakhir.
-   Nama file yang disarankan: `CV_NamaPengguna.pdf`, dengan sanitasi
    nama file.

### 8.3 DOCX

-   Hasil `.docx` dapat dibuka dan diedit di Microsoft Word dan aplikasi
    kompatibel.
-   Gunakan paragraf, heading, dan bullet list standar.
-   Hindari tabel sebagai layout utama.
-   Pastikan urutan teks benar ketika dokumen dibaca atau disalin.
-   Nama file yang disarankan: `CV_NamaPengguna.docx`, dengan sanitasi
    nama file.

### 8.4 Kegagalan Ekspor

Jika ekspor gagal: - Tampilkan pesan error yang jelas. - Pertahankan
draft pengguna. - Izinkan pengguna mencoba kembali. - Jangan mengunduh
file kosong atau rusak seolah-olah berhasil.

------------------------------------------------------------------------

## 9. Privasi dan Perlindungan Data

CV dapat berisi informasi pribadi. Terapkan prinsip minimisasi data:

-   Kumpulkan hanya data yang diperlukan untuk membuat CV.
-   Jangan menggunakan data CV untuk melatih model AI.
-   Jangan mencatat isi lengkap CV atau token sesi di log aplikasi.
-   Kirim hanya data yang diperlukan ke provider AI.
-   Jelaskan bahwa teks dapat diproses oleh provider AI yang dipilih
    ketika fitur AI digunakan.
-   Jangan mengirim data ke provider AI saat mock mode berjalan.
-   Gunakan HTTPS pada deployment.
-   Lindungi endpoint dari request berlebihan.
-   Validasi dan batasi ukuran request.
-   Jangan merender HTML mentah dari pengguna atau AI.
-   Sediakan cara menghapus draft.
-   Sertakan ringkasan kebijakan privasi yang mudah dipahami.

------------------------------------------------------------------------

## 10. Arsitektur dan Tech Stack

Gunakan stack berikut kecuali repository yang sudah ada memiliki alasan
kuat untuk mempertahankan stack lain.

### 10.1 Stack Utama

-   **Framework:** Next.js dengan App Router.
-   **Bahasa:** TypeScript.
-   **UI:** React.
-   **Styling:** Tailwind CSS.
-   **Komponen UI:** shadcn/ui bila sesuai.
-   **Backend:** Next.js Route Handlers / server-side modules.
-   **Database:** Supabase PostgreSQL.
-   **Validasi:** Zod.
-   **AI:** Gemini API atau Groq API melalui adapter provider.
-   **PDF:** library server-side atau browser-side yang menghasilkan
    selectable text.
-   **DOCX:** library pembuat file DOCX yang kompatibel dengan Microsoft
    Word.
-   **Testing:** framework test yang sesuai dengan stack, mencakup unit
    dan integration tests.

Pilih library ekspor yang stabil dan kompatibel dengan versi runtime
proyek. Dokumentasikan keputusan dan alasan teknisnya.

### 10.2 Prinsip Arsitektur

-   Pisahkan UI, business logic, data access, AI provider, validation,
    dan export.
-   Semua secret hanya berada di server.
-   Gunakan tipe TypeScript untuk kontrak data.
-   Gunakan satu schema CV bersama untuk AI response, editor, database,
    dan export.
-   Jangan menduplikasi aturan validasi di banyak tempat tanpa sumber
    kebenaran yang sama.
-   Gunakan error handling yang konsisten.
-   Jangan menaruh logika keamanan hanya di komponen frontend.
-   Mock provider dan real provider harus mengikuti interface yang sama.

### 10.3 Contoh Struktur Folder

Struktur boleh disesuaikan, tetapi pertahankan pemisahan tanggung jawab.

``` text
src/
  app/
    page.tsx
    editor/
      page.tsx
    api/
      generate/
        route.ts
      drafts/
        route.ts
      drafts/[id]/
        route.ts
      export/
        pdf/
          route.ts
        docx/
          route.ts
  components/
    landing/
    editor/
    preview/
    ui/
  features/
    cv/
      components/
      schemas/
      types/
      utils/
  lib/
    supabase/
    session/
    validation/
    rate-limit/
    ai/
      providers/
      prompts/
      mock/
    export/
    security/
  server/
    services/
    repositories/
  styles/
  tests/
supabase/
  migrations/
public/
.env.example
README.md
```

Jangan memaksakan struktur ini jika pola proyek yang sudah ada lebih
baik. Pastikan tanggung jawab tiap modul tetap jelas.

### 10.4 Environment Variables

Buat `.env.example` yang memuat nama variabel tanpa nilai rahasia,
misalnya:

``` env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

AI_PROVIDER=mock
AI_MODEL=
GEMINI_API_KEY=
GROQ_API_KEY=

APP_URL=http://localhost:3000
```

Tambahkan variabel lain hanya jika benar-benar diperlukan. Jangan pernah
mengisi contoh dengan secret sungguhan. Jelaskan variabel mana yang
hanya boleh digunakan server.

------------------------------------------------------------------------

## 11. Fitur Tambahan yang Diprioritaskan Setelah MVP

Fitur berikut bukan syarat untuk menyatakan MVP selesai. Implementasikan
hanya setelah seluruh alur inti stabil.

### 11.1 CV Completeness Indicator

Tampilkan indikator kelengkapan berdasarkan field penting yang tersedia,
misalnya kontak, ringkasan, pendidikan, dan pengalaman/proyek. Jelaskan
bahwa indikator ini adalah kelengkapan informasi, bukan jaminan kualitas
atau kelulusan ATS.

### 11.2 CV Improvement Suggestions

Berikan saran seperti: - Melengkapi informasi kontak. - Menambahkan
konteks pada pengalaman. - Menjelaskan kontribusi secara lebih
spesifik. - Memperbaiki ejaan. - Menggunakan kata kerja yang lebih
jelas.

Saran tidak boleh menyuruh pengguna mengarang angka atau pencapaian.

### 11.3 ATS Readability Check

Periksa struktur heading, urutan bagian, penggunaan teks, tanggal, dan
potensi elemen yang sulit diparsing. Jangan menampilkan klaim "pasti
lolos ATS" atau skor universal tanpa dasar pengujian yang valid.

------------------------------------------------------------------------

## 12. Acceptance Criteria

### 12.1 Kriteria Umum

-   Aplikasi dapat dibuka tanpa login.
-   Alur utama berjalan di browser normal dan Incognito.
-   Pengguna dapat membuat CV melalui real AI provider jika
    dikonfigurasi.
-   Pengguna dapat membuat CV melalui mock mode tanpa API Key.
-   Pengguna dapat mengedit seluruh informasi.
-   Perubahan tersimpan dan dapat dipulihkan setelah refresh.
-   PDF dan DOCX dapat diunduh.
-   Isi file sesuai perubahan terakhir.
-   Teks dalam kedua file dapat diseleksi dan disalin.
-   Isolasi sesi berjalan dan telah diuji.
-   Aplikasi responsif.
-   README memungkinkan kontributor menjalankan proyek secara lokal.

### 12.2 Skenario 1 --- Alur Berhasil

**Kondisi awal:** Pengguna membuka aplikasi di Incognito tanpa sesi
sebelumnya.

**Tindakan:** 1. Pengguna memasukkan cerita minimal 30 karakter atau
mengisi data contoh fiktif. 2. Pengguna menekan "Buat CV ATS". 3. Sistem
memvalidasi dan memproses data. 4. Preview CV muncul. 5. Pengguna
mengubah nama atau poin pengalaman. 6. Perubahan tersimpan. 7. Pengguna
mengunduh PDF dan DOCX.

**Hasil yang diharapkan:** - Sesi baru dibuat secara aman. - Draft
tersimpan dengan identitas sesi yang benar. - Preview menampilkan data
terstruktur. - Edit tercermin pada preview. - PDF dan DOCX berisi data
terbaru. - Dokumen satu kolom dan selectable text.

### 12.3 Skenario 2 --- Input Kosong atau Terlalu Pendek

**Kondisi awal:** Textarea kosong atau berisi kurang dari 30 karakter
setelah trim.

**Tindakan:** Pengguna menekan "Buat CV ATS".

**Hasil yang diharapkan:** - Permintaan ditolak. - API AI tidak
dipanggil. - Draft baru tidak disimpan. - Pesan validasi ditampilkan
dengan jelas.

### 12.4 Skenario 3 --- Batas Generate Terlampaui

**Kondisi awal:** Sesi telah menggunakan 5 generate dalam satu jam.

**Tindakan:** Pengguna menekan tombol generate untuk keenam kalinya.

**Hasil yang diharapkan:** - Backend menolak generate baru. - Pengguna
mendapat pesan batas penggunaan. - CV terakhir tetap dapat diedit dan
diunduh. - Hitungan tidak dapat direset hanya dengan mengubah state
frontend.

### 12.5 Skenario 4 --- Tanpa API Key

**Kondisi awal:** API Key tidak tersedia dan `AI_PROVIDER=mock`.

**Tindakan:** Pengguna mengisi cerita atau memilih contoh lalu generate.

**Hasil yang diharapkan:** - Aplikasi tetap dapat digunakan. - Mock
generator mengembalikan JSON sesuai schema. - UI memberi label bahwa
hasil merupakan demo/mock. - Draft dummy tidak menimpa draft asli.

### 12.6 Skenario 5 --- Refresh dan Pemulihan Draft

**Kondisi awal:** Pengguna sudah menghasilkan CV dan mengedit beberapa
bagian.

**Tindakan:** Pengguna me-refresh halaman.

**Hasil yang diharapkan:** - Draft terakhir dipulihkan untuk sesi yang
sama. - Perubahan yang sudah dikonfirmasi tersimpan tidak hilang. - Sesi
lain tidak dapat membaca draft tersebut.

### 12.7 Skenario 6 --- Isolasi Sesi

**Kondisi awal:** Ada dua sesi browser berbeda, A dan B.

**Tindakan:** Sesi B mencoba membaca, mengubah, atau menghapus draft
milik sesi A.

**Hasil yang diharapkan:** - Backend menolak akses. - Tidak ada data
sesi A yang bocor ke sesi B. - Pengujian ini dilakukan pada lapisan
server/database, bukan hanya UI.

### 12.8 Skenario 7 --- Ekspor

**Tindakan:** Pengguna mengunduh PDF dan DOCX setelah mengedit CV.

**Hasil yang diharapkan:** - Kedua file dapat dibuka. - Teks dapat
diseleksi dan disalin. - Urutan teks benar. - Tidak ada layout
multi-kolom atau tabel kompleks. - Konten sesuai dengan hasil edit
terakhir.

------------------------------------------------------------------------

## 13. Panduan Pengujian Manual Incognito

Gunakan checklist berikut sebelum menyatakan MVP selesai:

-   [ ] Buka browser Incognito/Private.
-   [ ] Akses aplikasi tanpa login.
-   [ ] Tekan generate saat input kosong; pastikan ditolak.
-   [ ] Masukkan teks kurang dari 30 karakter; pastikan ditolak.
-   [ ] Klik "Gunakan Data Contoh Fiktif".
-   [ ] Generate CV dalam mock mode.
-   [ ] Pastikan preview satu kolom tampil.
-   [ ] Edit nama atau pengalaman.
-   [ ] Tunggu status tersimpan.
-   [ ] Refresh halaman.
-   [ ] Pastikan draft terakhir pulih.
-   [ ] Unduh PDF dan buka file.
-   [ ] Pastikan teks PDF dapat diseleksi/disalin.
-   [ ] Unduh DOCX dan buka file.
-   [ ] Pastikan DOCX dapat diedit.
-   [ ] Uji batas generate.
-   [ ] Uji dua sesi berbeda untuk memastikan isolasi draft.
-   [ ] Uji tampilan pada perangkat mobile atau viewport kecil.

------------------------------------------------------------------------

## 14. Testing Otomatis yang Wajib Dibuat

Minimal buat pengujian untuk:

1.  Validasi input: kosong, kurang dari 30, tepat 30, tepat 4.000, dan
    lebih dari 4.000 karakter.
2.  Validasi schema JSON CV.
3.  Penanganan AI response yang malformed.
4.  Mock generator tanpa API Key.
5.  AI provider adapter dan penanganan provider error.
6.  Rate limiting pada generate keenam.
7.  Verifikasi session token.
8.  Isolasi data antar sesi.
9.  Create, read, update, dan delete draft.
10. Auto-save dan pemulihan draft.
11. Pembuatan PDF.
12. Pembuatan DOCX.
13. Sanitasi nama file.
14. Build dan type-check aplikasi.

Gunakan mock/stub untuk layanan eksternal pada automated tests. Jangan
membuat test bergantung pada kuota API berbayar atau koneksi provider AI
sungguhan.

------------------------------------------------------------------------

## 15. Definition of Done

MVP hanya dapat dinyatakan selesai jika seluruh poin berikut terpenuhi:

-   [ ] Project dapat di-install dan dijalankan secara lokal.
-   [ ] `.env.example` tersedia dan terdokumentasi.
-   [ ] Migration SQL tersedia.
-   [ ] README menjelaskan setup dari awal.
-   [ ] Aplikasi dapat berjalan tanpa API Key menggunakan mock mode.
-   [ ] Pengguna dapat membuat CV tanpa login.
-   [ ] Validasi input berjalan di frontend dan backend.
-   [ ] AI provider dapat dikonfigurasi melalui backend.
-   [ ] Hasil AI divalidasi menggunakan schema.
-   [ ] AI tidak mengarang fakta pengguna.
-   [ ] Editor dan preview berfungsi.
-   [ ] Auto-save dan pemulihan draft berfungsi.
-   [ ] Session isolation telah diuji.
-   [ ] Rate limiting berjalan di backend.
-   [ ] PDF dapat diunduh dan berisi selectable text.
-   [ ] DOCX dapat diunduh dan dapat diedit.
-   [ ] Hasil ekspor sesuai data terakhir.
-   [ ] Tampilan responsif.
-   [ ] Automated tests utama lulus.
-   [ ] Lint, type-check, dan production build berhasil.
-   [ ] Tidak ada secret yang terekspos.
-   [ ] Tidak ada tombol utama yang hanya menjadi dekorasi atau belum
    memiliki fungsi.

------------------------------------------------------------------------

## 16. Output yang Harus Diserahkan oleh AI Coding Agent

Setelah selesai, berikan ringkasan hasil implementasi yang mencakup:

1.  Fitur yang sudah selesai.
2.  Arsitektur dan struktur folder yang dibuat.
3.  Tech stack dan library yang dipilih.
4.  Cara instalasi dan menjalankan aplikasi.
5.  Environment variables yang harus diisi.
6.  Cara menjalankan mock mode.
7.  Cara menghubungkan Supabase dan menjalankan migration.
8.  Cara mengaktifkan provider AI.
9.  Cara menjalankan automated tests.
10. Hasil lint, type-check, dan build.
11. Keterbatasan atau pekerjaan yang belum selesai secara jujur.

Jangan hanya memberikan potongan kode atau instruksi. Implementasikan
file-file proyek secara langsung di repository yang tersedia.

------------------------------------------------------------------------

## 17. Prioritas Eksekusi

Urutan implementasi wajib:

  -----------------------------------------------------------------------
  Prioritas               Tahap                   Hasil yang diharapkan
  ----------------------- ----------------------- -----------------------
  P0                      Foundation              Project, konfigurasi,
                                                  struktur, dan schema

  P0                      Core UI                 Input cerita, editor,
                                                  preview A4

  P0                      Mock generator          Alur generate berjalan
                                                  tanpa API Key

  P0                      Database & session      Simpan, pulihkan, dan
                                                  isolasi draft

  P0                      Export                  PDF dan DOCX yang valid

  P0                      Validation & rate limit Aturan bisnis dan
                                                  keamanan berjalan

  P0                      Testing & documentation Test, README,
                                                  migration, build

  P1                      Real AI provider        Integrasi Gemini/Groq

  P2                      Quality enhancements    Completeness, saran,
                                                  dan readability check
  -----------------------------------------------------------------------

Urutan ini bukan alasan untuk melewatkan integrasi AI pada produk akhir.
Mock mode memungkinkan pengembangan dan pengujian berlangsung sebelum
kredensial provider tersedia.

------------------------------------------------------------------------

## 18. Instruksi Penutup

Bangun **ATS-Friendly CV Generator** sesuai PRD ini dengan fokus pada
kualitas implementasi, keamanan data, pengalaman pengguna, dan fungsi
end-to-end.

Jangan memperluas scope dengan fitur yang tidak diminta sebelum MVP
selesai. Jangan membuat klaim keamanan, kompatibilitas ATS, atau
keberhasilan testing tanpa bukti implementasi.

Jika terdapat detail kecil yang tidak ditentukan, pilih default yang
sederhana, aman, mudah dipelihara, dan konsisten dengan tujuan MVP.
Dokumentasikan keputusan teknis penting.

**Target akhir:** pengguna baru dapat membuka aplikasi tanpa login,
menulis cerita, menghasilkan CV, mengedit hasilnya, melakukan refresh
tanpa kehilangan draft yang tersimpan, lalu mengunduh PDF dan DOCX yang
rapi serta dapat dibaca sebagai teks.

Mulai dengan memeriksa repository, kemudian implementasikan seluruh MVP
sampai memenuhi Definition of Done.
