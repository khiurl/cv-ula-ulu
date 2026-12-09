-- Migration 001: Initial schema for ATS-Friendly CV Generator (NaskahCV)
-- Idempotent migration safe to run repeatedly on Supabase PostgreSQL,
-- including upgrading pre-existing cv_drafts tables.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.cv_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token_hash TEXT NOT NULL,
  raw_prompt TEXT NOT NULL,
  structured_data JSONB NOT NULL,
  is_dummy BOOLEAN NOT NULL DEFAULT FALSE,
  provider TEXT NOT NULL DEFAULT 'mock',
  is_mock_output BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days')
);

-- Ensure columns exist if cv_drafts was created by an earlier schema version
ALTER TABLE public.cv_drafts
  ADD COLUMN IF NOT EXISTS is_dummy BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.cv_drafts
  ADD COLUMN IF NOT EXISTS provider TEXT NOT NULL DEFAULT 'mock';
ALTER TABLE public.cv_drafts
  ADD COLUMN IF NOT EXISTS is_mock_output BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.cv_drafts
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE public.cv_drafts
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE public.cv_drafts
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days');

CREATE INDEX IF NOT EXISTS idx_cv_drafts_session_updated
  ON public.cv_drafts (session_token_hash, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_cv_drafts_expires_at
  ON public.cv_drafts (expires_at);

CREATE TABLE IF NOT EXISTS public.generation_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  provider TEXT NOT NULL,
  status TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_generation_events_session_created
  ON public.generation_events (session_token_hash, created_at DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE public.cv_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generation_events ENABLE ROW LEVEL SECURITY;

-- Restrictive RLS policies:
-- Direct anonymous browser access is denied. Operations pass through the verified backend
-- or a transaction where app.session_token_hash is explicitly set from a verified HttpOnly token.
DROP POLICY IF EXISTS cv_drafts_session_isolation ON public.cv_drafts;
CREATE POLICY cv_drafts_session_isolation
  ON public.cv_drafts
  FOR ALL
  USING (
    session_token_hash = NULLIF(current_setting('app.session_token_hash', true), '')
  )
  WITH CHECK (
    session_token_hash = NULLIF(current_setting('app.session_token_hash', true), '')
  );

DROP POLICY IF EXISTS generation_events_session_isolation ON public.generation_events;
CREATE POLICY generation_events_session_isolation
  ON public.generation_events
  FOR ALL
  USING (
    session_token_hash = NULLIF(current_setting('app.session_token_hash', true), '')
  )
  WITH CHECK (
    session_token_hash = NULLIF(current_setting('app.session_token_hash', true), '')
  );
