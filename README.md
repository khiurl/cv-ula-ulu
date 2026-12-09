# NaskahCV — ATS-Friendly CV Generator (Open-Source MVP)

Aplikasi web gratis dan open-source tanpa login yang membantu pencari kerja menyusun draf CV berformat ATS-friendly satu kolom dari cerita bebas, dilengkapi editor terstruktur, pratinjau dokumen A4 secara real-time, penyimpanan draft terisolasi per sesi, serta ekspor PDF dan Microsoft Word (`.docx`) dengan teks yang dapat diseleksi.

> **Catatan ATS:** Format CV dirancang agar kompatibel dengan sistem ATS (satu kolom, hitam-putih, heading standar, teks dapat diseleksi). Aplikasi ini tidak menjanjikan kelulusan pada seluruh sistem ATS karena setiap platform dapat memiliki aturan parsing yang berbeda.

---

## Fitur Utama

- **Mode Tamu Penuh:** Dapat langsung digunakan di browser normal maupun Incognito tanpa registrasi atau login.
- **Cerita Bebas ke JSON Terstruktur:** Mendukung Bahasa Indonesia dan Bahasa Inggris; menjaga fakta sesuai masukan pengguna tanpa mengarang riwayat atau metrik.
- **Mode Demo Lokal (Tanpa API Key):** Berjalan penuh dengan generator deterministik lokal dan tombol **Gunakan Data Contoh Fiktif** yang terpisah dari draft pribadi.
- **Editor & Pratinjau A4 Real-Time:** Edit seluruh 8 bagian CV, simpan otomatis (auto-save) dengan debounce, dan pulihkan draft terakhir setelah refresh halaman.
- **Ekspor PDF & DOCX:** Dokumen berukuran A4 satu kolom dengan teks asli yang dapat diseleksi, disalin, dan disunting di pengolah kata.
- **Keamanan & Isolasi Sesi:** Token sesi acak 256-bit disimpan pada cookie `HttpOnly` dan diverifikasi melalui hash SHA-256 di backend; pembatasan laju maksimal 5 kali generate per jam per sesi.
- **Kelengkapan & Keterbacaan:** Indikator kelengkapan bagian CV, pemeriksaan keterbacaan struktur ATS, serta saran penyempurnaan faktual.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend:** Node.js + Express (`server.ts`) dengan Vite dev middleware
- **Validasi:** Zod (skema bersama frontend & backend di `src/shared/cvSchema.ts`)
- **Database:** SQLite bawaan Node (`node:sqlite`) untuk eksekusi lokal nol-konfigurasi, dengan adaptor opsional Supabase PostgreSQL (`supabase/migrations/001_initial_schema.sql`)
- **AI Adapter:** Google Gemini (`@google/genai`), Groq API, dan Mock Generator lokal
- **Ekspor:** `pdfkit` (selectable-text PDF A4) dan `docx` (Microsoft Word `.docx` A4 tanpa tabel layout)
- **Testing:** Vitest

---

## Struktur Folder

```text
.
├── server.ts                          # Entry point Express + Vite pada port 3000
├── server/
│   ├── app.ts                         # Route handler API (/api/session, /api/generate, /api/drafts, /api/export)
│   ├── ai/
│   │   ├── index.ts                   # Pemilih provider & fallback mock terkendali
│   │   ├── types.ts                   # Interface AiProvider
│   │   ├── prompts/cvPrompt.ts        # Deteksi bahasa & instruksi anti-halusinasi
│   │   ├── mock/mockGenerator.ts      # Generator demo deterministik tanpa API Key
│   │   └── providers/
│   │       ├── geminiProvider.ts      # Integrasi @google/genai
│   │       └── groqProvider.ts        # Integrasi Groq Chat Completions
│   ├── export/
│   │   ├── labels.ts                  # Label heading standar ATS (ID & EN)
│   │   ├── pdfExporter.ts             # Generator PDF A4 selectable text
│   │   └── docxExporter.ts            # Generator DOCX A4 standar
│   ├── rateLimit/rateLimiter.ts       # Batas 5 generate/jam per sesi
│   ├── repositories/
│   │   ├── index.ts                   # Factory repository (Supabase / SQLite)
│   │   ├── sqliteRepository.ts        # Penyimpanan SQLite lokal
│   │   └── supabaseRepository.ts      # Adaptor Supabase PostgreSQL (server-only)
│   └── session/sessionManager.ts      # Cookie HttpOnly 256-bit, hash SHA-256, cek origin
├── src/
│   ├── App.tsx                        # Workspace utama, auto-save, pemulihan draft
│   ├── index.css                      # Tema editorial & konfigurasi kertas A4
│   ├── lib/api.ts                     # Klien API terketik
│   ├── shared/
│   │   ├── cvSchema.ts                # Kontrak JSON CV, Zod schema, validasi input
│   │   └── cvInsights.ts              # Kelengkapan, saran, dan cek keterbacaan ATS
│   └── components/
│       ├── StoryComposer.tsx          # Halaman utama & editor cerita bebas
│       ├── CvEditorPanel.tsx          # Form editor 8 bagian CV
│       ├── AtsPreview.tsx             # Pratinjau dokumen A4 satu kolom
│       └── CvInsightsPanel.tsx        # Panel kelengkapan & keterbacaan ATS
├── supabase/migrations/
│   └── 001_initial_schema.sql         # Skema tabel & RLS untuk Supabase PostgreSQL
└── tests/                             # Automated tests (Vitest)
```

---

## Cara Menjalankan Secara Lokal

### 1. Instalasi

```bash
npm install
```

### 2. Konfigurasi Environment

Salin `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Variabel lingkungan (semua kredensial bersifat **server-only**, jangan pernah mengekspos ke browser):

| Variabel | Keterangan |
| :--- | :--- |
| `AI_PROVIDER` | `mock`, `gemini`, atau `groq`. Default: `gemini` jika `GEMINI_API_KEY` tersedia, selain itu `mock`. |
| `AI_MODEL` | Opsional. Default Gemini: `gemini-4-hydrogen`. Default Groq: `llama-3.3-70b-versatile`. |
| `ALLOW_MOCK_FALLBACK` | `true` (default) untuk beralih ke Mode Demo saat provider gagal/kuota habis, atau `false` untuk mengembalikan error langsung. |
| `GEMINI_API_KEY` | API Key Google Gemini (hanya server). |
| `GROQ_API_KEY` | API Key Groq (hanya server). |
| `SUPABASE_URL` | Opsional. URL proyek Supabase jika ingin memakai PostgreSQL. |
| `SUPABASE_SERVICE_ROLE_KEY` | Opsional (hanya server). Service role key Supabase; jika kosong, aplikasi otomatis memakai SQLite lokal (`./data/cv_generator.sqlite`). |
| `DATABASE_PATH` | Opsional. Lokasi file SQLite lokal. |
| `APP_URL` | URL aplikasi, misalnya `http://localhost:3000`. |

### 3. Menjalankan Mode Demo (Tanpa API Key)

Pastikan `AI_PROVIDER=mock` (atau biarkan `GEMINI_API_KEY` dan `GROQ_API_KEY` kosong), lalu jalankan:

```bash
npm run dev
```

Buka `http://localhost:3000`.

### 4. Menghubungkan Supabase PostgreSQL (Opsional)

1. Buat proyek baru di Supabase.
2. Jalankan SQL migration dari `supabase/migrations/001_initial_schema.sql` melalui SQL Editor Supabase atau CLI (`supabase db push`).
3. Isi `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` pada file `.env` di sisi server (jangan prefix dengan `VITE_`).
4. Kebijakan RLS pada migration memblokir akses anonim langsung dan memastikan isolasi berbasis `session_token_hash`.

### 5. Mengaktifkan Provider AI Asli

- **Google Gemini:** Atur `AI_PROVIDER=gemini` dan isi `GEMINI_API_KEY`.
- **Groq:** Atur `AI_PROVIDER=groq` dan isi `GROQ_API_KEY`.

---

## Pengujian, Lint, dan Build

```bash
# Jalankan unit & integration tests
npm test

# Type-check TypeScript
npm run lint

# Build produksi frontend
npm run build
```

---

## Kebijakan Penyimpanan & Privasi

- Draft CV dan riwayat kuota rate limit disimpan sementara dengan masa retensi 30 hari sejak aktivitas terakhir (`expires_at`).
- Server menjalankan pembersihan draft kedaluwarsa saat startup dan secara berkala setiap 6 jam.
- Pengguna dapat menghapus draft kapan saja melalui tombol **Hapus Draft** di editor.
- Token sesi mentah dan isi CV tidak pernah dicatat ke log aplikasi.
