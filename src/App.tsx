import { useEffect, useState } from 'react';
import {
  Check,
  Download,
  FileText,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { AtsPreview } from './components/AtsPreview';
import { CvEditorPanel } from './components/CvEditorPanel';
import { CvInsightsPanel } from './components/CvInsightsPanel';
import { TemplateSelector } from './components/TemplateSelector';
import { exportCvFile } from './lib/api';
import { loadLocalDraft, saveLocalDraft } from './lib/localDraftStorage';
import type { CvData } from './shared/cvSchema';
import {
  cloneTemplateData,
  getTemplateById,
  type CvTemplate,
} from './shared/cvTemplates';

type MobileTab = 'edit' | 'preview' | 'insights';

export default function App() {
  const [initialState] = useState(() => loadLocalDraft());
  const [activeTemplateId, setActiveTemplateId] = useState<string>(initialState.templateId);
  const [cvData, setCvData] = useState<CvData>(initialState.cvData);
  const [lastSavedAt, setLastSavedAt] = useState<string>(initialState.updatedAt);
  const [previousSnapshot, setPreviousSnapshot] = useState<{
    templateId: string;
    cvData: CvData;
  } | null>(null);

  const [mobileTab, setMobileTab] = useState<MobileTab>('edit');
  const [desktopRightTab, setDesktopRightTab] = useState<'preview' | 'insights'>('preview');

  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'docx' | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    const nowIso = new Date().toISOString();
    saveLocalDraft({
      templateId: activeTemplateId,
      cvData,
      updatedAt: nowIso,
    });
    setLastSavedAt(nowIso);
  }, [activeTemplateId, cvData]);

  const activeTemplate = getTemplateById(activeTemplateId);

  const handleSelectTemplate = (template: CvTemplate) => {
    setPreviousSnapshot({
      templateId: activeTemplateId,
      cvData: structuredClone(cvData),
    });
    setActiveTemplateId(template.id);
    setCvData(cloneTemplateData(template));
    setExportError(null);
  };

  const handleUndoTemplateSwitch = () => {
    if (!previousSnapshot) return;
    setActiveTemplateId(previousSnapshot.templateId);
    setCvData(previousSnapshot.cvData);
    setPreviousSnapshot(null);
    setExportError(null);
  };

  const handleResetActiveTemplate = () => {
    setPreviousSnapshot({
      templateId: activeTemplateId,
      cvData: structuredClone(cvData),
    });
    setCvData(cloneTemplateData(activeTemplate));
    setExportError(null);
  };

  const handleExport = async (format: 'pdf' | 'docx') => {
    setExportingFormat(format);
    setExportError(null);
    try {
      await exportCvFile(format, cvData);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : `Gagal mengunduh ${format.toUpperCase()}. Data CV kamu tetap tersimpan di browser.`
      );
    } finally {
      setExportingFormat(null);
    }
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#f9f7f3] text-[#181715] flex flex-col">
      {/* Three-Zone Top Bar Contract */}
      <header className="border-b border-stone-200 bg-[#f9f7f3]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-4 sm:px-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => scrollToSection('template')}
            className="editorial-focus font-editorial text-xl font-medium tracking-tight text-stone-950 whitespace-nowrap shrink-0"
          >
            NaskahCV
          </button>

          {/* Zone 2: 4 single-line text navigation links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600"
          >
            <button
              type="button"
              onClick={() => scrollToSection('template')}
              className="editorial-focus hover:text-stone-950 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Template
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('editor-workspace')}
              className="editorial-focus hover:text-stone-950 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Editor CV
            </button>
            <button
              type="button"
              onClick={() => {
                setDesktopRightTab('insights');
                setMobileTab('insights');
                scrollToSection('editor-workspace');
              }}
              className="editorial-focus hover:text-stone-950 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Cek ATS
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('standar-ats')}
              className="editorial-focus hover:text-stone-950 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Panduan ATS
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              disabled={exportingFormat !== null}
              className="editorial-focus inline-flex min-h-[40px] items-center gap-1.5 border border-stone-900 bg-stone-950 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {exportingFormat === 'pdf' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Unduh PDF
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-[1360px] px-4 py-8 sm:px-8 sm:py-10 space-y-10">
        {/* Editorial Intro */}
        <section className="space-y-3 border-b border-stone-200 pb-8">
          <p className="text-xs font-medium tracking-wide text-stone-600">
            Template Siap Pakai · Tanpa Login · Tanpa Database · Tanpa AI · Word &amp; PDF
          </p>
          <h1 className="font-editorial text-3xl font-medium leading-[1.15] tracking-tight text-stone-950 sm:text-4xl max-w-3xl text-balance">
            Template CV siap ATS yang langsung bisa kamu ubah dan unduh ke Word atau PDF.
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-stone-700">
            Pilih template yang paling sesuai dengan latar belakangmu, sunting teks dengan
            bantuan kerangka kalimat siap pakai, pantau hasilnya secara langsung pada kertas
            A4, lalu unduh file Microsoft Word (.docx) atau PDF.
          </p>
        </section>

        {/* Template Selector */}
        <TemplateSelector
          activeTemplateId={activeTemplateId}
          onSelectTemplate={handleSelectTemplate}
        />

        {previousSnapshot && (
          <div className="flex flex-wrap items-center justify-between gap-3 border border-stone-300 bg-white px-4 py-3 text-xs text-stone-700">
            <span>
              Template <strong>{activeTemplate.name}</strong> dimuat ke editor.
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleUndoTemplateSwitch}
                className="editorial-focus font-medium text-stone-950 underline hover:no-underline whitespace-nowrap shrink-0"
              >
                Kembalikan isi sebelumnya
              </button>
              <button
                type="button"
                onClick={() => setPreviousSnapshot(null)}
                className="editorial-focus text-stone-500 hover:text-stone-800 whitespace-nowrap shrink-0"
              >
                Tutup
              </button>
            </div>
          </div>
        )}

        {/* Editor & Live A4 Workspace */}
        <section id="editor-workspace" className="space-y-6">
          {/* Workspace Action Bar */}
          <div className="border border-stone-200 bg-white px-5 py-4 space-y-3">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              {/* Left context & local save status */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
                <span className="font-medium text-stone-900">{activeTemplate.name}</span>
                <span className="text-stone-300" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 text-emerald-900">
                  <Check className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
                  <span>
                    Tersimpan lokal di browser (
                    {new Date(lastSavedAt).toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    )
                  </span>
                </span>
              </div>

              {/* Right controls: CV Language, Reset, Export Word & PDF */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div
                  role="group"
                  aria-label="Bahasa heading CV"
                  className="inline-flex border border-stone-300 bg-stone-100 p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setCvData({ ...cvData, language: 'id' })}
                    className={`editorial-focus px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      cvData.language === 'id'
                        ? 'bg-white text-stone-950 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    ID
                  </button>
                  <button
                    type="button"
                    onClick={() => setCvData({ ...cvData, language: 'en' })}
                    className={`editorial-focus px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      cvData.language === 'en'
                        ? 'bg-white text-stone-950 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    EN
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleResetActiveTemplate}
                  className="editorial-focus inline-flex min-h-[40px] items-center gap-1.5 border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset Template
                </button>

                <button
                  type="button"
                  onClick={() => handleExport('docx')}
                  disabled={exportingFormat !== null}
                  className="editorial-focus inline-flex min-h-[40px] items-center gap-1.5 border border-stone-900 bg-white px-4 py-2 text-xs font-medium text-stone-950 hover:bg-stone-100 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {exportingFormat === 'docx' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Unduh Word (.docx)
                </button>

                <button
                  type="button"
                  onClick={() => handleExport('pdf')}
                  disabled={exportingFormat !== null}
                  className="editorial-focus inline-flex min-h-[40px] items-center gap-1.5 bg-stone-950 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {exportingFormat === 'pdf' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Unduh PDF
                </button>
              </div>
            </div>

            {exportError && (
              <div
                role="alert"
                className="border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-950"
              >
                {exportError}
              </div>
            )}
          </div>

          {/* Mobile Tab Switcher (< lg) */}
          <div className="flex lg:hidden border border-stone-300 bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => setMobileTab('edit')}
              className={`editorial-focus flex-1 min-h-[40px] px-3 py-2 text-xs font-medium whitespace-nowrap ${
                mobileTab === 'edit' ? 'bg-white text-stone-950 shadow-xs' : 'text-stone-600'
              }`}
            >
              Edit CV
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('preview')}
              className={`editorial-focus flex-1 min-h-[40px] px-3 py-2 text-xs font-medium whitespace-nowrap ${
                mobileTab === 'preview' ? 'bg-white text-stone-950 shadow-xs' : 'text-stone-600'
              }`}
            >
              Preview A4
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('insights')}
              className={`editorial-focus flex-1 min-h-[40px] px-3 py-2 text-xs font-medium whitespace-nowrap ${
                mobileTab === 'insights' ? 'bg-white text-stone-950 shadow-xs' : 'text-stone-600'
              }`}
            >
              Cek ATS
            </button>
          </div>

          {/* Split Editor (Left) & Real-time A4 Preview (Right) */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Left: Editor Panel */}
            <div
              className={`lg:col-span-6 ${mobileTab === 'edit' ? 'block' : 'hidden lg:block'}`}
            >
              <CvEditorPanel cv={cvData} onChange={setCvData} />
            </div>

            {/* Right: Preview A4 + Insights */}
            <div
              className={`lg:col-span-6 space-y-4 ${
                mobileTab === 'preview' || mobileTab === 'insights'
                  ? 'block'
                  : 'hidden lg:block'
              }`}
            >
              {/* Desktop Preview / Insights switcher */}
              <div className="hidden lg:flex items-center justify-between border border-stone-200 bg-white px-4 py-2.5">
                <div className="flex items-center gap-1 bg-stone-100 p-1">
                  <button
                    type="button"
                    onClick={() => setDesktopRightTab('preview')}
                    className={`editorial-focus px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      desktopRightTab === 'preview'
                        ? 'bg-white text-stone-950 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Preview Dokumen A4
                  </button>
                  <button
                    type="button"
                    onClick={() => setDesktopRightTab('insights')}
                    className={`editorial-focus px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      desktopRightTab === 'insights'
                        ? 'bg-white text-stone-950 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Kelengkapan &amp; Keterbacaan
                  </button>
                </div>
                <span className="text-xs text-stone-500">Satu kolom · Hitam putih · A4</span>
              </div>

              <div
                className={
                  mobileTab === 'insights' || desktopRightTab === 'insights'
                    ? mobileTab === 'preview'
                      ? 'hidden lg:block'
                      : 'block'
                    : 'hidden'
                }
              >
                {(mobileTab === 'insights' || desktopRightTab === 'insights') && (
                  <CvInsightsPanel cv={cvData} />
                )}
              </div>

              <div
                className={
                  mobileTab === 'preview' || desktopRightTab === 'preview'
                    ? mobileTab === 'insights'
                      ? 'hidden lg:block'
                      : 'block'
                    : 'hidden'
                }
              >
                {(mobileTab === 'preview' || desktopRightTab === 'preview') && (
                  <AtsPreview cv={cvData} />
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Standar ATS & Panduan Section */}
        <section
          id="standar-ats"
          className="border-t border-stone-200 pt-12 pb-6"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4 space-y-2">
              <p className="text-xs font-medium text-stone-500">Panduan &amp; Prinsip ATS</p>
              <h2 className="font-editorial text-2xl font-medium tracking-tight text-stone-950 text-balance">
                Sederhana, rapi, dan 100% di bawah kendalimu.
              </h2>
            </div>
            <div className="lg:col-span-8 grid grid-cols-1 gap-6 sm:grid-cols-3 text-sm text-stone-600">
              <div className="space-y-1.5">
                <h3 className="font-semibold text-stone-950">Format Satu Kolom</h3>
                <p className="text-xs leading-relaxed">
                  Bebas tabel tata letak, grafik, atau kolom samping sehingga mudah dibaca
                  sistem ATS maupun HRD.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-semibold text-stone-950">Word &amp; PDF Asli</h3>
                <p className="text-xs leading-relaxed">
                  File .docx dan PDF menghasilkan teks standar yang dapat diseleksi, disalin,
                  dan disunting lagi di Microsoft Word.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-semibold text-stone-950">Data Tetap di Browser</h3>
                <p className="text-xs leading-relaxed">
                  Tidak ada akun, tidak ada database server, dan tidak ada pengiriman data ke
                  layanan AI pihak ketiga.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-stone-200 bg-[#f9f7f3] py-6">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-2 px-6 text-xs text-stone-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>NaskahCV · Pembuat CV ATS Berbasis Template (Word &amp; PDF)</p>
          <p>Isian tersimpan otomatis di browser tanpa database dan tanpa AI.</p>
        </div>
      </footer>
    </div>
  );
}
