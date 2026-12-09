import path from 'node:path';
import { SqliteDraftRepository } from './sqliteRepository';
import { SupabaseDraftRepository } from './supabaseRepository';
import type { DraftRepository } from './types';

let cachedRepository: DraftRepository | null = null;
let cachedBackendName: 'supabase' | 'sqlite' = 'sqlite';

function normalizeSupabaseProjectUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    // Reject Supabase dashboard URLs (e.g. https://supabase.com/dashboard/project/...)
    if (parsed.hostname === 'supabase.com' || parsed.hostname.endsWith('.supabase.com')) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function createSqliteFallbackRepository(): SqliteDraftRepository {
  const dbPath =
    process.env.DATABASE_PATH?.trim() ||
    path.resolve(process.cwd(), 'data', 'cv_generator.sqlite');
  return new SqliteDraftRepository(dbPath);
}

export async function initializeDraftRepository(): Promise<DraftRepository> {
  if (cachedRepository) return cachedRepository;

  const rawSupabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (rawSupabaseUrl && supabaseServiceKey) {
    const normalizedUrl = normalizeSupabaseProjectUrl(rawSupabaseUrl);
    if (normalizedUrl) {
      const supabaseRepo = new SupabaseDraftRepository(normalizedUrl, supabaseServiceKey);
      try {
        await supabaseRepo.initialize();
        await supabaseRepo.purgeExpiredDrafts();
        cachedRepository = supabaseRepo;
        cachedBackendName = 'supabase';
        return cachedRepository;
      } catch (err) {
        console.info(
          '[Storage] Using local SQLite fallback:',
          err instanceof Error ? err.message : 'Supabase unavailable'
        );
      }
    } else {
      console.info(
        '[Storage] Invalid SUPABASE_URL format; using local SQLite.'
      );
    }
  }

  cachedRepository = createSqliteFallbackRepository();
  cachedBackendName = 'sqlite';
  return cachedRepository;
}

export function getDraftRepository(): DraftRepository {
  if (cachedRepository) return cachedRepository;

  const rawSupabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (rawSupabaseUrl && supabaseServiceKey) {
    const normalizedUrl = normalizeSupabaseProjectUrl(rawSupabaseUrl);
    if (normalizedUrl) {
      cachedRepository = new SupabaseDraftRepository(normalizedUrl, supabaseServiceKey);
      cachedBackendName = 'supabase';
      return cachedRepository;
    }
  }

  cachedRepository = createSqliteFallbackRepository();
  cachedBackendName = 'sqlite';
  return cachedRepository;
}

export function getActiveStorageBackend(): 'supabase' | 'sqlite' {
  return cachedBackendName;
}

export type { DraftRepository, CvDraftRecord, CreateDraftInput, GenerationEventRecord } from './types';
export { SqliteDraftRepository } from './sqliteRepository';
export { SupabaseDraftRepository } from './supabaseRepository';
