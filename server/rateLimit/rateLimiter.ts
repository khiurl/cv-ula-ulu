import type { DraftRepository } from '../repositories/types';

export const RATE_LIMIT_MAX_PER_HOUR = 5;
export const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

export interface RateLimitStatus {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
  resetAt: string | null;
}

export async function checkRateLimit(
  repo: DraftRepository,
  sessionTokenHash: string,
  providerType: 'ai' | 'mock',
  limit: number = RATE_LIMIT_MAX_PER_HOUR,
  windowMs: number = RATE_LIMIT_WINDOW_MS
): Promise<RateLimitStatus> {
  // Distinguish real AI provider events vs mock mode events
  const providers = providerType === 'mock' ? ['mock'] : ['gemini', 'groq'];
  const { count, oldestEventAt } = await repo.countRecentGenerations(
    sessionTokenHash,
    windowMs,
    providers
  );

  const remaining = Math.max(0, limit - count);
  const allowed = count < limit;
  const resetAt = oldestEventAt
    ? new Date(new Date(oldestEventAt).getTime() + windowMs).toISOString()
    : null;

  return {
    allowed,
    used: count,
    limit,
    remaining,
    resetAt,
  };
}
