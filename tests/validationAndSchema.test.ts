import { describe, expect, it } from 'vitest';
import {
  evaluateAtsReadability,
  evaluateCvCompleteness,
} from '../src/shared/cvInsights';
import {
  buildPromptFromGuidedInput,
  CvDataSchema,
  EMPTY_GUIDED_CV_INPUT,
  guidedInputToInitialCvData,
  MAX_STORY_LENGTH,
  MIN_STORY_LENGTH,
  normalizeAndValidateCvData,
  SAMPLE_GUIDED_INPUT_ID,
  sanitizeCvFilename,
  sanitizeExternalUrl,
  validateGuidedInput,
  validateStoryPrompt,
} from '../src/shared/cvSchema';
import { CV_TEMPLATES } from '../src/shared/cvTemplates';

describe('Story & Guided Input Validation', () => {
  it('rejects empty and whitespace-only input', () => {
    expect(validateStoryPrompt('').valid).toBe(false);
    expect(validateStoryPrompt('     \n\t   ').valid).toBe(false);
  });

  it('rejects input shorter than 30 characters after trim', () => {
    const short29 = 'a'.repeat(MIN_STORY_LENGTH - 1);
    const res = validateStoryPrompt(`   ${short29}   `);
    expect(res.valid).toBe(false);
    expect(res.error).toContain('30');
  });

  it('accepts input of exactly 30 characters', () => {
    const exact30 = 'a'.repeat(MIN_STORY_LENGTH);
    const res = validateStoryPrompt(exact30);
    expect(res.valid).toBe(true);
    expect(res.length).toBe(30);
  });

  it('accepts input of exactly 4,000 characters', () => {
    const exact4000 = 'a'.repeat(MAX_STORY_LENGTH);
    const res = validateStoryPrompt(exact4000);
    expect(res.valid).toBe(true);
    expect(res.length).toBe(4000);
  });

  it('rejects input longer than 4,000 characters', () => {
    const over4000 = 'a'.repeat(MAX_STORY_LENGTH + 1);
    const res = validateStoryPrompt(over4000);
    expect(res.valid).toBe(false);
  });

  it('validates and converts GuidedCvInput cleanly', () => {
    expect(validateGuidedInput({ ...EMPTY_GUIDED_CV_INPUT, fullName: 'Budi' }).valid).toBe(false);
    expect(validateGuidedInput(SAMPLE_GUIDED_INPUT_ID).valid).toBe(true);
    const prompt = buildPromptFromGuidedInput(SAMPLE_GUIDED_INPUT_ID);
    expect(prompt).toContain('Nama Lengkap: Raka Pratama');
    const cv = guidedInputToInitialCvData(SAMPLE_GUIDED_INPUT_ID);
    expect(cv.personalInfo.fullName).toContain('Raka Pratama');
  });
});

describe('Curated CV Templates & Insights', () => {
  it('ensures every built-in CV template satisfies CvDataSchema', () => {
    expect(CV_TEMPLATES.length).toBeGreaterThanOrEqual(4);
    for (const tpl of CV_TEMPLATES) {
      const parsed = CvDataSchema.safeParse(tpl.data);
      expect(parsed.success).toBe(true);
      if (tpl.id !== 'blank') {
        const completeness = evaluateCvCompleteness(tpl.data);
        expect(completeness.filledCount).toBeGreaterThanOrEqual(4);
        const readability = evaluateAtsReadability(tpl.data);
        expect(readability.every((check) => check.passed)).toBe(true);
      }
    }
  });
});

describe('CV JSON Schema & Malformed Payload Handling', () => {
  it('validates a complete structured CV JSON payload', () => {
    const valid = {
      language: 'id',
      personalInfo: {
        fullName: 'Budi Santoso',
        email: 'budi@example.com',
        phone: '081234567890',
        address: 'Jakarta',
        linkedin: 'linkedin.com/in/budi',
        portfolio: '',
      },
      summary: 'Lulusan Teknik Informatika.',
      experience: [
        {
          company: 'PT Contoh',
          position: 'Engineer',
          location: 'Jakarta',
          startDate: '2023',
          endDate: '2024',
          description: ['Membangun API.'],
        },
      ],
      education: [],
      projects: [],
      organizations: [],
      skills: ['TypeScript', 'SQL'],
      certifications: [],
    };

    const parsed = CvDataSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
  });

  it('rejects malformed non-object or unrelated JSON payloads', () => {
    expect(normalizeAndValidateCvData(null).success).toBe(false);
    expect(normalizeAndValidateCvData('invalid').success).toBe(false);
    expect(normalizeAndValidateCvData([]).success).toBe(false);
    expect(normalizeAndValidateCvData({ foo: 'bar' }).success).toBe(false);
  });

  it('safely normalizes partial JSON without inventing missing facts', () => {
    const partial = {
      language: 'en',
      personalInfo: {
        fullName: 'Sari Dewi',
        email: null,
      },
      skills: ['Python', '', 123, 'SQL'],
    };

    const res = normalizeAndValidateCvData(partial);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.personalInfo.fullName).toBe('Sari Dewi');
      expect(res.data.personalInfo.email).toBe('');
      expect(res.data.skills).toEqual(['Python', 'SQL']);
      expect(res.data.experience).toEqual([]);
    }
  });
});

describe('Sanitization Helpers', () => {
  it('sanitizes CV export filenames against path traversal and special chars', () => {
    expect(sanitizeCvFilename('../../etc/passwd', 'pdf')).toBe('CV_etcpasswd.pdf');
    expect(sanitizeCvFilename('Raka Pratama!', 'docx')).toBe('CV_Raka_Pratama.docx');
    expect(sanitizeCvFilename('   ', 'pdf')).toBe('CV_ATS_Draft.pdf');
  });

  it('blocks unsafe javascript: and data: URLs', () => {
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeExternalUrl('linkedin.com/in/test')).toBe('https://linkedin.com/in/test');
  });
});
