import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  FileText,
  Loader2,
  Trash2,
} from 'lucide-react';
import { AtsPreview } from './components/AtsPreview';
import { CvEditorPanel } from './components/CvEditorPanel';
import { CvInsightsPanel } from './components/CvInsightsPanel';
import {
  SAMPLE_DUMMY_STORY_EN,
  SAMPLE_DUMMY_STORY_ID,
  StoryComposer,
  type ComposerMode,
} from './components/StoryComposer';
import {
  createManualDraft,
  deleteDraftById,
  exportCvFile,
  fetchSessionBootstrap,
  generateCvFromStory,
  updateDraftData,
  type ClientDraft,
  type RateLimitInfo,
} from './lib/api';
import {
  EMPTY_GUIDED_CV_INPUT,
  guidedInputToInitialCvData,
  SAMPLE_GUIDED_INPUT_EN,
  SAMPLE_GUIDED_INPUT_ID,
  validateGuidedInput,
  validateStoryPrompt,
  type CvData,
  type GuidedCvInput,
} from './shared/cvSchema';

type ActiveView = 'composer' | 'editor';
type MobileTab = 'edit' | 'preview' | 'insights';
type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export default function App() {
  const [view, setView] = useState<ActiveView>('composer');
  const [mobileTab, setMobileTab] = useState<MobileTab>('edit');
  const [desktopRightTab, setDesktopRightTab] = useState<'preview' | 'insights'>('preview');

  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [configuredProvider, setConfiguredProvider] = useState<'mock' | 'gemini' | 'groq'>('mock');
  const [rateLimit, setRateLimit] = useState<RateLimitInfo | null>(null);
  const [savedDrafts, setSavedDrafts] = useState<ClientDraft[]>([]);

  // Composer state
  const [composerMode, setComposerMode] = useState<ComposerMode>('guided');
  const [guidedInput, setGuidedInput] = useState<GuidedCvInput>(EMPTY_GUIDED_CV_INPUT);
  const [story, setStory] = useState('');
  const [isDummyInput, setIsDummyInput] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isOpeningDirect, setIsOpeningDirect] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  // Active editor draft state
  const [activeDraft, setActiveDraft] = useState<ClientDraft | null>(null);
  const [cvData, setCvData] = useState<CvData | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);

  // Export & delete confirmation state
  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'docx' | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Auto-save debounce & race-condition sequence guard
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveSeqRef = useRef(0);

  const loadBootstrap = useCallback(async () => {
    setIsBootstrapping(true);
    setBootstrapError(null);
    try {
      const data = await fetchSessionBootstrap();
      setConfiguredProvider(data.configuredProvider);
      setRateLimit(data.rateLimit);
      setSavedDrafts(data.drafts);

      if (data.latestDraft) {
        setActiveDraft(data.latestDraft);
        setCvData(data.latestDraft.structured_data);
        setSaveState('saved');
        setView('editor');
        if (data.latestDraft.is_mock_output) {
          setDemoNotice(
            'Draft ini disusun dalam Mode Demo lokal. Kamu dapat mengedit seluruh isinya dan mengunduh PDF atau DOCX.'
          );
        }
      }
    } catch (err) {
      setBootstrapError(
        err instanceof Error
          ? err.message
          : 'Gagal terhubung ke server penyimpanan.'
      );
    } finally {
      setIsBootstrapping(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [loadBootstrap]);

  const handleModeChange = (nextMode: ComposerMode) => {
    setComposerMode(nextMode);
    setValidationError(null);
    setServerError(null);
  };

  const handleGuidedChange = (next: GuidedCvInput) => {
    setGuidedInput(next);
    setValidationError(null);
    setServerError(null);
    setIsDummyInput(false);
  };

  const handleStoryChange = (next: string) => {
    setStory(next);
    setValidationError(null);
    setServerError(null);
    if (
      next.trim() !== SAMPLE_DUMMY_STORY_ID.trim() &&
      next.trim() !== SAMPLE_DUMMY_STORY_EN.trim()
    ) {
      setIsDummyInput(false);
    }
  };

  const handleUseSample = (lang: 'id' | 'en') => {
    if (composerMode === 'guided') {
      setGuidedInput(lang === 'en' ? SAMPLE_GUIDED_INPUT_EN : SAMPLE_GUIDED_INPUT_ID);
    } else {
      setStory(lang === 'en' ? SAMPLE_DUMMY_STORY_EN : SAMPLE_DUMMY_STORY_ID);
    }
    setIsDummyInput(true);
    setValidationError(null);
    setServerError(null);
  };

  const handleGenerate = async (useDemoMode = false) => {
    const check =
      composerMode === 'guided'
        ? validateGuidedInput(guidedInput)
        : validateStoryPrompt(story);
    if (!check.valid) {
      setValidationError(check.error ?? 'Isian belum lengkap.');
      return;
    }

    setValidationError(null);
    setServerError(null);
    setIsGenerating(true);

    try {
      const result = await generateCvFromStory(check.trimmed, isDummyInput, useDemoMode);
      setActiveDraft(result.draft);
      setCvData(result.draft.structured_data);
      setRateLimit(result.rateLimit);
      setSaveState('saved');
      setSaveError(null);
      setExportError(null);
      setDemoNotice(result.notice ?? null);

      setSavedDrafts((prev) => {
        const filtered = prev.filter((d) => d.id !== result.draft.id);
        return [result.draft, ...filtered];
      });

      setView('editor');
      setMobileTab('edit');
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Gagal membuat CV. Silakan coba lagi.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleOpenDirectEditor = async () => {
    setValidationError(null);
    setServerError(null);
    setIsOpeningDirect(true);

    try {
      const hasGuidedContent =
        composerMode === 'guided' &&
        [
          guidedInput.fullName,
          guidedInput.targetRole,
          guidedInput.contact,
          guidedInput.education,
          guidedInput.experience,
          guidedInput.skills,
          guidedInput.certifications,
        ].some((v) => v.trim().length > 0);

      const initialCv = hasGuidedContent
        ? guidedInputToInitialCvData(guidedInput)
        : undefined;

      const draft = await createManualDraft(initialCv, isDummyInput);
      setActiveDraft(draft);
      setCvData(draft.structured_data);
      setSaveState('saved');
      setSaveError(null);
      setExportError(null);
      setDemoNotice(null);

      setSavedDrafts((prev) => [draft, ...prev.filter((d) => d.id !== draft.id)]);
      setView('editor');
      setMobileTab('edit');
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Gagal membuka editor CV langsung.'
      );
    } finally {
      setIsOpeningDirect(false);
    }
  };

  const persistDraftNow = useCallback(
    async (draftId: string, nextData: CvData, seq: number) => {
      setSaveState('saving');
      setSaveError(null);
      try {
        const updated = await updateDraftData(draftId, nextData);
        if (saveSeqRef.current !== seq) return; // Newer edit already queued
        setActiveDraft(updated);
        setSavedDrafts((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
        setSaveState('saved');
      } catch (err) {
        if (saveSeqRef.current !== seq) return;
        setSaveState('error');
        setSaveError(
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan perubahan. Data editor tetap dipertahankan.'
        );
      }
    },
    []
  );

  const handleCvChange = (nextData: CvData) => {
    setCvData(nextData);
    setExportError(null);

    if (!activeDraft) return;

    const nextSeq = ++saveSeqRef.current;
    setSaveState('saving');
    setSaveError(null);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      persistDraftNow(activeDraft.id, nextData, nextSeq);
    }, 650);
  };

  const handleRetrySave = () => {
    if (!activeDraft || !cvData) return;
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    const nextSeq = ++saveSeqRef.current;
    persistDraftNow(activeDraft.id, cvData, nextSeq);
  };

  const handleResumeDraft = (draft: ClientDraft) => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    setActiveDraft(draft);
    setCvData(draft.structured_data);
    setSaveState('saved');
    setSaveError(null);
    setExportError(null);
    setDemoNotice(
      draft.is_mock_output
        ? 'Draft ini disusun dalam Mode Demo lokal. Kamu dapat menyuntingnya langsung.'
        : null
    );
    setView('editor');
  };

  const handleExport = async (format: 'pdf' | 'docx') => {
    if (!activeDraft || !cvData) {
      setExportError('Belum ada draft CV yang siap diunduh.');
      return;
    }

    setExportingFormat(format);
    setExportError(null);
    try {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      await exportCvFile(format, activeDraft.id, cvData);
      setSaveState('saved');
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : `Gagal mengunduh ${format.toUpperCase()}. Draft kamu tetap aman.`
      );
    } finally {
      setExportingFormat(null);
    }
  };

  const handleDeleteActiveDraft = async () => {
    if (!activeDraft) return;
    setIsDeleting(true);
    try {
      await deleteDraftById(activeDraft.id);
      const remaining = savedDrafts.filter((d) => d.id !== activeDraft.id);
      setSavedDrafts(remaining);
      setConfirmDeleteOpen(false);
      if (remaining.length > 0) {
        const next = remaining[0];
        setActiveDraft(next);
        setCvData(next.structured_data);
        setSaveState('saved');
      } else {
        setActiveDraft(null);
        setCvData(null);
        setDemoNotice(null);
        setView('composer');
      }
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Gagal menghapus draft dari server.'
      );
      setConfirmDeleteOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const navigateSection = (id: string) => {
    if (view !== 'composer') {
      setView('composer');
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#f9f7f3] text-[#181715] flex flex-col">
      {/* Three-Zone Top Bar Contract */}
      <header className="border-b border-stone-200 bg-[#f9f7f3]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-4 sm:px-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setView('composer')}
            className="editorial-focus font-editorial text-xl font-medium tracking-tight text-stone-950 whitespace-nowrap shrink-0"
          >
            NaskahCV
          </button>

          {/* Zone 2: 4 concise single-line text nav links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600"
          >
            <button
              type="button"
              onClick={() => navigateSection('mulai')}
              className="editorial-focus hover:text-stone-950 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Mulai
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeDraft && cvData) setView('editor');
                else navigateSection('mulai');
              }}
              className="editorial-focus hover:text-stone-950 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Editor
            </button>
            <button
              type="button"
              onClick={() => navigateSection('standar-ats')}
              className="editorial-focus hover:text-stone-950 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Standar ATS
            </button>
            <button
              type="button"
              onClick={() => navigateSection('privasi')}
              className="editorial-focus hover:text-stone-950 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Privasi
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            {view === 'editor' ? (
              <button
                type="button"
                onClick={() => setView('composer')}
                className="editorial-focus min-h-[40px] border border-stone-900 bg-stone-950 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 whitespace-nowrap shrink-0"
              >
                Buat CV Baru
              </button>
            ) : activeDraft && cvData ? (
              <button
                type="button"
                onClick={() => setView('editor')}
                className="editorial-focus min-h-[40px] border border-stone-900 bg-stone-950 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 whitespace-nowrap shrink-0"
              >
                Buka Editor
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigateSection('mulai')}
                className="editorial-focus min-h-[40px] border border-stone-900 bg-stone-950 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 whitespace-nowrap shrink-0"
              >
                Buat CV
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {isBootstrapping ? (
          <div className="mx-auto max-w-[1160px] px-6 py-24 text-center sm:px-8">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-stone-600" aria-hidden="true" />
            <p className="mt-3 text-sm text-stone-600">Memuat ruang kerja...</p>
          </div>
        ) : bootstrapError ? (
          <div className="mx-auto max-w-[680px] px-6 py-20 sm:px-8">
            <div className="border border-red-300 bg-white p-8 space-y-4">
              <h2 className="font-editorial text-2xl font-medium text-stone-950">
                Koneksi Penyimpanan Terkendala
              </h2>
              <p className="text-sm leading-relaxed text-stone-700">{bootstrapError}</p>
              <button
                type="button"
                onClick={loadBootstrap}
                className="editorial-focus min-h-[40px] bg-stone-950 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 whitespace-nowrap shrink-0"
              >
                Coba Muat Ulang
              </button>
            </div>
          </div>
        ) : view === 'composer' || !activeDraft || !cvData ? (
          <StoryComposer
            mode={composerMode}
            onModeChange={handleModeChange}
            guidedInput={guidedInput}
            onGuidedChange={handleGuidedChange}
            story={story}
            onStoryChange={handleStoryChange}
            isDummyInput={isDummyInput}
            onUseSample={handleUseSample}
            onSubmit={() => handleGenerate(false)}
            onSubmitDemo={() => handleGenerate(true)}
            onOpenDirectEditor={handleOpenDirectEditor}
            isGenerating={isGenerating}
            isOpeningDirect={isOpeningDirect}
            validationError={validationError}
            serverError={serverError}
            configuredProvider={configuredProvider}
            rateLimit={rateLimit}
            savedDrafts={savedDrafts}
            onResumeDraft={handleResumeDraft}
          />
        ) : (
          <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-8 sm:py-8 space-y-6">
            {/* Workspace Action Bar */}
            <div className="border border-stone-200 bg-white px-5 py-4 space-y-3">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                {/* Left context & save indicator */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <button
                    type="button"
                    onClick={() => setView('composer')}
                    className="editorial-focus inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 hover:text-stone-950 whitespace-nowrap shrink-0"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Kembali ke Awal
                  </button>

                  <span className="text-stone-300" aria-hidden="true">
                    ·
                  </span>

                  <span className="text-xs font-medium text-stone-800">
                    {activeDraft.is_dummy
                      ? 'Draft Contoh Fiktif'
                      : activeDraft.provider === 'manual'
                      ? 'Draft Manual'
                      : 'Draft Pribadi'}
                  </span>

                  <span className="text-stone-300" aria-hidden="true">
                    ·
                  </span>

                  {/* Save status */}
                  <span className="inline-flex items-center gap-1.5 text-xs">
                    {saveState === 'saving' && (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-stone-600" aria-hidden="true" />
                        <span className="text-stone-600">Menyimpan...</span>
                      </>
                    )}
                    {saveState === 'saved' && (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
                        <span className="text-emerald-900">Tersimpan otomatis</span>
                      </>
                    )}
                    {saveState === 'error' && (
                      <span className="text-red-800 font-medium">
                        Gagal menyimpan{' '}
                        <button
                          type="button"
                          onClick={handleRetrySave}
                          className="underline hover:no-underline ml-1"
                        >
                          Coba lagi
                        </button>
                      </span>
                    )}
                  </span>

                  {savedDrafts.length > 1 && (
                    <>
                      <span className="text-stone-300" aria-hidden="true">
                        ·
                      </span>
                      <label htmlFor="draft-switcher" className="sr-only">
                        Pilih draft tersimpan
                      </label>
                      <select
                        id="draft-switcher"
                        value={activeDraft.id}
                        onChange={(e) => {
                          const found = savedDrafts.find((d) => d.id === e.target.value);
                          if (found) handleResumeDraft(found);
                        }}
                        className="editorial-focus border border-stone-300 bg-stone-50 px-2.5 py-1 text-xs text-stone-800"
                      >
                        {savedDrafts.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.is_dummy ? '[Demo] ' : ''}
                            {d.structured_data.personalInfo.fullName || 'Draft Tanpa Nama'}
                          </option>
                        ))}
                      </select>
                    </>
                  )}
                </div>

                {/* Right controls: CV Language, Delete, Export PDF & DOCX */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div
                    role="group"
                    aria-label="Bahasa heading CV"
                    className="inline-flex border border-stone-300 bg-stone-100 p-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => handleCvChange({ ...cvData, language: 'id' })}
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
                      onClick={() => handleCvChange({ ...cvData, language: 'en' })}
                      className={`editorial-focus px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        cvData.language === 'en'
                          ? 'bg-white text-stone-950 shadow-xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      EN
                    </button>
                  </div>

                  {!confirmDeleteOpen ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOpen(true)}
                      className="editorial-focus inline-flex min-h-[40px] items-center gap-1.5 border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:border-red-300 hover:text-red-900 whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Hapus Draft
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-2 border border-red-300 bg-red-50 px-3 py-1.5">
                      <span className="text-xs text-red-950">Hapus draft ini?</span>
                      <button
                        type="button"
                        onClick={handleDeleteActiveDraft}
                        disabled={isDeleting}
                        className="text-xs font-semibold text-red-900 underline whitespace-nowrap shrink-0"
                      >
                        {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteOpen(false)}
                        className="text-xs text-stone-700 hover:underline whitespace-nowrap shrink-0"
                      >
                        Batal
                      </button>
                    </div>
                  )}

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
                    Unduh DOCX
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

              {demoNotice && (
                <div className="border-t border-stone-200 pt-3 text-xs text-amber-950">
                  {demoNotice}
                </div>
              )}

              {(saveError || exportError) && (
                <div
                  role="alert"
                  className="border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-950"
                >
                  {saveError || exportError}
                </div>
              )}
            </div>

            {/* Mobile Tab Switcher (< lg) */}
            <div className="flex lg:hidden border border-stone-300 bg-stone-100 p-1">
              <button
                type="button"
                onClick={() => setMobileTab('edit')}
                className={`editorial-focus flex-1 min-h-[40px] px-3 py-2 text-xs font-medium whitespace-nowrap ${
                  mobileTab === 'edit'
                    ? 'bg-white text-stone-950 shadow-xs'
                    : 'text-stone-600'
                }`}
              >
                Edit CV
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('preview')}
                className={`editorial-focus flex-1 min-h-[40px] px-3 py-2 text-xs font-medium whitespace-nowrap ${
                  mobileTab === 'preview'
                    ? 'bg-white text-stone-950 shadow-xs'
                    : 'text-stone-600'
                }`}
              >
                Preview A4
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('insights')}
                className={`editorial-focus flex-1 min-h-[40px] px-3 py-2 text-xs font-medium whitespace-nowrap ${
                  mobileTab === 'insights'
                    ? 'bg-white text-stone-950 shadow-xs'
                    : 'text-stone-600'
                }`}
              >
                Cek ATS
              </button>
            </div>

            {/* Split Editor (Left) & Real-time A4 Preview (Right) */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
              {/* Left: Editor Panel */}
              <div
                className={`lg:col-span-6 ${
                  mobileTab === 'edit' ? 'block' : 'hidden lg:block'
                }`}
              >
                <CvEditorPanel cv={cvData} onChange={handleCvChange} />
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
                  <span className="text-xs text-stone-500">
                    Satu kolom · Hitam putih · A4
                  </span>
                </div>

                {/* Mobile or Desktop view */}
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
          </div>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-stone-200 bg-[#f9f7f3] py-6">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-2 px-6 text-xs text-stone-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>NaskahCV · Aplikasi Open-Source Penyusun CV ATS-Friendly Tanpa Login</p>
          <p>Draft disimpan otomatis maksimal 30 hari dan terisolasi per sesi browser.</p>
        </div>
      </footer>
    </div>
  );
}
