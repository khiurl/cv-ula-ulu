import type { CvData } from '../../src/shared/cvSchema';

export type AiProviderName = 'mock' | 'gemini' | 'groq';

export interface AiProvider {
  readonly name: AiProviderName;
  generateCv(rawPrompt: string): Promise<CvData>;
}

export interface GenerateCvResult {
  cvData: CvData;
  provider: AiProviderName;
  isMockOutput: boolean;
  fallbackUsed: boolean;
  notice?: string;
}
