import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApiApp } from '../server/app';
import { CV_TEMPLATES } from '../src/shared/cvTemplates';

describe('Stateless CV Export API Integration', () => {
  let server: ReturnType<ReturnType<typeof createApiApp>['listen']>;
  let baseUrl: string;

  beforeEach(async () => {
    const app = createApiApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterEach(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('reports template-stateless mode with no DB and no AI on /api/health', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      mode: string;
      storageBackend: string;
      aiEnabled: boolean;
    };
    expect(json).toEqual({
      ok: true,
      mode: 'template-stateless',
      storageBackend: 'local-browser',
      aiEnabled: false,
    });
  });

  it('exports valid selectable PDF directly from template data without database or session', async () => {
    const sample = CV_TEMPLATES[0].data;
    const res = await fetch(`${baseUrl}/api/export/pdf`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'NaskahCV',
      },
      body: JSON.stringify({ structured_data: sample }),
    });

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/pdf');
    expect(res.headers.get('content-disposition')).toContain('CV_Raka_Pratama.pdf');

    const buf = Buffer.from(await res.arrayBuffer());
    expect(buf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  });

  it('exports valid Microsoft Word (.docx) directly from template data without database or session', async () => {
    const sample = CV_TEMPLATES[1].data;
    const res = await fetch(`${baseUrl}/api/export/docx`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'NaskahCV',
      },
      body: JSON.stringify({ structured_data: sample }),
    });

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain(
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    expect(res.headers.get('content-disposition')).toContain('CV_Dewi_Lestari.docx');

    const buf = Buffer.from(await res.arrayBuffer());
    expect(buf.subarray(0, 2).toString('ascii')).toBe('PK');
    expect(buf.includes(Buffer.from('word/document.xml'))).toBe(true);
  });

  it('rejects malformed CV payload with 400 JSON error', async () => {
    const res = await fetch(`${baseUrl}/api/export/pdf`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'NaskahCV',
      },
      body: JSON.stringify({ structured_data: { invalidKey: true } }),
    });
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBeTruthy();
  });

  it('rejects mismatched browser Origin headers with 403', async () => {
    const res = await fetch(`${baseUrl}/api/export/docx`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil.example.com',
      },
      body: JSON.stringify({ structured_data: CV_TEMPLATES[0].data }),
    });
    expect(res.status).toBe(403);
  });

  it('returns 404 JSON on unknown /api routes', async () => {
    const res = await fetch(`${baseUrl}/api/unknown-route`);
    expect(res.status).toBe(404);
    expect(res.headers.get('content-type')).toContain('application/json');
  });
});
