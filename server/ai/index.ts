import { MockCvProvider } from './mock/mockGenerator';
import { GeminiCvProvider } from './providers/geminiProvider';
import { GroqCvProvider } from './providers/groqProvider';
import type { AiProvider, AiProviderName, GenerateCvResult } from './types';

function isUsableApiKey(val: string | undefined): val is string {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (/^MY_/i.test(trimmed)) return false;
  return true;
}

export function resolveConfiguredProviderName(): AiProviderName {
  const configured = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (configured === 'mock' || configured === 'gemini' || configured === 'groq') {
    return configured;
  }
  if (isUsableApiKey(process.env.GEMINI_API_KEY)) return 'gemini';
  if (isUsableApiKey(process.env.GROQ_API_KEY)) return 'groq';
  return 'mock';
}

export function createAiProvider(providerName: AiProviderName = resolveConfiguredProviderName()): AiProvider {
  const rawModel = process.env.AI_MODEL?.trim();

  if (providerName === 'gemini') {
    const key = process.env.GEMINI_API_KEY?.trim() || '';
    if (!isUsableApiKey(key)) {
      throw new Error('GEMINI_API_KEY belum dikonfigurasi.');
    }
    const geminiModel = rawModel && /^gemini-/i.test(rawModel) ? rawModel : undefined;
    return new GeminiCvProvider(key, geminiModel);
  }

  if (providerName === 'groq') {
    const key = process.env.GROQ_API_KEY?.trim() || '';
    if (!isUsableApiKey(key)) {
      throw new Error('GROQ_API_KEY belum dikonfigurasi.');
    }
    const groqModel = rawModel && !/^gemini-/i.test(rawModel) ? rawModel : undefined;
    return new GroqCvProvider(key, groqModel);
  }

  return new MockCvProvider();
}

export function isMockFallbackEnabled(): boolean {
  const val = process.env.ALLOW_MOCK_FALLBACK?.trim().toLowerCase();
  return val !== 'false';
}

export async function generateStructuredCvWithProvider(
  rawPrompt: string,
  forceProvider?: AiProviderName
): Promise<GenerateCvResult> {
  const requestedName = forceProvider ?? resolveConfiguredProviderName();
  const mockProvider = new MockCvProvider();

  if (requestedName === 'mock') {
    const cvData = await mockProvider.generateCv(rawPrompt);
    return {
      cvData,
      provider: 'mock',
      isMockOutput: true,
      fallbackUsed: false,
      notice:
        'Mode Demo aktif (tanpa API Key AI). Hasil ini menggunakan generator lokal deterministik — silakan sunting langsung di editor.',
    };
  }

  try {
    const provider = createAiProvider(requestedName);
    const cvData = await provider.generateCv(rawPrompt);
    return {
      cvData,
      provider: requestedName,
      isMockOutput: false,
      fallbackUsed: false,
    };
  } catch (err) {
    // If Groq failed (e.g. 401/expired key) and Gemini key is available, try Gemini before failing
    if (requestedName === 'groq' && isUsableApiKey(process.env.GEMINI_API_KEY)) {
      try {
        const gemini = createAiProvider('gemini');
        const cvData = await gemini.generateCv(rawPrompt);
        return {
          cvData,
          provider: 'gemini',
          isMockOutput: false,
          fallbackUsed: false,
        };
      } catch {
        // Fall through to normal fallback/error handling
      }
    }

    if (!isMockFallbackEnabled()) {
      throw err;
    }
    const cvData = await mockProvider.generateCv(rawPrompt);
    const reason =
      err instanceof Error ? err.message : 'Provider AI tidak dapat dijangkau.';
    return {
      cvData,
      provider: 'mock',
      isMockOutput: true,
      fallbackUsed: true,
      notice: `Provider AI (${requestedName}) tidak tersedia (${reason}). Sistem beralih ke Mode Demo lokal agar kamu tetap dapat mencoba editor dan ekspor.`,
    };
  }
}

export type { AiProvider, AiProviderName, GenerateCvResult } from './types';
export { MockCvProvider } from './mock/mockGenerator';
export { GeminiCvProvider } from './providers/geminiProvider';
export { GroqCvProvider } from './providers/groqProvider';
