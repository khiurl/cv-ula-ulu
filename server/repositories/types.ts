import type { CvData } from '../../src/shared/cvSchema';

export interface CvDraftRecord {
  id: string;
  session_token_hash: string;
  raw_prompt: string;
  structured_data: CvData;
  is_dummy: boolean;
  provider: string;
  is_mock_output: boolean;
  created_at: string;
  updated_at: string;
  expires_at: string;
}

export interface CreateDraftInput {
  id?: string;
  session_token_hash: string;
  raw_prompt: string;
  structured_data: CvData;
  is_dummy: boolean;
  provider: string;
  is_mock_output: boolean;
  ttlDays?: number;
}

export interface GenerationEventRecord {
  id: string;
  session_token_hash: string;
  created_at: string;
  provider: string;
  status: string;
}

export interface DraftRepository {
  createDraft(input: CreateDraftInput): Promise<CvDraftRecord>;
  getLatestDraftBySession(sessionTokenHash: string): Promise<CvDraftRecord | null>;
  listDraftsBySession(sessionTokenHash: string): Promise<CvDraftRecord[]>;
  getDraftByIdForSession(id: string, sessionTokenHash: string): Promise<CvDraftRecord | null>;
  updateDraftForSession(
    id: string,
    sessionTokenHash: string,
    structuredData: CvData
  ): Promise<CvDraftRecord | null>;
  deleteDraftForSession(id: string, sessionTokenHash: string): Promise<boolean>;
  purgeExpiredDrafts(): Promise<number>;
  recordGenerationEvent(
    sessionTokenHash: string,
    provider: string,
    status: string
  ): Promise<GenerationEventRecord>;
  countRecentGenerations(
    sessionTokenHash: string,
    windowMs: number,
    providers?: string[]
  ): Promise<{ count: number; oldestEventAt: string | null }>;
}
