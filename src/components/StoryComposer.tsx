import React from 'react';
import { ArrowRight, FileEdit, Loader2 } from 'lucide-react';
import type { ClientDraft, RateLimitInfo } from '../lib/api';
import {
  buildPromptFromGuidedInput,
  MAX_STORY_LENGTH,
  MIN_STORY_LENGTH,
  SAMPLE_DUMMY_STORY_EN,
  SAMPLE_DUMMY_STORY_ID,
  type GuidedCvInput,
} from '../shared/cvSchema';

export type ComposerMode = 'guided' | 'freetext';

interface StoryComposerProps {
  mode: ComposerMode;
  onModeChange: (next: ComposerMode) => void;
  guidedInput: GuidedCvInput;
  onGuidedChange: (next: GuidedCvInput) => void;
  story: string;
  onStoryChange: (next: string) => void;
  isDummyInput: boolean;
  onUseSample: (lang: 'id' | 'en') => void;
  onSubmit: () => void;
  onSubmitDemo: () => void;
  onOpenDirectEditor: () => void;
  isGenerating: boolean;
  isOpeningDirect: boolean;
  validationError: string | null;
  serverError: string | null;
  configuredProvider: 'mock' | 'gemini' | 'groq';
  rateLimit: RateLimitInfo | null;
  savedDrafts: ClientDraft[];
  onResumeDraft: (draft: ClientDraft) => void;
}

const FIELD_INPUT_CLASS =
  'editorial-focus w-full min-h-[40px] border border-stone-300 bg-stone-50/40 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 transition-colors duration-150 focus:border-blue-900 focus:bg-white';

const FIELD_LABEL_CLASS = 'block text-xs font-medium text-stone-700 mb-1.5';

export const StoryComposer: React.FC<StoryComposerProps> = ({
  mode,
  onModeChange,
  guidedInput,
  onGuidedChange,
  story,
  onStoryChange,
  isDummyInput,
  onUseSample,
  onSubmit,
  onSubmitDemo,
  onOpenDirectEditor,
  isGenerating,
  isOpeningDirect,
  validationError,
  serverError,
  configuredProvider,
  rateLimit,
  savedDrafts,
  onResumeDraft,
}) => {
  const busy = isGenerating || isOpeningDirect;
  const activeLength =
    mode === 'guided'
      ? buildPromptFromGuidedInput(guidedInput).length
      : story.trim().length;
  const isTooShort = activeLength > 0 && activeLength < MIN_STORY_LENGTH;
  const isTooLong = activeLength > MAX_STORY_LENGTH;

  const updateField = <K extends keyof GuidedCvInput>(key: K, value: GuidedCvInput[K]) => {
    onGuidedChange({ ...guidedInput, [key]: value });
  };

  return (
    <div className="space-y-20 pb-20">
      {/* Editorial Hero & Composer */}
      <section id="mulai" className="mx-auto max-w-[1160px] px-6 pt-10 sm:px-8 sm:pt-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left Editorial Introduction */}
          <div className="lg:col-span-5 space-y-6">
            <p className="text-xs font-medium tracking-wide text-stone-600">
              Gratis · Tanpa Login · Open-Source · PDF &amp; DOCX
            </p>

            <h1 className="font-editorial text-4xl font-medium leading-[1.12] tracking-tight text-stone-950 sm:text-5xl text-balance">
              Susun CV siap ATS dari poin singkatmu—tanpa harus bercerita panjang.
            </h1>

            <p className="max-w-prose text-base leading-relaxed text-stone-700">
              Cukup isi poin kasar mengenai profil, pendidikan, pengalaman, dan
              keterampilanmu. Sistem akan merapikannya menjadi struktur CV satu kolom,
              atau kamu bisa langsung membuka editor untuk mengisi sendiri bagian per bagian.
            </p>

            {/* Direct-to-Editor (No AI) Editorial Action */}
            <div className="border-t border-stone-200 pt-5 space-y-3">
              <div>
                <p className="text-sm font-semibold text-stone-950">
                  Lebih nyaman mengisi sendiri tanpa AI?
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-600">
                  Lewati langkah penyusunan otomatis dan langsung isi setiap kolom CV
                  sambil melihat tampilan kertas A4 secara langsung.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenDirectEditor}
                disabled={busy}
                className="editorial-focus inline-flex min-h-[42px] items-center gap-2 border border-stone-900 bg-white px-4 py-2 text-xs font-medium text-stone-950 transition-colors duration-150 hover:bg-stone-100 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {isOpeningDirect ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Membuka Editor...</span>
                  </>
                ) : (
                  <>
                    <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Isi Formulir CV Langsung</span>
                  </>
                )}
              </button>
            </div>

            {savedDrafts.length > 0 && (
              <div className="border border-stone-300 bg-white p-5 space-y-3">
                <p className="text-xs font-medium text-stone-600">
                  Draft Tersimpan pada Sesi Ini
                </p>
                <div className="divide-y divide-stone-200">
                  {savedDrafts.slice(0, 2).map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-stone-900">
                          {d.structured_data.personalInfo.fullName || 'Draft CV Tanpa Nama'}
                        </p>
                        <p className="text-xs text-stone-500">
                          {d.is_dummy
                            ? 'Contoh Fiktif'
                            : d.provider === 'manual'
                            ? 'Draft Manual'
                            : 'Draft Pribadi'}{' '}
                          · Diperbarui{' '}
                          {new Date(d.updated_at).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onResumeDraft(d)}
                        className="editorial-focus inline-flex items-center gap-1 border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-900 hover:bg-stone-100 whitespace-nowrap shrink-0"
                      >
                        Lanjutkan Edit
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Paper Composer Sheet */}
          <div className="lg:col-span-7">
            <div className="border border-stone-300 bg-white p-6 sm:p-8 space-y-5">
              {/* Sheet Header & Mode Switch */}
              <div className="flex flex-col gap-3 border-b border-stone-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div
                  role="tablist"
                  aria-label="Pilih cara input CV"
                  className="inline-flex items-center gap-1 bg-stone-100 p-1 self-start"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'guided'}
                    onClick={() => onModeChange('guided')}
                    className={`editorial-focus px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      mode === 'guided'
                        ? 'bg-white text-stone-950 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Formulir Poin Terpandu
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'freetext'}
                    onClick={() => onModeChange('freetext')}
                    className={`editorial-focus px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      mode === 'freetext'
                        ? 'bg-white text-stone-950 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Tempel Teks / Catatan
                  </button>
                </div>

                {rateLimit && (
                  <span className="font-mono text-xs tabular-nums text-stone-600">
                    Kuota: {rateLimit.remaining}/{rateLimit.limit} per jam
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
                <span>
                  {configuredProvider === 'mock'
                    ? 'Mode Demo lokal aktif (tanpa API Key AI)'
                    : 'Isi poin seadanya—AI akan merapikan kalimat tanpa mengarang fakta.'}
                </span>
                {mode === 'guided' && (
                  <div className="inline-flex items-center gap-1 bg-stone-100 p-0.5">
                    <button
                      type="button"
                      onClick={() => updateField('language', 'id')}
                      className={`editorial-focus px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        guidedInput.language === 'id'
                          ? 'bg-white text-stone-950 shadow-xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      CV Indonesia
                    </button>
                    <button
                      type="button"
                      onClick={() => updateField('language', 'en')}
                      className={`editorial-focus px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        guidedInput.language === 'en'
                          ? 'bg-white text-stone-950 shadow-xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      CV English
                    </button>
                  </div>
                )}
              </div>

              {isDummyInput && (
                <div className="border border-amber-300 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-950">
                  Kamu sedang menggunakan data contoh fiktif untuk uji coba. Hasilnya tidak
                  akan menimpa draft pribadimu yang sudah tersimpan.
                </div>
              )}

              {mode === 'guided' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="guided-fullName" className={FIELD_LABEL_CLASS}>
                        Nama Lengkap
                      </label>
                      <input
                        id="guided-fullName"
                        type="text"
                        value={guidedInput.fullName}
                        onChange={(e) => updateField('fullName', e.target.value)}
                        placeholder="Contoh: Budi Santoso"
                        className={FIELD_INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="guided-targetRole" className={FIELD_LABEL_CLASS}>
                        Posisi yang Dilamar
                      </label>
                      <input
                        id="guided-targetRole"
                        type="text"
                        value={guidedInput.targetRole}
                        onChange={(e) => updateField('targetRole', e.target.value)}
                        placeholder="Contoh: Backend Developer / Admin"
                        className={FIELD_INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="guided-contact" className={FIELD_LABEL_CLASS}>
                      Kontak &amp; Domisili
                    </label>
                    <input
                      id="guided-contact"
                      type="text"
                      value={guidedInput.contact}
                      onChange={(e) => updateField('contact', e.target.value)}
                      placeholder="Email, nomor WhatsApp, kota, atau tautan LinkedIn"
                      className={FIELD_INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label htmlFor="guided-education" className={FIELD_LABEL_CLASS}>
                      Pendidikan Terakhir
                    </label>
                    <input
                      id="guided-education"
                      type="text"
                      value={guidedInput.education}
                      onChange={(e) => updateField('education', e.target.value)}
                      placeholder="Contoh: S1 Teknik Informatika, Universitas Indonesia (2020–2024), IPK 3.7"
                      className={FIELD_INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label htmlFor="guided-experience" className={FIELD_LABEL_CLASS}>
                      Pengalaman Kerja, Magang, Proyek, atau Organisasi (poin kasar saja)
                    </label>
                    <textarea
                      id="guided-experience"
                      rows={4}
                      value={guidedInput.experience}
                      onChange={(e) => updateField('experience', e.target.value)}
                      placeholder={
                        '- Magang Backend di PT Maju Jaya (Jan–Jun 2024): bangun REST API Node.js\n- Proyek tugas akhir aplikasi kasir web\n- Anggota himpunan mahasiswa (2022–2023)'
                      }
                      className="editorial-focus w-full min-h-[112px] border border-stone-300 bg-stone-50/40 p-3 text-sm leading-relaxed text-stone-900 placeholder:text-stone-400 transition-colors duration-150 focus:border-blue-900 focus:bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="guided-skills" className={FIELD_LABEL_CLASS}>
                        Keterampilan (pisahkan koma)
                      </label>
                      <input
                        id="guided-skills"
                        type="text"
                        value={guidedInput.skills}
                        onChange={(e) => updateField('skills', e.target.value)}
                        placeholder="Node.js, PostgreSQL, Excel, Git"
                        className={FIELD_INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="guided-certifications" className={FIELD_LABEL_CLASS}>
                        Sertifikasi (opsional)
                      </label>
                      <input
                        id="guided-certifications"
                        type="text"
                        value={guidedInput.certifications}
                        onChange={(e) => updateField('certifications', e.target.value)}
                        placeholder="Contoh: Google Cloud Digital Leader (2024)"
                        className={FIELD_INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <label htmlFor="story-textarea" className="sr-only">
                    Tempel teks CV lama, ringkasan LinkedIn, atau catatan karier bebas
                  </label>
                  <textarea
                    id="story-textarea"
                    rows={10}
                    value={story}
                    onChange={(e) => onStoryChange(e.target.value)}
                    placeholder="Tempel teks dari CV lama, profil LinkedIn, atau catatan singkat tentang pendidikan, pengalaman, dan keterampilanmu..."
                    className="editorial-focus w-full min-h-[240px] border border-stone-300 bg-stone-50/40 p-4 text-[15px] leading-relaxed text-stone-900 placeholder:text-stone-400 transition-colors duration-150 focus:border-blue-900 focus:bg-white"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span
                  className={`font-mono tabular-nums ${
                    isTooLong
                      ? 'text-red-800 font-medium'
                      : isTooShort
                      ? 'text-amber-900'
                      : 'text-stone-500'
                  }`}
                >
                  {activeLength.toLocaleString('id-ID')} / {MAX_STORY_LENGTH.toLocaleString('id-ID')}{' '}
                  karakter (min. {MIN_STORY_LENGTH})
                </span>
                <span className="text-stone-500">
                  Kosongkan kolom yang belum ada
                </span>
              </div>

              {(validationError || serverError) && (
                <div
                  role="alert"
                  className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-950 space-y-2.5"
                >
                  <p>{validationError || serverError}</p>
                  {serverError && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={onSubmitDemo}
                        disabled={busy}
                        className="editorial-focus inline-flex min-h-[36px] items-center border border-stone-800 bg-white px-3.5 py-1.5 text-xs font-medium text-stone-950 hover:bg-stone-100 disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        Lanjutkan dengan Mode Demo Lokal
                      </button>
                      <button
                        type="button"
                        onClick={onOpenDirectEditor}
                        disabled={busy}
                        className="editorial-focus inline-flex min-h-[36px] items-center border border-stone-300 bg-stone-50 px-3.5 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-100 disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        Buka Editor Manual
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onUseSample('id')}
                    disabled={busy}
                    className="editorial-focus min-h-[42px] border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-800 hover:bg-stone-100 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    Gunakan Data Contoh Fiktif
                  </button>
                  <button
                    type="button"
                    onClick={() => onUseSample('en')}
                    disabled={busy}
                    className="editorial-focus min-h-[42px] border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    Sample (EN)
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onSubmit}
                  disabled={busy}
                  className="editorial-focus inline-flex min-h-[44px] items-center justify-center gap-2 bg-stone-950 px-6 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Sedang menyusun CV...</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {mode === 'guided' ? 'Rapikan Jadi CV ATS' : 'Buat CV ATS'}
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Standar ATS Section */}
      <section
        id="standar-ats"
        className="mx-auto max-w-[1160px] border-t border-stone-200 px-6 pt-16 sm:px-8"
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-3">
            <p className="text-xs font-medium text-stone-500">01 · Prinsip Format</p>
            <h2 className="font-editorial text-3xl font-medium tracking-tight text-stone-950 text-balance">
              Dirancang agar kompatibel dengan sistem ATS.
            </h2>
            <p className="text-sm leading-relaxed text-stone-600">
              Banyak sistem Applicant Tracking System kesulitan membaca tata letak
              multi-kolom, grafik, foto, atau kotak teks mengambang. NaskahCV menjaga
              struktur tetap murni satu kolom dan mudah dibaca manusia maupun mesin.
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 gap-8 sm:grid-cols-2 border-t border-stone-200 pt-6 lg:border-t-0 lg:pt-0">
            <div className="space-y-2 border-b border-stone-200 pb-6 sm:border-b-0 sm:pb-0">
              <h3 className="text-base font-semibold text-stone-950">
                Urutan Baca Tunggal &amp; Konsisten
              </h3>
              <p className="text-sm leading-relaxed text-stone-600">
                Seluruh bagian mengalir dari atas ke bawah dalam satu kolom kertas A4
                dengan heading standar yang umum dikenali parser ATS.
              </p>
            </div>
            <div className="space-y-2 border-b border-stone-200 pb-6 sm:border-b-0 sm:pb-0">
              <h3 className="text-base font-semibold text-stone-950">
                Teks Dapat Diseleksi &amp; Disunting
              </h3>
              <p className="text-sm leading-relaxed text-stone-600">
                File PDF maupun Microsoft Word (.docx) berisi teks asli yang dapat
                diseleksi, disalin, dan dibuka langsung di pengolah kata tanpa tabel
                rumit.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-base font-semibold text-stone-950">
                Tanpa Mengarang Fakta Pengguna
              </h3>
              <p className="text-sm leading-relaxed text-stone-600">
                Sistem hanya merapikan tata bahasa dan struktur dari poin atau catatan
                yang kamu isi. Angka, tanggal, nama instansi, dan gelar tetap sesuai
                masukanmu.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-base font-semibold text-stone-950">
                Tanpa Klaim Kelulusan Mutlak
              </h3>
              <p className="text-sm leading-relaxed text-stone-600">
                Setiap perusahaan memiliki aturan penyaringan ATS yang berbeda. Format ini
                berfokus pada keterbacaan teks yang bersih dan terverifikasi.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Privasi & Penyimpanan Section */}
      <section
        id="privasi"
        className="mx-auto max-w-[1160px] border-t border-stone-200 px-6 pt-16 sm:px-8"
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-3">
            <p className="text-xs font-medium text-stone-500">02 · Privasi &amp; Sesi</p>
            <h2 className="font-editorial text-3xl font-medium tracking-tight text-stone-950 text-balance">
              Penyimpanan sementara tanpa akun, terisolasi per sesi.
            </h2>
          </div>

          <div className="lg:col-span-8 space-y-4 text-sm leading-relaxed text-stone-700">
            <p>
              Aplikasi ini dapat digunakan langsung tanpa registrasi, login, maupun
              pembayaran. Identitas sesi tamu dibuat secara acak di server menggunakan
              cookie terenkripsi dan disimpan dalam bentuk hash sehingga sesi browser lain
              tidak dapat mengakses draft milikmu.
            </p>
            <p>
              Saat penyusunan menggunakan penyedia AI yang dikonfigurasi, hanya poin atau
              catatan yang kamu kirimkan yang diproses untuk membentuk struktur JSON CV.
              Saat mengisi langsung di editor manual atau Mode Demo lokal, tidak ada data
              yang dikirim ke layanan AI eksternal.
            </p>
            <p className="text-stone-600">
              Draft disimpan otomatis selama maksimal 30 hari sejak aktivitas terakhir dan
              dapat kamu hapus kapan saja langsung dari halaman editor.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export { SAMPLE_DUMMY_STORY_ID, SAMPLE_DUMMY_STORY_EN };
