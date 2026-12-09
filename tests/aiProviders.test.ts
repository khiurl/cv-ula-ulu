import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  generateStructuredCvWithProvider,
  MockCvProvider,
  resolveConfiguredProviderName,
} from '../server/ai';
import { GroqCvProvider } from '../server/ai/providers/groqProvider';
import {
  SAMPLE_DUMMY_STORY_EN,
  SAMPLE_DUMMY_STORY_ID,
} from '../src/shared/cvSchema';

describe('Mock Generator & AI Provider Adapter', () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...origEnv };
    vi.restoreAllMocks();
  });

  it('runs deterministically without an API key for Indonesian and English stories', async () => {
    const mock = new MockCvProvider();
    const idResult = await mock.generateCv(SAMPLE_DUMMY_STORY_ID);
    expect(idResult.language).toBe('id');
    expect(idResult.personalInfo.fullName).toContain('Fiktif');
    expect(idResult.experience.length).toBeGreaterThan(0);

    const enResult = await mock.generateCv(SAMPLE_DUMMY_STORY_EN);
    expect(enResult.language).toBe('en');
    expect(enResult.personalInfo.fullName).toContain('Fictional');
    expect(enResult.skills).toContain('SQL');
  });

  it('defaults to mock provider when no API keys are configured', () => {
    delete process.env.AI_PROVIDER;
    delete process.env.GEMINI_API_KEY;
    delete process.env.GROQ_API_KEY;
    expect(resolveConfiguredProviderName()).toBe('mock');
  });

  it('parses and validates valid Groq provider JSON response via adapter', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  language: 'id',
                  personalInfo: {
                    fullName: 'Dewi Lestari',
                    email: 'dewi@example.com',
                    phone: '',
                    address: 'Surabaya',
                    linkedin: '',
                    portfolio: '',
                  },
                  summary: 'Analis keuangan dengan pengalaman 2 tahun.',
                  experience: [],
                  education: [],
                  projects: [],
                  organizations: [],
                  skills: ['Excel', 'Akuntansi'],
                  certifications: [],
                }),
              },
            },
          ],
        }),
        { status: 200 }
      )
    );

    const groq = new GroqCvProvider('test-key');
    const cv = await groq.generateCv('Nama saya Dewi Lestari, analis keuangan di Surabaya.');
    expect(cv.personalInfo.fullName).toBe('Dewi Lestari');
    expect(cv.skills).toEqual(['Excel', 'Akuntansi']);
  });

  it('rejects malformed AI JSON output from provider', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          choices: [{ message: { content: 'not valid json {' } }],
        }),
        { status: 200 }
      )
    );

    const groq = new GroqCvProvider('test-key');
    await expect(
      groq.generateCv('Saya punya pengalaman kerja di bidang pemasaran digital.')
    ).rejects.toThrow();
  });

  it('falls back to mock with explicit notice when provider fails and ALLOW_MOCK_FALLBACK=true', async () => {
    process.env.AI_PROVIDER = 'groq';
    process.env.GROQ_API_KEY = 'bad-key';
    process.env.ALLOW_MOCK_FALLBACK = 'true';

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('Unauthorized', { status: 401 })
    );

    const result = await generateStructuredCvWithProvider(
      'Saya lulusan akuntansi dengan pengalaman magang di kantor pajak selama 3 bulan.'
    );
    expect(result.isMockOutput).toBe(true);
    expect(result.fallbackUsed).toBe(true);
    expect(result.notice).toContain('Mode Demo');
  });

  it('throws error when provider fails and ALLOW_MOCK_FALLBACK=false', async () => {
    process.env.AI_PROVIDER = 'groq';
    process.env.GROQ_API_KEY = 'bad-key';
    delete process.env.GEMINI_API_KEY;
    process.env.ALLOW_MOCK_FALLBACK = 'false';

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('Unauthorized', { status: 401 })
    );

    await expect(
      generateStructuredCvWithProvider(
        'Saya lulusan akuntansi dengan pengalaman magang di kantor pajak selama 3 bulan.'
      )
    ).rejects.toThrow();
  });

  it('allows explicit Demo Mode via forceProvider="mock" even when ALLOW_MOCK_FALLBACK=false', async () => {
    process.env.AI_PROVIDER = 'groq';
    process.env.GROQ_API_KEY = 'bad-key';
    process.env.ALLOW_MOCK_FALLBACK = 'false';

    const result = await generateStructuredCvWithProvider(
      'Saya lulusan akuntansi dengan pengalaman magang di kantor pajak selama 3 bulan.',
      'mock'
    );
    expect(result.provider).toBe('mock');
    expect(result.isMockOutput).toBe(true);
    expect(result.fallbackUsed).toBe(false);
    expect(result.notice).toContain('Mode Demo');
  });

  it('parses labeled guided form prompts deterministically in MockCvProvider', async () => {
    const mock = new MockCvProvider();
    const result = await mock.generateCv(
      'Bahasa CV: Bahasa Indonesia\n\nNama Lengkap: Budi Santoso\n\nPosisi yang Dilamar: Backend Developer\n\nKontak & Domisili: budi@example.com · 081200001111\n\nPendidikan Terakhir: S1 Informatika UGM\n\nPengalaman / Proyek / Organisasi:\n- Magang REST API Node.js\n\nKeterampilan: Node.js, SQL'
    );
    expect(result.personalInfo.fullName).toBe('Budi Santoso');
    expect(result.personalInfo.email).toBe('budi@example.com');
    expect(result.skills).toEqual(['Node.js', 'SQL']);
    expect(result.experience[0]?.description).toEqual(['Magang REST API Node.js']);
  });
});
