import type { CvData } from '../shared/cvSchema';

const COMMON_HEADERS: Record<string, string> = {
  Accept: 'application/json',
  'Content-Type': 'application/json',
  'X-Requested-With': 'NaskahCV',
};

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const raw = await res.text();
    if (raw && raw.trim()) {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed?.error) return parsed.error;
    }
  } catch {
    // ignore JSON parse failure on error body
  }
  return `${fallback} (HTTP ${res.status})`;
}

export async function exportCvFile(
  format: 'pdf' | 'docx',
  structuredData: CvData
): Promise<void> {
  const endpoint = format === 'pdf' ? '/api/export/pdf' : '/api/export/docx';
  const res = await fetch(endpoint, {
    method: 'POST',
    credentials: 'same-origin',
    headers: COMMON_HEADERS,
    body: JSON.stringify({ structured_data: structuredData }),
  });

  if (!res.ok) {
    throw new Error(
      await parseErrorMessage(
        res,
        `Ekspor ${format.toUpperCase()} gagal. Data CV kamu tetap aman di browser.`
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
