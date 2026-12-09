import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { normalizeAndValidateCvData, type CvData } from '../../src/shared/cvSchema';
import type {
  CreateDraftInput,
  CvDraftRecord,
  DraftRepository,
  GenerationEventRecord,
} from './types';

const DEFAULT_TTL_DAYS = 30;
const TTL_MS = DEFAULT_TTL_DAYS * 24 * 60 * 60 * 1000;

export class SupabaseDraftRepository implements DraftRepository {
  private client: SupabaseClient;
  private hasExpiresAt = true;
  private hasProviderCols = true;
  private hasGenerationEvents = true;
  private localRateEvents: GenerationEventRecord[] = [];

  constructor(supabaseUrl: string, serviceRoleKey: string) {
    this.client = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  /**
   * Probes Supabase schema capabilities so pre-existing minimal cv_drafts tables
   * work seamlessly even before ALTER TABLE migrations are applied.
   */
  async initialize(): Promise<void> {
    // 1. Verify core cv_drafts table exists
    const coreCheck = await this.client.from('cv_drafts').select('id').limit(1);
    if (coreCheck.error) {
      throw new Error(`Supabase cv_drafts table unavailable: ${coreCheck.error.message}`);
    }

    // 2. Probe optional expires_at column
    const expiresCheck = await this.client.from('cv_drafts').select('expires_at').limit(1);
    if (expiresCheck.error) {
      this.hasExpiresAt = false;
    }

    // 3. Probe optional provider / is_mock_output columns
    const providerCheck = await this.client
      .from('cv_drafts')
      .select('provider, is_mock_output')
      .limit(1);
    if (providerCheck.error) {
      this.hasProviderCols = false;
    }

    // 4. Probe optional generation_events table
    const eventsCheck = await this.client.from('generation_events').select('id').limit(1);
    if (eventsCheck.error) {
      this.hasGenerationEvents = false;
    }
  }

  private mapRow(row: Record<string, unknown>): CvDraftRecord {
    const normalized = normalizeAndValidateCvData(row.structured_data);
    const structured_data: CvData = normalized.success
      ? normalized.data
      : {
          language: 'id',
          personalInfo: {
            fullName: '',
            email: '',
            phone: '',
            address: '',
            linkedin: '',
            portfolio: '',
          },
          summary: '',
          experience: [],
          education: [],
          projects: [],
          organizations: [],
          skills: [],
          certifications: [],
        };

    const createdAt = row.created_at ? String(row.created_at) : new Date().toISOString();
    const updatedAt = row.updated_at ? String(row.updated_at) : createdAt;
    const computedExpiry = new Date(new Date(updatedAt).getTime() + TTL_MS).toISOString();

    return {
      id: String(row.id),
      session_token_hash: String(row.session_token_hash),
      raw_prompt: String(row.raw_prompt ?? ''),
      structured_data,
      is_dummy: Boolean(row.is_dummy),
      provider: row.provider ? String(row.provider) : 'mock',
      is_mock_output: Boolean(row.is_mock_output),
      created_at: createdAt,
      updated_at: updatedAt,
      expires_at: row.expires_at ? String(row.expires_at) : computedExpiry,
    };
  }

  private isExpired(record: CvDraftRecord): boolean {
    return new Date(record.expires_at).getTime() <= Date.now();
  }

  async createDraft(input: CreateDraftInput): Promise<CvDraftRecord> {
    const id = input.id || crypto.randomUUID();
    const now = new Date();
    const ttlDays = input.ttlDays ?? DEFAULT_TTL_DAYS;
    const expires = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000);

    const payload: Record<string, unknown> = {
      id,
      session_token_hash: input.session_token_hash,
      raw_prompt: input.raw_prompt,
      structured_data: input.structured_data,
      is_dummy: input.is_dummy,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    };

    if (this.hasProviderCols) {
      payload.provider = input.provider;
      payload.is_mock_output = input.is_mock_output;
    }

    if (this.hasExpiresAt) {
      payload.expires_at = expires.toISOString();
    }

    const { data, error } = await this.client
      .from('cv_drafts')
      .insert(payload)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Database error while creating draft: ${error?.message ?? 'unknown'}`);
    }
    return this.mapRow(data);
  }

  async getLatestDraftBySession(sessionTokenHash: string): Promise<CvDraftRecord | null> {
    const nowIso = new Date().toISOString();
    let query = this.client
      .from('cv_drafts')
      .select('*')
      .eq('session_token_hash', sessionTokenHash);

    if (this.hasExpiresAt) {
      query = query.gt('expires_at', nowIso);
    }

    const { data, error } = await query
      .order('is_dummy', { ascending: true })
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(`Database error while loading draft: ${error.message}`);
    }
    if (!data) return null;
    const mapped = this.mapRow(data);
    return this.isExpired(mapped) ? null : mapped;
  }

  async listDraftsBySession(sessionTokenHash: string): Promise<CvDraftRecord[]> {
    const nowIso = new Date().toISOString();
    let query = this.client
      .from('cv_drafts')
      .select('*')
      .eq('session_token_hash', sessionTokenHash);

    if (this.hasExpiresAt) {
      query = query.gt('expires_at', nowIso);
    }

    const { data, error } = await query
      .order('updated_at', { ascending: false })
      .limit(10);

    if (error) {
      throw new Error(`Database error while listing drafts: ${error.message}`);
    }
    return (data ?? []).map((r) => this.mapRow(r)).filter((r) => !this.isExpired(r));
  }

  async getDraftByIdForSession(
    id: string,
    sessionTokenHash: string
  ): Promise<CvDraftRecord | null> {
    const nowIso = new Date().toISOString();
    let query = this.client
      .from('cv_drafts')
      .select('*')
      .eq('id', id)
      .eq('session_token_hash', sessionTokenHash);

    if (this.hasExpiresAt) {
      query = query.gt('expires_at', nowIso);
    }

    const { data, error } = await query.maybeSingle();

    if (error) {
      throw new Error(`Database error while fetching draft: ${error.message}`);
    }
    if (!data) return null;
    const mapped = this.mapRow(data);
    return this.isExpired(mapped) ? null : mapped;
  }

  async updateDraftForSession(
    id: string,
    sessionTokenHash: string,
    structuredData: CvData
  ): Promise<CvDraftRecord | null> {
    const now = new Date();
    const nowIso = now.toISOString();
    const newExpiresIso = new Date(now.getTime() + TTL_MS).toISOString();

    const updatePayload: Record<string, unknown> = {
      structured_data: structuredData,
      updated_at: nowIso,
    };
    if (this.hasExpiresAt) {
      updatePayload.expires_at = newExpiresIso;
    }

    let query = this.client
      .from('cv_drafts')
      .update(updatePayload)
      .eq('id', id)
      .eq('session_token_hash', sessionTokenHash);

    if (this.hasExpiresAt) {
      query = query.gt('expires_at', nowIso);
    }

    const { data, error } = await query.select().maybeSingle();

    if (error) {
      throw new Error(`Database error while updating draft: ${error.message}`);
    }
    return data ? this.mapRow(data) : null;
  }

  async deleteDraftForSession(id: string, sessionTokenHash: string): Promise<boolean> {
    const { data, error } = await this.client
      .from('cv_drafts')
      .delete()
      .eq('id', id)
      .eq('session_token_hash', sessionTokenHash)
      .select('id');

    if (error) {
      throw new Error(`Database error while deleting draft: ${error.message}`);
    }
    return Boolean(data && data.length > 0);
  }

  async purgeExpiredDrafts(): Promise<number> {
    if (this.hasExpiresAt) {
      const nowIso = new Date().toISOString();
      const { data, error } = await this.client
        .from('cv_drafts')
        .delete()
        .lte('expires_at', nowIso)
        .select('id');

      if (error) {
        throw new Error(`Database error while purging expired drafts: ${error.message}`);
      }
      return data?.length ?? 0;
    }

    // Fallback cleanup using updated_at when expires_at column is not yet present
    const cutoffIso = new Date(Date.now() - TTL_MS).toISOString();
    const { data, error } = await this.client
      .from('cv_drafts')
      .delete()
      .lte('updated_at', cutoffIso)
      .select('id');

    if (error) {
      throw new Error(`Database error while purging expired drafts: ${error.message}`);
    }
    return data?.length ?? 0;
  }

  async recordGenerationEvent(
    sessionTokenHash: string,
    provider: string,
    status: string
  ): Promise<GenerationEventRecord> {
    const event: GenerationEventRecord = {
      id: crypto.randomUUID(),
      session_token_hash: sessionTokenHash,
      created_at: new Date().toISOString(),
      provider,
      status,
    };

    if (!this.hasGenerationEvents) {
      this.localRateEvents.push(event);
      return event;
    }

    const { data, error } = await this.client
      .from('generation_events')
      .insert(event)
      .select()
      .single();

    if (error || !data) {
      this.localRateEvents.push(event);
      return event;
    }
    return data as GenerationEventRecord;
  }

  async countRecentGenerations(
    sessionTokenHash: string,
    windowMs: number,
    providers?: string[]
  ): Promise<{ count: number; oldestEventAt: string | null }> {
    const cutoffMs = Date.now() - windowMs;
    const cutoffIso = new Date(cutoffMs).toISOString();

    if (!this.hasGenerationEvents) {
      const matching = this.localRateEvents
        .filter(
          (e) =>
            e.session_token_hash === sessionTokenHash &&
            new Date(e.created_at).getTime() >= cutoffMs &&
            e.status !== 'rate_limited' &&
            e.status !== 'error' &&
            (!providers || providers.length === 0 || providers.includes(e.provider))
        )
        .sort((a, b) => a.created_at.localeCompare(b.created_at));

      return {
        count: matching.length,
        oldestEventAt: matching[0]?.created_at ?? null,
      };
    }

    let query = this.client
      .from('generation_events')
      .select('created_at', { count: 'exact' })
      .eq('session_token_hash', sessionTokenHash)
      .gte('created_at', cutoffIso)
      .not('status', 'in', '("rate_limited","error")')
      .order('created_at', { ascending: true });

    if (providers && providers.length > 0) {
      query = query.in('provider', providers);
    }

    const { data, count, error } = await query;
    if (error) {
      throw new Error(`Database error while checking rate limit: ${error.message}`);
    }

    return {
      count: count ?? data?.length ?? 0,
      oldestEventAt: data && data.length > 0 ? String(data[0].created_at) : null,
    };
  }
}
