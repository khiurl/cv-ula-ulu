import type { CvData } from '../shared/cvSchema';

export interface ClientDraft {
  id: string;
  raw_prompt: string;
  structured_data: CvData;
  is_dummy: boolean;
  provider: string;
  is_mock_output: boolean;
  created_at: string;
  updated_at: string;
  expires_at: string;
}

export interface RateLimitInfo {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
  resetAt: string | null;
}

export interface SessionBootstrapResponse {
  configuredProvider: 'mock' | 'gemini' | 'groq';
  rateLimit: RateLimitInfo;
  latestDraft: ClientDraft | null;
  drafts: ClientDraft[];
}

export interface GenerateCvResponse {
  draft: ClientDraft;
  provider: 'mock' | 'gemini' | 'groq';
  isMockOutput: boolean;
  fallbackUsed: boolean;
  notice?: string;
  rateLimit: RateLimitInfo;
}

const COMMON_HEADERS: Record<string, string> = {
  Accept: 'application/json',
  'Content-Type': 'application/json',
  'X-Requested-With': 'NaskahCV',
};

interface SafeJsonReadResult<T> {
  data: T | null;
  raw: string;
}

async function readJsonSafely<T>(res: Response): Promise<SafeJsonReadResult<T>> {
  const raw = await res.text();
  if (!raw || !raw.trim()) {
    return { data: null, raw: '' };
  }
  try {
    return { data: JSON.parse(raw) as T, raw };
  } catch {
    return { data: null, raw };
  }
}

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  const { data, raw } = await readJsonSafely<{ error?: string }>(res);
  if (data?.error) return data.error;
  const ct = res.headers.get('content-type') || 'unknown';
  const snippet = raw.replace(/\s+/g, ' ').trim().slice(0, 80);
  return `${fallback} (HTTP ${res.status}, ${ct}${snippet ? `: ${snippet}` : ''})`;
}

async function requireJsonResponse<T>(res: Response, fallback: string): Promise<T> {
  const { data, raw } = await readJsonSafely<T>(res);
  if (!data) {
    const ct = res.headers.get('content-type') || 'unknown';
    const snippet = raw.replace(/\s+/g, ' ').trim().slice(0, 100);
    throw new Error(
      `${fallback} (HTTP ${res.status}, tipe: ${ct}${res.redirected ? ', redirected' : ''}${
        snippet ? `, isi: ${snippet}` : ', isi kosong'
      })`
    );
  }
  return data;
}

export async function fetchSessionBootstrap(): Promise<SessionBootstrapResponse> {
  const res = await fetch('/api/session', {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json', 'X-Requested-With': 'NaskahCV' },
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Gagal memuat sesi dari server.'));
  }
  return requireJsonResponse<SessionBootstrapResponse>(
    res,
    'Respons sesi dari server bukan format JSON yang valid.'
  );
}

export async function generateCvFromStory(
  prompt: string,
  isDummy: boolean,
  useDemoMode = false
): Promise<GenerateCvResponse> {
  const res = await fetch('/api/generate', {
    method: 'POST',
    credentials: 'same-origin',
    headers: COMMON_HEADERS,
    body: JSON.stringify({ prompt, isDummy, useDemoMode }),
  });

  if (!res.ok) {
    const msg = await parseErrorMessage(res, 'Gagal memproses pembuatan CV.');
    const error = new Error(msg) as Error & { status?: number };
    error.status = res.status;
    throw error;
  }

  return requireJsonResponse<GenerateCvResponse>(
    res,
    'Respons hasil CV dari server bukan format JSON yang valid.'
  );
}

export async function createManualDraft(
  structuredData?: CvData,
  isDummy = false
): Promise<ClientDraft> {
  const res = await fetch('/api/drafts', {
    method: 'POST',
    credentials: 'same-origin',
    headers: COMMON_HEADERS,
    body: JSON.stringify({
      structured_data: structuredData,
      isDummy,
      language: structuredData?.language ?? 'id',
    }),
  });

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Gagal membuka editor CV langsung.'));
  }

  const data = await requireJsonResponse<{ draft: ClientDraft }>(
    res,
    'Respons pembuatan draft dari server bukan format JSON yang valid.'
  );
  return data.draft;
}

export async function updateDraftData(
  draftId: string,
  structuredData: CvData
): Promise<ClientDraft> {
  const res = await fetch(`/api/drafts/${encodeURIComponent(draftId)}`, {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: COMMON_HEADERS,
    body: JSON.stringify({ structured_data: structuredData }),
  });

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Gagal menyimpan perubahan draft.'));
  }

  const data = await requireJsonResponse<{ draft: ClientDraft }>(
    res,
    'Respons penyimpanan draft bukan format JSON yang valid.'
  );
  return data.draft;
}

export async function deleteDraftById(draftId: string): Promise<void> {
  const res = await fetch(`/api/drafts/${encodeURIComponent(draftId)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
    headers: { Accept: 'application/json', 'X-Requested-With': 'NaskahCV' },
  });

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Gagal menghapus draft.'));
  }
}

export async function exportCvFile(
  format: 'pdf' | 'docx',
  draftId: string,
  structuredData: CvData
): Promise<void> {
  const endpoint = format === 'pdf' ? '/api/export/pdf' : '/api/export/docx';
  const res = await fetch(endpoint, {
    method: 'POST',
    credentials: 'same-origin',
    headers: COMMON_HEADERS,
    body: JSON.stringify({ draftId, structured_data: structuredData }),
  });

  if (!res.ok) {
    throw new Error(
      await parseErrorMessage(
        res,
        `Ekspor ${format.toUpperCase()} gagal. Draft kamu tetap tersimpan.`
      )
    );
  }

  const blob = await res.blob();
  if (!blob || blob.size === 0) {
    throw new Error(`File ${format.toUpperCase()} kosong atau gagal dibuat.`);
  }

  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/i);
  const filename = match?.[1] || `CV_ATS_Draft.${format}`;

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
