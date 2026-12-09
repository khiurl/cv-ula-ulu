import express, { type NextFunction, type Request, type Response } from 'express';
import {
  normalizeAndValidateCvData,
  sanitizeCvFilename,
} from '../src/shared/cvSchema';
import { generateCvDocxBuffer } from './export/docxExporter';
import { generateCvPdfBuffer } from './export/pdfExporter';

function verifySameOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host) as string | undefined;
  if (origin && host) {
    try {
      const parsedOrigin = new URL(origin);
      const expectedHost = host.split(',')[0].trim().toLowerCase();
      if (parsedOrigin.host.toLowerCase() === expectedHost) {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  const requestedWith = req.headers['x-requested-with'];
  if (requestedWith === 'XMLHttpRequest' || requestedWith === 'NaskahCV') {
    return true;
  }

  return !origin;
}

export function createApiApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      mode: 'template-stateless',
      storageBackend: 'local-browser',
      aiEnabled: false,
    });
  });

  app.post('/api/export/pdf', async (req: Request, res: Response) => {
    if (!verifySameOrigin(req)) {
      res.status(403).json({ error: 'Origin permintaan tidak diizinkan.' });
      return;
    }

    try {
      const body = (req.body ?? {}) as { structured_data?: unknown };
      const validated = normalizeAndValidateCvData(body.structured_data);
      if (!validated.success) {
        res.status(400).json({ error: validated.error });
        return;
      }

      const buffer = await generateCvPdfBuffer(validated.data);
      if (!buffer || buffer.length === 0) {
        res.status(500).json({ error: 'Ekspor PDF menghasilkan dokumen kosong.' });
        return;
      }

      const filename = sanitizeCvFilename(validated.data.personalInfo.fullName, 'pdf');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', String(buffer.length));
      res.send(buffer);
    } catch {
      res.status(500).json({
        error: 'Ekspor PDF gagal. Data CV kamu tetap tersimpan—silakan coba lagi.',
      });
    }
  });

  app.post('/api/export/docx', async (req: Request, res: Response) => {
    if (!verifySameOrigin(req)) {
      res.status(403).json({ error: 'Origin permintaan tidak diizinkan.' });
      return;
    }

    try {
      const body = (req.body ?? {}) as { structured_data?: unknown };
      const validated = normalizeAndValidateCvData(body.structured_data);
      if (!validated.success) {
        res.status(400).json({ error: validated.error });
        return;
      }

      const buffer = await generateCvDocxBuffer(validated.data);
      if (!buffer || buffer.length === 0) {
        res.status(500).json({ error: 'Ekspor DOCX menghasilkan dokumen kosong.' });
        return;
      }

      const filename = sanitizeCvFilename(validated.data.personalInfo.fullName, 'docx');
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', String(buffer.length));
      res.send(buffer);
    } catch {
      res.status(500).json({
        error: 'Ekspor DOCX gagal. Data CV kamu tetap tersimpan—silakan coba lagi.',
      });
    }
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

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
