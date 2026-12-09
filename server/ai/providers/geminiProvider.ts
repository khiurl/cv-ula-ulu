import { GoogleGenAI, Type } from '@google/genai';
import { normalizeAndValidateCvData, type CvData } from '../../../src/shared/cvSchema';
import {
  buildCvSystemInstruction,
  detectStoryLanguage,
  parseLlmJsonSafely,
} from '../prompts/cvPrompt';
import type { AiProvider } from '../types';

export class GeminiCvProvider implements AiProvider {
  readonly name = 'gemini' as const;
  private client: GoogleGenAI;
  private model: string;

  constructor(apiKey: string, model?: string) {
    if (!apiKey.trim()) {
      throw new Error('GEMINI_API_KEY is missing.');
    }
    this.client = new GoogleGenAI({
      apiKey: apiKey.trim(),
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    this.model = model?.trim() || 'gemini-4-hydrogen';
  }

  async generateCv(rawPrompt: string): Promise<CvData> {
    const targetLanguage = detectStoryLanguage(rawPrompt);
    const systemInstruction = buildCvSystemInstruction(targetLanguage);

    const response = await this.client.models.generateContent({
      model: this.model,
      contents: rawPrompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            language: { type: Type.STRING, description: 'Either "id" or "en"' },
            personalInfo: {
              type: Type.OBJECT,
              properties: {
                fullName: { type: Type.STRING },
                email: { type: Type.STRING },
                phone: { type: Type.STRING },
                address: { type: Type.STRING },
                linkedin: { type: Type.STRING },
                portfolio: { type: Type.STRING },
              },
            },
            summary: { type: Type.STRING },
            experience: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  company: { type: Type.STRING },
                  position: { type: Type.STRING },
                  location: { type: Type.STRING },
                  startDate: { type: Type.STRING },
                  endDate: { type: Type.STRING },
                  description: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
              },
            },
            education: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  institution: { type: Type.STRING },
                  degree: { type: Type.STRING },
                  field: { type: Type.STRING },
                  location: { type: Type.STRING },
                  startDate: { type: Type.STRING },
                  endDate: { type: Type.STRING },
                  description: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
              },
            },
            projects: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  role: { type: Type.STRING },
                  startDate: { type: Type.STRING },
                  endDate: { type: Type.STRING },
                  description: { type: Type.ARRAY, items: { type: Type.STRING } },
                  technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
              },
            },
            organizations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  role: { type: Type.STRING },
                  startDate: { type: Type.STRING },
                  endDate: { type: Type.STRING },
                  description: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
              },
            },
            skills: { type: Type.ARRAY, items: { type: Type.STRING } },
            certifications: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  issuer: { type: Type.STRING },
                  date: { type: Type.STRING },
                },
              },
            },
          },
        },
      },
    });

    const text = (response.text ?? '').trim();
    if (!text) {
      throw new Error('Model AI tidak mengembalikan respons JSON.');
    }

    const parsedJson = parseLlmJsonSafely(text);

    const validated = normalizeAndValidateCvData(parsedJson);
    if (!validated.success) {
      throw new Error(`Hasil AI gagal validasi skema: ${validated.error}`);
    }

    return validated.data;
  }
}
