import { z } from 'zod';

export const MIN_STORY_LENGTH = 30;
export const MAX_STORY_LENGTH = 4000;

export const PersonalInfoSchema = z.object({
  fullName: z.string().max(160).default(''),
  email: z.string().max(160).default(''),
  phone: z.string().max(60).default(''),
  address: z.string().max(240).default(''),
  linkedin: z.string().max(240).default(''),
  portfolio: z.string().max(240).default(''),
});

export const ExperienceItemSchema = z.object({
  company: z.string().max(180).default(''),
  position: z.string().max(180).default(''),
  location: z.string().max(140).default(''),
  startDate: z.string().max(60).default(''),
  endDate: z.string().max(60).default(''),
  description: z.array(z.string().max(600)).max(20).default([]),
});

export const EducationItemSchema = z.object({
  institution: z.string().max(180).default(''),
  degree: z.string().max(140).default(''),
  field: z.string().max(160).default(''),
  location: z.string().max(140).default(''),
  startDate: z.string().max(60).default(''),
  endDate: z.string().max(60).default(''),
  description: z.array(z.string().max(600)).max(15).default([]),
});

export const ProjectItemSchema = z.object({
  name: z.string().max(180).default(''),
  role: z.string().max(160).default(''),
  startDate: z.string().max(60).default(''),
  endDate: z.string().max(60).default(''),
  description: z.array(z.string().max(600)).max(15).default([]),
  technologies: z.array(z.string().max(80)).max(30).default([]),
});

export const OrganizationItemSchema = z.object({
  name: z.string().max(180).default(''),
  role: z.string().max(160).default(''),
  startDate: z.string().max(60).default(''),
  endDate: z.string().max(60).default(''),
  description: z.array(z.string().max(600)).max(15).default([]),
});

export const CertificationItemSchema = z.object({
  name: z.string().max(180).default(''),
  issuer: z.string().max(160).default(''),
  date: z.string().max(60).default(''),
});

export const CvDataSchema = z.object({
  language: z.enum(['id', 'en']).default('id'),
  personalInfo: PersonalInfoSchema.default({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    linkedin: '',
    portfolio: '',
  }),
  summary: z.string().max(2000).default(''),
  experience: z.array(ExperienceItemSchema).max(30).default([]),
  education: z.array(EducationItemSchema).max(20).default([]),
  projects: z.array(ProjectItemSchema).max(30).default([]),
  organizations: z.array(OrganizationItemSchema).max(20).default([]),
  skills: z.array(z.string().max(100)).max(80).default([]),
  certifications: z.array(CertificationItemSchema).max(30).default([]),
});

export type PersonalInfo = z.infer<typeof PersonalInfoSchema>;
export type ExperienceItem = z.infer<typeof ExperienceItemSchema>;
export type EducationItem = z.infer<typeof EducationItemSchema>;
export type ProjectItem = z.infer<typeof ProjectItemSchema>;
export type OrganizationItem = z.infer<typeof OrganizationItemSchema>;
export type CertificationItem = z.infer<typeof CertificationItemSchema>;
export type CvData = z.infer<typeof CvDataSchema>;

export function createEmptyCvData(language: 'id' | 'en' = 'id'): CvData {
  return {
    language,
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
}

function asCleanString(val: unknown): string {
  if (typeof val !== 'string') return '';
  return val.replace(/\r\n/g, '\n').trim();
}

function asStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => asCleanString(item))
    .filter((item) => item.length > 0);
}

/**
 * Validates and safely normalizes untrusted JSON (e.g., from an LLM or client request)
 * against the strict CvDataSchema without fabricating missing facts.
 */
export function normalizeAndValidateCvData(raw: unknown): {
  success: true;
  data: CvData;
} | {
  success: false;
  error: string;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      success: false,
      error: 'Struktur data CV tidak valid (harus berupa objek JSON).',
    };
  }

  const obj = raw as Record<string, unknown>;

  // Ensure the object actually resembles a CV payload rather than arbitrary unrelated JSON
  const knownKeys = [
    'language',
    'personalInfo',
    'summary',
    'experience',
    'education',
    'projects',
    'organizations',
    'skills',
    'certifications',
  ];
  const hasKnownKey = knownKeys.some((k) => k in obj);
  if (!hasKnownKey) {
    return {
      success: false,
      error: 'Struktur JSON tidak sesuai dengan skema CV yang diharapkan.',
    };
  }

  const pInfo =
    obj.personalInfo && typeof obj.personalInfo === 'object' && !Array.isArray(obj.personalInfo)
      ? (obj.personalInfo as Record<string, unknown>)
      : {};

  const mapExperience = Array.isArray(obj.experience)
    ? obj.experience
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item) => ({
          company: asCleanString(item.company),
          position: asCleanString(item.position),
          location: asCleanString(item.location),
          startDate: asCleanString(item.startDate),
          endDate: asCleanString(item.endDate),
          description: asStringArray(item.description),
        }))
    : [];

  const mapEducation = Array.isArray(obj.education)
    ? obj.education
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item) => ({
          institution: asCleanString(item.institution),
          degree: asCleanString(item.degree),
          field: asCleanString(item.field),
          location: asCleanString(item.location),
          startDate: asCleanString(item.startDate),
          endDate: asCleanString(item.endDate),
          description: asStringArray(item.description),
        }))
    : [];

  const mapProjects = Array.isArray(obj.projects)
    ? obj.projects
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item) => ({
          name: asCleanString(item.name),
          role: asCleanString(item.role),
          startDate: asCleanString(item.startDate),
          endDate: asCleanString(item.endDate),
          description: asStringArray(item.description),
          technologies: asStringArray(item.technologies),
        }))
    : [];

  const mapOrganizations = Array.isArray(obj.organizations)
    ? obj.organizations
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item) => ({
          name: asCleanString(item.name),
          role: asCleanString(item.role),
          startDate: asCleanString(item.startDate),
          endDate: asCleanString(item.endDate),
          description: asStringArray(item.description),
        }))
    : [];

  const mapCertifications = Array.isArray(obj.certifications)
    ? obj.certifications
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item) => ({
          name: asCleanString(item.name),
          issuer: asCleanString(item.issuer),
          date: asCleanString(item.date),
        }))
    : [];

  const candidate = {
    language: obj.language === 'en' ? 'en' : 'id',
    personalInfo: {
      fullName: asCleanString(pInfo.fullName),
      email: asCleanString(pInfo.email),
      phone: asCleanString(pInfo.phone),
      address: asCleanString(pInfo.address),
      linkedin: asCleanString(pInfo.linkedin),
      portfolio: asCleanString(pInfo.portfolio),
    },
    summary: asCleanString(obj.summary),
    experience: mapExperience,
    education: mapEducation,
    projects: mapProjects,
    organizations: mapOrganizations,
    skills: asStringArray(obj.skills),
    certifications: mapCertifications,
  };

  const parsed = CvDataSchema.safeParse(candidate);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Validasi skema CV gagal.',
    };
  }

  return { success: true, data: parsed.data };
}

export interface StoryValidationResult {
  valid: boolean;
  trimmed: string;
  length: number;
  error?: string;
}

export function validateStoryPrompt(rawPrompt: unknown): StoryValidationResult {
  if (typeof rawPrompt !== 'string') {
    return {
      valid: false,
      trimmed: '',
      length: 0,
      error: 'Ceritakan profil, pendidikan, atau pengalamanmu minimal 30 karakter agar CV dapat disusun dengan baik.',
    };
  }

  const trimmed = rawPrompt.trim();
  if (trimmed.length < MIN_STORY_LENGTH) {
    return {
      valid: false,
      trimmed,
      length: trimmed.length,
      error: 'Ceritakan profil, pendidikan, atau pengalamanmu minimal 30 karakter agar CV dapat disusun dengan baik.',
    };
  }

  if (trimmed.length > MAX_STORY_LENGTH) {
    return {
      valid: false,
      trimmed,
      length: trimmed.length,
      error: `Cerita melebihi batas maksimal ${MAX_STORY_LENGTH.toLocaleString('id-ID')} karakter. Ringkas bagian yang paling relevan.`,
    };
  }

  return {
    valid: true,
    trimmed,
    length: trimmed.length,
  };
}

export function sanitizeCvFilename(fullName: string, extension: 'pdf' | 'docx'): string {
  const cleaned = fullName
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 60);

  const base = cleaned.length > 0 ? `CV_${cleaned}` : 'CV_ATS_Draft';
  return `${base}.${extension}`;
}

export function sanitizeExternalUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export const SAMPLE_DUMMY_STORY_ID =
  'Nama saya Raka Pratama (contoh fiktif), lulusan S1 Teknik Informatika Universitas Nusantara tahun 2024 dengan IPK 3.74 di Bandung. Email raka.pratama@example.com, telepon 0812-0000-0123, LinkedIn linkedin.com/in/raka-pratama-fiktif. Selama kuliah saya magang sebagai Frontend Engineer Intern di PT Aksara Digital Nusantara (Februari 2024 - Juni 2024, Jakarta) membangun komponen antarmuka dasbor analitik dengan React dan TypeScript serta memperbaiki bug aksesibilitas halaman formulir. Saya juga membuat proyek tugas akhir Aplikasi Manajemen Antrean Klinik berbasis web menggunakan React, Node.js, dan PostgreSQL. Di kampus saya aktif sebagai Koordinator Divisi Teknologi di Himpunan Mahasiswa Informatika (2022 - 2023) mengoordinasikan pelatihan Git dan dasar pemrograman untuk 60 peserta baru. Keterampilan yang saya kuasai antara lain TypeScript, React, Next.js, Node.js, PostgreSQL, Tailwind CSS, dan Git. Sertifikasi: Google Cloud Digital Leader (2024).';

export const SAMPLE_DUMMY_STORY_EN =
  'My name is Nadia Kusuma (fictional example), a 2024 Computer Science graduate from Nusantara University in Jakarta. Contact: nadia.kusuma@example.com, phone +62 812-0000-0456, LinkedIn linkedin.com/in/nadia-kusuma-fictional. I completed a 5-month Product Analyst Intern placement at PT Data Sentral Indonesia (Jan 2024 - May 2024) where I compiled weekly user retention cohorts in SQL and built Looker Studio dashboards for the onboarding team. I built a Capstone Project: Campus Room Scheduling Portal using TypeScript, Express, and PostgreSQL. Previously I served as Secretary of the Student Research Club (2022 - 2023) organizing monthly paper reading sessions. Skills: SQL, Python, TypeScript, Data Visualization, Product Analytics, Git. Certification: AWS Certified Cloud Practitioner (2024).';

export interface GuidedCvInput {
  language: 'id' | 'en';
  fullName: string;
  targetRole: string;
  contact: string;
  education: string;
  experience: string;
  skills: string;
  certifications: string;
}

export const EMPTY_GUIDED_CV_INPUT: GuidedCvInput = {
  language: 'id',
  fullName: '',
  targetRole: '',
  contact: '',
  education: '',
  experience: '',
  skills: '',
  certifications: '',
};

export const SAMPLE_GUIDED_INPUT_ID: GuidedCvInput = {
  language: 'id',
  fullName: 'Raka Pratama (Contoh Fiktif)',
  targetRole: 'Frontend Engineer / Web Developer',
  contact: 'raka.pratama@example.com · 0812-0000-0123 · Bandung · linkedin.com/in/raka-pratama-fiktif',
  education: 'S1 Teknik Informatika, Universitas Nusantara (2020 - 2024), IPK 3.74/4.00',
  experience:
    '- Magang Frontend Engineer di PT Aksara Digital Nusantara (Feb - Jun 2024, Jakarta): bangun komponen dasbor analitik React & TypeScript, perbaiki aksesibilitas form.\n- Proyek Tugas Akhir: Aplikasi Manajemen Antrean Klinik berbasis web (React, Node.js, PostgreSQL).\n- Koordinator Divisi Teknologi Himpunan Mahasiswa Informatika (2022 - 2023): adakan pelatihan Git untuk 60 peserta.',
  skills: 'TypeScript, React, Next.js, Node.js, PostgreSQL, Tailwind CSS, Git',
  certifications: 'Google Cloud Digital Leader (2024)',
};

export const SAMPLE_GUIDED_INPUT_EN: GuidedCvInput = {
  language: 'en',
  fullName: 'Nadia Kusuma (Fictional Example)',
  targetRole: 'Product Analyst / Data Analyst',
  contact: 'nadia.kusuma@example.com · +62 812-0000-0456 · Jakarta · linkedin.com/in/nadia-kusuma-fictional',
  education: 'B.Sc. Computer Science, Nusantara University (2020 - 2024)',
  experience:
    '- Product Analyst Intern at PT Data Sentral Indonesia (Jan - May 2024): compiled weekly user retention cohorts in SQL and built Looker Studio dashboards.\n- Capstone Project: Campus Room Scheduling Portal using TypeScript, Express, and PostgreSQL.\n- Secretary, Student Research Club (2022 - 2023): organized monthly paper reading sessions.',
  skills: 'SQL, Python, TypeScript, Data Visualization, Product Analytics, Git',
  certifications: 'AWS Certified Cloud Practitioner (2024)',
};

export function buildPromptFromGuidedInput(input: GuidedCvInput): string {
  const lines: string[] = [];
  lines.push(`Bahasa CV: ${input.language === 'en' ? 'English' : 'Bahasa Indonesia'}`);
  if (input.fullName.trim()) lines.push(`Nama Lengkap: ${input.fullName.trim()}`);
  if (input.targetRole.trim()) lines.push(`Posisi yang Dilamar: ${input.targetRole.trim()}`);
  if (input.contact.trim()) lines.push(`Kontak & Domisili: ${input.contact.trim()}`);
  if (input.education.trim()) lines.push(`Pendidikan Terakhir: ${input.education.trim()}`);
  if (input.experience.trim()) {
    lines.push(`Pengalaman / Proyek / Organisasi:\n${input.experience.trim()}`);
  }
  if (input.skills.trim()) lines.push(`Keterampilan: ${input.skills.trim()}`);
  if (input.certifications.trim()) lines.push(`Sertifikasi: ${input.certifications.trim()}`);
  return lines.join('\n\n').trim();
}

export function validateGuidedInput(input: GuidedCvInput): StoryValidationResult {
  const contentOnly = [
    input.fullName,
    input.targetRole,
    input.contact,
    input.education,
    input.experience,
    input.skills,
    input.certifications,
  ]
    .map((v) => v.trim())
    .filter(Boolean)
    .join(' ');

  if (contentOnly.length < MIN_STORY_LENGTH) {
    return {
      valid: false,
      trimmed: contentOnly,
      length: contentOnly.length,
      error:
        'Isi minimal beberapa poin nama, pendidikan, pengalaman, atau keterampilan (total minimal 30 karakter) agar CV dapat disusun.',
    };
  }

  const prompt = buildPromptFromGuidedInput(input);
  if (prompt.length > MAX_STORY_LENGTH) {
    return {
      valid: false,
      trimmed: prompt,
      length: prompt.length,
      error: `Total isian melebihi batas maksimal ${MAX_STORY_LENGTH.toLocaleString('id-ID')} karakter. Ringkas bagian yang paling relevan.`,
    };
  }

  return {
    valid: true,
    trimmed: prompt,
    length: prompt.length,
  };
}

export function guidedInputToInitialCvData(input: GuidedCvInput): CvData {
  const base = createEmptyCvData(input.language === 'en' ? 'en' : 'id');
  const fullName = input.fullName.trim();
  const contactRaw = input.contact.trim();

  const emailMatch = contactRaw.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = contactRaw.match(/(\+?\d[\d\s-]{8,16}\d)/);
  const linkedinMatch = contactRaw.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);

  const experienceBullets = input.experience
    .split('\n')
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);

  const skillsList = input.skills
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const certsList = input.certifications
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)
    .map((name) => ({ name, issuer: '', date: '' }));

  return {
    ...base,
    personalInfo: {
      ...base.personalInfo,
      fullName,
      email: emailMatch ? emailMatch[0] : '',
      phone: phoneMatch ? phoneMatch[0].trim() : '',
      linkedin: linkedinMatch ? linkedinMatch[0] : '',
    },
    summary: input.targetRole.trim()
      ? base.language === 'en'
        ? `Targeting roles in ${input.targetRole.trim()}.`
        : `Berfokus pada posisi ${input.targetRole.trim()}.`
      : '',
    education: input.education.trim()
      ? [
          {
            institution: input.education.trim(),
            degree: '',
            field: '',
            location: '',
            startDate: '',
            endDate: '',
            description: [],
          },
        ]
      : [],
    experience:
      experienceBullets.length > 0
        ? [
            {
              company: '',
              position: input.targetRole.trim(),
              location: '',
              startDate: '',
              endDate: '',
              description: experienceBullets,
            },
          ]
        : [],
    skills: skillsList,
    certifications: certsList,
  };
}

