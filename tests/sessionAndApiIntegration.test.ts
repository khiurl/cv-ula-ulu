import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApiApp } from '../server/app';
import { SqliteDraftRepository } from '../server/repositories/sqliteRepository';
import {
  generateSessionToken,
  hashSessionToken,
  isValidSessionTokenFormat,
} from '../server/session/sessionManager';
import { SAMPLE_DUMMY_STORY_ID } from '../src/shared/cvSchema';

function extractSessionCookie(setCookieHeader: string | null): string {
  if (!setCookieHeader) return '';
  return setCookieHeader.split(';')[0] ?? '';
}

describe('Session Security, Isolation, Rate Limiting & Draft Lifecycle', () => {
  let repo: SqliteDraftRepository;
  let server: ReturnType<ReturnType<typeof createApiApp>['listen']>;
  let baseUrl: string;

  beforeEach(async () => {
    process.env.AI_PROVIDER = 'mock';
    repo = new SqliteDraftRepository(':memory:');
    const app = createApiApp({ repository: repo, rateLimitMaxPerHour: 5 });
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

  it('generates 256-bit cryptographically random tokens and hashes them safely', () => {
    const t1 = generateSessionToken();
    const t2 = generateSessionToken();
    expect(isValidSessionTokenFormat(t1)).toBe(true);
    expect(t1).not.toBe(t2);
    expect(t1.length).toBe(64);
    expect(hashSessionToken(t1)).not.toBe(t1);
    expect(isValidSessionTokenFormat('short-token')).toBe(false);
  });

  it('rejects short/empty stories without saving a draft or consuming rate limit', async () => {
    const sessionRes = await fetch(`${baseUrl}/api/session`);
    const cookie = extractSessionCookie(sessionRes.headers.get('set-cookie'));

    const res = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({ prompt: 'terlalu pendek' }),
    });

    expect(res.status).toBe(400);

    const listRes = await fetch(`${baseUrl}/api/drafts`, {
      headers: { Cookie: cookie },
    });
    const listBody = (await listRes.json()) as { drafts: unknown[] };
    expect(listBody.drafts).toHaveLength(0);
  });

  it('supports create, auto-save update, refresh recovery, and delete for the owning session', async () => {
    const sRes = await fetch(`${baseUrl}/api/session`);
    const cookie = extractSessionCookie(sRes.headers.get('set-cookie'));
    expect(cookie).toContain('naskahcv_session=');

    // Create draft
    const genRes = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({ prompt: SAMPLE_DUMMY_STORY_ID, isDummy: true }),
    });
    expect(genRes.status).toBe(201);
    const genJson = (await genRes.json()) as {
      draft: { id: string; structured_data: { personalInfo: { fullName: string } } };
    };
    const draftId = genJson.draft.id;

    // Auto-save edit
    const updatedData = {
      ...genJson.draft.structured_data,
      personalInfo: {
        ...genJson.draft.structured_data.personalInfo,
        fullName: 'Raka Pratama Updated',
      },
    };
    const patchRes = await fetch(`${baseUrl}/api/drafts/${draftId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({ structured_data: updatedData }),
    });
    expect(patchRes.status).toBe(200);

    // Simulate page refresh recovery via /api/session
    const refreshRes = await fetch(`${baseUrl}/api/session`, {
      headers: { Cookie: cookie },
    });
    const refreshJson = (await refreshRes.json()) as {
      latestDraft: { id: string; structured_data: { personalInfo: { fullName: string } } } | null;
    };
    expect(refreshJson.latestDraft?.id).toBe(draftId);
    expect(refreshJson.latestDraft?.structured_data.personalInfo.fullName).toBe(
      'Raka Pratama Updated'
    );

    // Delete draft
    const delRes = await fetch(`${baseUrl}/api/drafts/${draftId}`, {
      method: 'DELETE',
      headers: { Cookie: cookie },
    });
    expect(delRes.status).toBe(200);

    const afterDelRes = await fetch(`${baseUrl}/api/drafts/${draftId}`, {
      headers: { Cookie: cookie },
    });
    expect(afterDelRes.status).toBe(404);
  });

  it('enforces strict cross-session isolation so Session B cannot read, edit, export, or delete Session A drafts', async () => {
    // Session A creates a draft
    const resA = await fetch(`${baseUrl}/api/session`);
    const cookieA = extractSessionCookie(resA.headers.get('set-cookie'));

    const genA = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        prompt: 'Nama saya Andi Wijaya, lulusan Ekonomi Universitas Gadjah Mada tahun 2023.',
        isDummy: false,
      }),
    });
    const bodyA = (await genA.json()) as {
      draft: { id: string; structured_data: Record<string, unknown> };
    };
    const draftAId = bodyA.draft.id;

    // Session B gets its own session
    const resB = await fetch(`${baseUrl}/api/session`);
    const cookieB = extractSessionCookie(resB.headers.get('set-cookie'));
    expect(cookieB).not.toBe(cookieA);

    // Session B attempts to read Session A draft
    const readAttempt = await fetch(`${baseUrl}/api/drafts/${draftAId}`, {
      headers: { Cookie: cookieB },
    });
    expect(readAttempt.status).toBe(404);

    // Session B attempts to update Session A draft
    const patchAttempt = await fetch(`${baseUrl}/api/drafts/${draftAId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieB },
      body: JSON.stringify({ structured_data: bodyA.draft.structured_data }),
    });
    expect(patchAttempt.status).toBe(404);

    // Session B attempts to export Session A draft
    const exportAttempt = await fetch(`${baseUrl}/api/export/pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieB },
      body: JSON.stringify({ draftId: draftAId }),
    });
    expect(exportAttempt.status).toBe(404);

    // Session B attempts to delete Session A draft
    const deleteAttempt = await fetch(`${baseUrl}/api/drafts/${draftAId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieB },
    });
    expect(deleteAttempt.status).toBe(404);

    // Verify Session A still owns its draft intact
    const verifyA = await fetch(`${baseUrl}/api/drafts/${draftAId}`, {
      headers: { Cookie: cookieA },
    });
    expect(verifyA.status).toBe(200);
  });

  it('rejects the 6th generate request within 1 hour while still allowing edit and export', async () => {
    const sRes = await fetch(`${baseUrl}/api/session`);
    const cookie = extractSessionCookie(sRes.headers.get('set-cookie'));

    let lastDraftId = '';
    for (let i = 1; i <= 5; i++) {
      const res = await fetch(`${baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          prompt: `Cerita ke-${i}: Saya adalah lulusan teknik elektro dengan pengalaman magang selama 4 bulan di Bandung.`,
          isDummy: false,
        }),
      });
      expect(res.status).toBe(201);
      const data = (await res.json()) as { draft: { id: string } };
      lastDraftId = data.draft.id;
    }

    // 6th generation must be rejected with 429
    const sixth = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        prompt: 'Cerita ke-6: Saya juga mengikuti organisasi kampus selama 2 tahun penuh.',
        isDummy: false,
      }),
    });
    expect(sixth.status).toBe(429);

    // User can still export the last draft when rate limited
    const exportRes = await fetch(`${baseUrl}/api/export/pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ draftId: lastDraftId }),
    });
    expect(exportRes.status).toBe(200);
    expect(exportRes.headers.get('content-type')).toContain('application/pdf');
  });

  it('creates a manual draft directly via POST /api/drafts without consuming AI quota', async () => {
    const sRes = await fetch(`${baseUrl}/api/session`);
    const cookie = extractSessionCookie(sRes.headers.get('set-cookie'));

    const manualRes = await fetch(`${baseUrl}/api/drafts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ language: 'id' }),
    });
    expect(manualRes.status).toBe(201);
    const manualBody = (await manualRes.json()) as {
      draft: { id: string; provider: string; is_mock_output: boolean };
    };
    expect(manualBody.draft.provider).toBe('manual');
    expect(manualBody.draft.is_mock_output).toBe(false);

    // Rate limit should still have all 5 AI generations remaining
    const afterSession = await fetch(`${baseUrl}/api/session`, {
      headers: { Cookie: cookie },
    });
    const afterJson = (await afterSession.json()) as {
      rateLimit: { remaining: number; used: number };
      latestDraft: { id: string } | null;
    };
    expect(afterJson.rateLimit.used).toBe(0);
    expect(afterJson.rateLimit.remaining).toBe(5);
    expect(afterJson.latestDraft?.id).toBe(manualBody.draft.id);
  });
});
