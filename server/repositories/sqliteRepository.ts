import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { normalizeAndValidateCvData, type CvData } from '../../src/shared/cvSchema';
import type {
  CreateDraftInput,
  CvDraftRecord,
  DraftRepository,
  GenerationEventRecord,
} from './types';

interface SqliteDraftRow {
  id: string;
  session_token_hash: string;
  raw_prompt: string;
  structured_data: string;
  is_dummy: number;
  provider: string;
  is_mock_output: number;
  created_at: string;
  updated_at: string;
  expires_at: string;
}

const DEFAULT_TTL_DAYS = 30;

export class SqliteDraftRepository implements DraftRepository {
  private db: DatabaseSync;

  constructor(dbPath: string) {
    if (dbPath !== ':memory:') {
      const resolved = path.resolve(dbPath);
      fs.mkdirSync(path.dirname(resolved), { recursive: true });
      this.db = new DatabaseSync(resolved);
    } else {
      this.db = new DatabaseSync(':memory:');
    }
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS cv_drafts (
        id TEXT PRIMARY KEY,
        session_token_hash TEXT NOT NULL,
        raw_prompt TEXT NOT NULL,
        structured_data TEXT NOT NULL,
        is_dummy INTEGER NOT NULL DEFAULT 0,
        provider TEXT NOT NULL DEFAULT 'mock',
        is_mock_output INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        expires_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_cv_drafts_session_updated
        ON cv_drafts (session_token_hash, updated_at DESC);

      CREATE INDEX IF NOT EXISTS idx_cv_drafts_expires_at
        ON cv_drafts (expires_at);

      CREATE TABLE IF NOT EXISTS generation_events (
        id TEXT PRIMARY KEY,
        session_token_hash TEXT NOT NULL,
        created_at TEXT NOT NULL,
        provider TEXT NOT NULL,
        status TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_generation_events_session_created
        ON generation_events (session_token_hash, created_at DESC);
    `);
  }

  private mapRow(row: SqliteDraftRow): CvDraftRecord {
    let parsedData: unknown;
    try {
      parsedData = JSON.parse(row.structured_data);
    } catch {
      parsedData = {};
    }
    const normalized = normalizeAndValidateCvData(parsedData);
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

    return {
      id: row.id,
      session_token_hash: row.session_token_hash,
      raw_prompt: row.raw_prompt,
      structured_data,
      is_dummy: row.is_dummy === 1,
      provider: row.provider,
      is_mock_output: row.is_mock_output === 1,
      created_at: row.created_at,
      updated_at: row.updated_at,
      expires_at: row.expires_at,
    };
  }

  async createDraft(input: CreateDraftInput): Promise<CvDraftRecord> {
    const id = input.id || crypto.randomUUID();
    const now = new Date();
    const ttlDays = input.ttlDays ?? DEFAULT_TTL_DAYS;
    const expires = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000);

    const createdAt = now.toISOString();
    const updatedAt = createdAt;
    const expiresAt = expires.toISOString();

    const stmt = this.db.prepare(`
      INSERT INTO cv_drafts (
        id, session_token_hash, raw_prompt, structured_data,
        is_dummy, provider, is_mock_output, created_at, updated_at, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      input.session_token_hash,
      input.raw_prompt,
      JSON.stringify(input.structured_data),
      input.is_dummy ? 1 : 0,
      input.provider,
      input.is_mock_output ? 1 : 0,
      createdAt,
      updatedAt,
      expiresAt
    );

    return {
      id,
      session_token_hash: input.session_token_hash,
      raw_prompt: input.raw_prompt,
      structured_data: input.structured_data,
      is_dummy: input.is_dummy,
      provider: input.provider,
      is_mock_output: input.is_mock_output,
      created_at: createdAt,
      updated_at: updatedAt,
      expires_at: expiresAt,
    };
  }

  async getLatestDraftBySession(sessionTokenHash: string): Promise<CvDraftRecord | null> {
    const nowIso = new Date().toISOString();
    const stmt = this.db.prepare(`
      SELECT * FROM cv_drafts
      WHERE session_token_hash = ? AND expires_at > ?
      ORDER BY is_dummy ASC, updated_at DESC
      LIMIT 1
    `);
    const row = stmt.get(sessionTokenHash, nowIso) as SqliteDraftRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  async listDraftsBySession(sessionTokenHash: string): Promise<CvDraftRecord[]> {
    const nowIso = new Date().toISOString();
    const stmt = this.db.prepare(`
      SELECT * FROM cv_drafts
      WHERE session_token_hash = ? AND expires_at > ?
      ORDER BY updated_at DESC
      LIMIT 10
    `);
    const rows = stmt.all(sessionTokenHash, nowIso) as unknown as SqliteDraftRow[];
    return rows.map((r) => this.mapRow(r));
  }

  async getDraftByIdForSession(
    id: string,
    sessionTokenHash: string
  ): Promise<CvDraftRecord | null> {
    const nowIso = new Date().toISOString();
    const stmt = this.db.prepare(`
      SELECT * FROM cv_drafts
      WHERE id = ? AND session_token_hash = ? AND expires_at > ?
      LIMIT 1
    `);
    const row = stmt.get(id, sessionTokenHash, nowIso) as SqliteDraftRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  async updateDraftForSession(
    id: string,
    sessionTokenHash: string,
    structuredData: CvData
  ): Promise<CvDraftRecord | null> {
    const now = new Date();
    const nowIso = now.toISOString();
    const newExpiresIso = new Date(
      now.getTime() + DEFAULT_TTL_DAYS * 24 * 60 * 60 * 1000
    ).toISOString();

    const updateStmt = this.db.prepare(`
      UPDATE cv_drafts
      SET structured_data = ?, updated_at = ?, expires_at = ?
      WHERE id = ? AND session_token_hash = ? AND expires_at > ?
    `);

    const info = updateStmt.run(
      JSON.stringify(structuredData),
      nowIso,
      newExpiresIso,
      id,
      sessionTokenHash,
      nowIso
    );

    if (info.changes === 0) {
      return null;
    }

    return this.getDraftByIdForSession(id, sessionTokenHash);
  }

  async deleteDraftForSession(id: string, sessionTokenHash: string): Promise<boolean> {
    const stmt = this.db.prepare(`
      DELETE FROM cv_drafts
      WHERE id = ? AND session_token_hash = ?
    `);
    const info = stmt.run(id, sessionTokenHash);
    return Number(info.changes) > 0;
  }

  async purgeExpiredDrafts(): Promise<number> {
    const nowIso = new Date().toISOString();
    const stmt = this.db.prepare(`
      DELETE FROM cv_drafts WHERE expires_at <= ?
    `);
    const info = stmt.run(nowIso);
    return Number(info.changes);
  }

  async recordGenerationEvent(
    sessionTokenHash: string,
    provider: string,
    status: string
  ): Promise<GenerationEventRecord> {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO generation_events (id, session_token_hash, created_at, provider, status)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(id, sessionTokenHash, createdAt, provider, status);
    return {
      id,
      session_token_hash: sessionTokenHash,
      created_at: createdAt,
      provider,
      status,
    };
  }

  async countRecentGenerations(
    sessionTokenHash: string,
    windowMs: number,
    providers?: string[]
  ): Promise<{ count: number; oldestEventAt: string | null }> {
    const cutoffIso = new Date(Date.now() - windowMs).toISOString();
    if (providers && providers.length > 0) {
      const placeholders = providers.map(() => '?').join(', ');
      const stmt = this.db.prepare(`
        SELECT COUNT(*) as cnt, MIN(created_at) as oldest
        FROM generation_events
        WHERE session_token_hash = ?
          AND created_at >= ?
          AND status != 'rate_limited'
          AND status != 'error'
          AND provider IN (${placeholders})
      `);
      const row = stmt.get(sessionTokenHash, cutoffIso, ...providers) as {
        cnt: number;
        oldest: string | null;
      };
      return {
        count: Number(row?.cnt ?? 0),
        oldestEventAt: row?.oldest ?? null,
      };
    }

    const stmt = this.db.prepare(`
      SELECT COUNT(*) as cnt, MIN(created_at) as oldest
      FROM generation_events
      WHERE session_token_hash = ?
        AND created_at >= ?
        AND status != 'rate_limited'
        AND status != 'error'
    `);
    const row = stmt.get(sessionTokenHash, cutoffIso) as {
      cnt: number;
      oldest: string | null;
    };
    return {
      count: Number(row?.cnt ?? 0),
      oldestEventAt: row?.oldest ?? null,
    };
  }
}
