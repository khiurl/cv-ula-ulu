import { normalizeAndValidateCvData, type CvData } from '../../../src/shared/cvSchema';
import {
  buildCvSystemInstruction,
  detectStoryLanguage,
  parseLlmJsonSafely,
} from '../prompts/cvPrompt';
import type { AiProvider } from '../types';

export class GroqCvProvider implements AiProvider {
  readonly name = 'groq' as const;
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model?: string) {
    if (!apiKey.trim()) {
      throw new Error('GROQ_API_KEY is missing.');
    }
    this.apiKey = apiKey.trim();
    this.model = model?.trim() || 'llama-3.3-70b-versatile';
  }

  async generateCv(rawPrompt: string): Promise<CvData> {
    const targetLanguage = detectStoryLanguage(rawPrompt);
    const systemInstruction = `${buildCvSystemInstruction(targetLanguage)}

Required JSON structure:
{
  "language": "${targetLanguage}",
  "personalInfo": { "fullName": "", "email": "", "phone": "", "address": "", "linkedin": "", "portfolio": "" },
  "summary": "",
  "experience": [{ "company": "", "position": "", "location": "", "startDate": "", "endDate": "", "description": [] }],
  "education": [{ "institution": "", "degree": "", "field": "", "location": "", "startDate": "", "endDate": "", "description": [] }],
  "projects": [{ "name": "", "role": "", "startDate": "", "endDate": "", "description": [], "technologies": [] }],
  "organizations": [{ "name": "", "role": "", "startDate": "", "endDate": "", "description": [] }],
  "skills": [],
  "certifications": [{ "name": "", "issuer": "", "date": "" }]
}`;

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: rawPrompt },
        ],
      }),
    });

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        throw new Error(
          `Kunci API Groq tidak valid atau ditolak (${res.status}). Periksa GROQ_API_KEY di Settings > Secrets, atau ubah AI_PROVIDER ke mock/gemini.`
        );
      }
      throw new Error(`Provider Groq mengembalikan error (${res.status}).`);
    }

    const rawBody = await res.text();
    let body: { choices?: Array<{ message?: { content?: string } }> };
    try {
      body = JSON.parse(rawBody) as { choices?: Array<{ message?: { content?: string } }> };
    } catch {
      throw new Error('Respons server Groq bukan JSON yang valid.');
    }

    const content = body.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new Error('Groq tidak mengembalikan konten JSON.');
    }

    const parsedJson = parseLlmJsonSafely(content);

    const validated = normalizeAndValidateCvData(parsedJson);
    if (!validated.success) {
      throw new Error(`Hasil AI gagal validasi skema: ${validated.error}`);
    }

    return validated.data;
  }
}
