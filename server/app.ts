import express, { type NextFunction, type Request, type Response } from 'express';
import {
  createEmptyCvData,
  normalizeAndValidateCvData,
  sanitizeCvFilename,
  validateStoryPrompt,
} from '../src/shared/cvSchema';
import {
  generateStructuredCvWithProvider,
  resolveConfiguredProviderName,
} from './ai';
import { generateCvDocxBuffer } from './export/docxExporter';
import { generateCvPdfBuffer } from './export/pdfExporter';
import {
  checkRateLimit,
  RATE_LIMIT_MAX_PER_HOUR,
} from './rateLimit/rateLimiter';
import {
  getActiveStorageBackend,
  getDraftRepository,
  type DraftRepository,
} from './repositories';
import {
  ensureSession,
  hashSessionToken,
  readSessionTokenFromRequest,
  verifyMutationOrigin,
} from './session/sessionManager';

export interface CreateAppOptions {
  repository?: DraftRepository;
  rateLimitMaxPerHour?: number;
}

function serializeDraftForClient(draft: {
  id: string;
  raw_prompt: string;
  structured_data: unknown;
  is_dummy: boolean;
  provider: string;
  is_mock_output: boolean;
  created_at: string;
  updated_at: string;
  expires_at: string;
}) {
  // Never expose session_token_hash to the browser
  return {
    id: draft.id,
    raw_prompt: draft.raw_prompt,
    structured_data: draft.structured_data,
    is_dummy: draft.is_dummy,
    provider: draft.provider,
    is_mock_output: draft.is_mock_output,
    created_at: draft.created_at,
    updated_at: draft.updated_at,
    expires_at: draft.expires_at,
  };
}

export function createApiApp(options: CreateAppOptions = {}) {
  const app = express();
  const repo = options.repository ?? getDraftRepository();
  const rateLimitMax = options.rateLimitMaxPerHour ?? RATE_LIMIT_MAX_PER_HOUR;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      configuredProvider: resolveConfiguredProviderName(),
      storageBackend: getActiveStorageBackend(),
    });
  });

  // Ensures a guest session cookie exists and returns latest draft + rate limit quota
  app.get('/api/session', async (req: Request, res: Response) => {
    try {
      const session = ensureSession(req, res);
      const configuredProvider = resolveConfiguredProviderName();
      const providerType = configuredProvider === 'mock' ? 'mock' : 'ai';

      const [latestDraft, drafts, rateLimit] = await Promise.all([
        repo.getLatestDraftBySession(session.tokenHash),
        repo.listDraftsBySession(session.tokenHash),
        checkRateLimit(repo, session.tokenHash, providerType, rateLimitMax),
      ]);

      res.json({
        configuredProvider,
        rateLimit,
        latestDraft: latestDraft ? serializeDraftForClient(latestDraft) : null,
        drafts: drafts.map(serializeDraftForClient),
      });
    } catch (err) {
      res.status(500).json({
        error: 'Koneksi penyimpanan gagal. Silakan coba muat ulang halaman.',
        detail: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  });

  app.post('/api/generate', async (req: Request, res: Response) => {
    if (!verifyMutationOrigin(req)) {
      res.status(403).json({ error: 'Origin permintaan tidak diizinkan.' });
      return;
    }

    try {
      const session = ensureSession(req, res);
      const body = (req.body ?? {}) as {
        prompt?: unknown;
        isDummy?: unknown;
        useDemoMode?: unknown;
      };

      const validation = validateStoryPrompt(body.prompt);
      if (!validation.valid) {
        res.status(400).json({ error: validation.error });
        return;
      }

      const configuredProvider = resolveConfiguredProviderName();
      const providerType = configuredProvider === 'mock' ? 'mock' : 'ai';

      const isDummy = Boolean(body.isDummy);
      const useDemoMode = Boolean(body.useDemoMode) || isDummy;
      const effectiveProviderType = useDemoMode ? 'mock' : providerType;
      const effectiveConfiguredProvider = useDemoMode ? 'mock' : configuredProvider;

      const rateLimit = await checkRateLimit(
        repo,
        session.tokenHash,
        effectiveProviderType,
        rateLimitMax
      );

      if (!rateLimit.allowed) {
        await repo.recordGenerationEvent(
          session.tokenHash,
          effectiveConfiguredProvider,
          'rate_limited'
        );
        res.status(429).json({
          error:
            'Kamu sudah mencapai batas 5 kali pembuatan CV dalam satu jam. Kamu tetap dapat mengedit dan mengunduh CV terakhir. Silakan coba lagi setelah batas waktu berakhir.',
          rateLimit,
        });
        return;
      }

      let generated;
      try {
        generated = await generateStructuredCvWithProvider(
          validation.trimmed,
          useDemoMode ? 'mock' : undefined
        );
      } catch (aiErr) {
        await repo.recordGenerationEvent(
          session.tokenHash,
          effectiveConfiguredProvider,
          'error'
        );
        res.status(422).json({
          error:
            aiErr instanceof Error
              ? aiErr.message
              : 'Provider AI tidak tersedia saat ini. Silakan coba lagi.',
        });
        return;
      }
      const draft = await repo.createDraft({
        session_token_hash: session.tokenHash,
        raw_prompt: validation.trimmed,
        structured_data: generated.cvData,
        is_dummy: isDummy,
        provider: generated.provider,
        is_mock_output: generated.isMockOutput,
      });

      await repo.recordGenerationEvent(
        session.tokenHash,
        generated.provider,
        generated.fallbackUsed ? 'fallback_mock' : 'success'
      );

      const updatedRateLimit = await checkRateLimit(
        repo,
        session.tokenHash,
        providerType,
        rateLimitMax
      );

      res.status(201).json({
        draft: serializeDraftForClient(draft),
        provider: generated.provider,
        isMockOutput: generated.isMockOutput,
        fallbackUsed: generated.fallbackUsed,
        notice: generated.notice,
        rateLimit: updatedRateLimit,
      });
    } catch (err) {
      res.status(500).json({
        error: 'Gagal memproses pembuatan CV di server.',
        detail: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  });

  app.post('/api/drafts', async (req: Request, res: Response) => {
    if (!verifyMutationOrigin(req)) {
      res.status(403).json({ error: 'Origin permintaan tidak diizinkan.' });
      return;
    }

    try {
      const session = ensureSession(req, res);
      const body = (req.body ?? {}) as {
        structured_data?: unknown;
        isDummy?: unknown;
        language?: unknown;
      };

      const defaultLang = body.language === 'en' ? 'en' : 'id';
      let initialData = createEmptyCvData(defaultLang);

      if (body.structured_data !== undefined) {
        const validated = normalizeAndValidateCvData(body.structured_data);
        if (!validated.success) {
          res.status(400).json({ error: validated.error });
          return;
        }
        initialData = validated.data;
      }

      const draft = await repo.createDraft({
        session_token_hash: session.tokenHash,
        raw_prompt: '',
        structured_data: initialData,
        is_dummy: Boolean(body.isDummy),
        provider: 'manual',
        is_mock_output: false,
      });

      res.status(201).json({ draft: serializeDraftForClient(draft) });
    } catch (err) {
      res.status(500).json({
        error: 'Gagal membuat draft manual baru.',
        detail: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  });

  app.get('/api/drafts', async (req: Request, res: Response) => {
    try {
      const token = readSessionTokenFromRequest(req);
      if (!token) {
        res.json({ drafts: [] });
        return;
      }
      const tokenHash = hashSessionToken(token);
      const drafts = await repo.listDraftsBySession(tokenHash);
      res.json({ drafts: drafts.map(serializeDraftForClient) });
    } catch {
      res.status(500).json({ error: 'Gagal memuat daftar draft.' });
    }
  });

  app.get('/api/drafts/:id', async (req: Request, res: Response) => {
    try {
      const token = readSessionTokenFromRequest(req);
      if (!token) {
        res.status(401).json({ error: 'Sesi tidak ditemukan.' });
        return;
      }
      const tokenHash = hashSessionToken(token);
      const draft = await repo.getDraftByIdForSession(
        String(req.params.id),
        tokenHash
      );
      if (!draft) {
        res.status(404).json({ error: 'Draft tidak ditemukan atau akses ditolak.' });
        return;
      }
      res.json({ draft: serializeDraftForClient(draft) });
    } catch {
      res.status(500).json({ error: 'Gagal memuat draft.' });
    }
  });

  app.patch('/api/drafts/:id', async (req: Request, res: Response) => {
    if (!verifyMutationOrigin(req)) {
      res.status(403).json({ error: 'Origin permintaan tidak diizinkan.' });
      return;
    }

    try {
      const token = readSessionTokenFromRequest(req);
      if (!token) {
        res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir.' });
        return;
      }
      const tokenHash = hashSessionToken(token);
      const body = (req.body ?? {}) as { structured_data?: unknown };
      const validated = normalizeAndValidateCvData(body.structured_data);

      if (!validated.success) {
        res.status(400).json({ error: validated.error });
        return;
      }

      const updated = await repo.updateDraftForSession(
        String(req.params.id),
        tokenHash,
        validated.data
      );

      if (!updated) {
        res.status(404).json({ error: 'Draft tidak ditemukan atau bukan milik sesi ini.' });
        return;
      }

      res.json({ draft: serializeDraftForClient(updated) });
    } catch {
      res.status(500).json({ error: 'Gagal menyimpan perubahan draft.' });
    }
  });

  app.delete('/api/drafts/:id', async (req: Request, res: Response) => {
    if (!verifyMutationOrigin(req)) {
      res.status(403).json({ error: 'Origin permintaan tidak diizinkan.' });
      return;
    }

    try {
      const token = readSessionTokenFromRequest(req);
      if (!token) {
        res.status(401).json({ error: 'Sesi tidak valid.' });
        return;
      }
      const tokenHash = hashSessionToken(token);
      const deleted = await repo.deleteDraftForSession(
        String(req.params.id),
        tokenHash
      );

      if (!deleted) {
        res.status(404).json({ error: 'Draft tidak ditemukan atau akses ditolak.' });
        return;
      }

      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Gagal menghapus draft.' });
    }
  });

  async function resolveExportCvData(req: Request, res: Response) {
    const token = readSessionTokenFromRequest(req);
    if (!token) {
      res.status(401).json({ error: 'Sesi tidak ditemukan. Buat CV terlebih dahulu.' });
      return null;
    }
    const tokenHash = hashSessionToken(token);
    const body = (req.body ?? {}) as {
      draftId?: unknown;
      structured_data?: unknown;
    };

    if (typeof body.draftId !== 'string' || !body.draftId.trim()) {
      res.status(400).json({ error: 'Belum ada draft CV yang dipilih untuk diunduh.' });
      return null;
    }

    const existing = await repo.getDraftByIdForSession(body.draftId.trim(), tokenHash);
    if (!existing) {
      res.status(404).json({ error: 'Draft CV tidak ditemukan atau akses ditolak.' });
      return null;
    }

    if (body.structured_data !== undefined) {
      const validated = normalizeAndValidateCvData(body.structured_data);
      if (!validated.success) {
        res.status(400).json({ error: validated.error });
        return null;
      }
      const saved = await repo.updateDraftForSession(
        existing.id,
        tokenHash,
        validated.data
      );
      return saved ? saved.structured_data : validated.data;
    }

    return existing.structured_data;
  }

  app.post('/api/export/pdf', async (req: Request, res: Response) => {
    if (!verifyMutationOrigin(req)) {
      res.status(403).json({ error: 'Origin permintaan tidak diizinkan.' });
      return;
    }

    try {
      const cvData = await resolveExportCvData(req, res);
      if (!cvData) return;

      const buffer = await generateCvPdfBuffer(cvData);
      if (!buffer || buffer.length === 0) {
        res.status(500).json({ error: 'Ekspor PDF menghasilkan dokumen kosong.' });
        return;
      }

      const filename = sanitizeCvFilename(cvData.personalInfo.fullName, 'pdf');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', String(buffer.length));
      res.send(buffer);
    } catch {
      res.status(500).json({
        error: 'Ekspor PDF gagal. Data draft kamu tetap aman—silakan coba lagi.',
      });
    }
  });

  app.post('/api/export/docx', async (req: Request, res: Response) => {
    if (!verifyMutationOrigin(req)) {
      res.status(403).json({ error: 'Origin permintaan tidak diizinkan.' });
      return;
    }

    try {
      const cvData = await resolveExportCvData(req, res);
      if (!cvData) return;

      const buffer = await generateCvDocxBuffer(cvData);
      if (!buffer || buffer.length === 0) {
        res.status(500).json({ error: 'Ekspor DOCX menghasilkan dokumen kosong.' });
        return;
      }

      const filename = sanitizeCvFilename(cvData.personalInfo.fullName, 'docx');
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', String(buffer.length));
      res.send(buffer);
    } catch {
      res.status(500).json({
        error: 'Ekspor DOCX gagal. Data draft kamu tetap aman—silakan coba lagi.',
      });
    }
  });

  // Ensure unknown /api/* routes return JSON instead of falling through to SPA HTML
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  // Ensure JSON body parse errors or unexpected API errors always return JSON
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api')) {
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      res.status(status).json({
        error:
          status === 400
            ? 'Format permintaan JSON tidak valid.'
            : 'Terjadi kesalahan pada server API.',
      });
      return;
    }
    next(err);
  });

  return app;
}
