import {
  buildPromptFromGuidedInput,
  normalizeAndValidateCvData,
  SAMPLE_DUMMY_STORY_EN,
  SAMPLE_DUMMY_STORY_ID,
  SAMPLE_GUIDED_INPUT_EN,
  SAMPLE_GUIDED_INPUT_ID,
  type CvData,
} from '../../../src/shared/cvSchema';
import { detectStoryLanguage } from '../prompts/cvPrompt';
import type { AiProvider } from '../types';

function extractEmail(text: string): string {
  const match = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return match ? match[0] : '';
}

function extractPhone(text: string): string {
  const match = text.match(/(\+?\d[\d\s-]{8,16}\d)/);
  return match ? match[0].trim() : '';
}

function extractLinkedin(text: string): string {
  const match = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  return match ? match[0] : '';
}

function extractLabeledField(text: string, label: string): string {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`^${escaped}:\\s*(.+)$`, 'im');
  const match = text.match(regex);
  return match ? match[1].trim() : '';
}

function extractLabeledBlock(text: string, label: string): string {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(
    `^${escaped}:\\s*\\n([\\s\\S]*?)(?=\\n\\n(?:Keterampilan|Sertifikasi|Bahasa CV|Nama Lengkap|Posisi yang Dilamar|Kontak & Domisili|Pendidikan Terakhir):|$)`,
    'im'
  );
  const match = text.match(regex);
  return match ? match[1].trim() : '';
}

function buildFictionalSampleCvId(): CvData {
  return {
    language: 'id',
    personalInfo: {
      fullName: 'Raka Pratama (Data Contoh Fiktif)',
      email: 'raka.pratama@example.com',
      phone: '0812-0000-0123',
      address: 'Bandung, Indonesia',
      linkedin: 'linkedin.com/in/raka-pratama-fiktif',
      portfolio: '',
    },
    summary:
      'Lulusan S1 Teknik Informatika (contoh fiktif untuk demonstrasi mode demo) dengan pengalaman magang pengembangan antarmuka web menggunakan React dan TypeScript serta keterlibatan aktif dalam organisasi kemahasiswaan.',
    experience: [
      {
        company: 'PT Aksara Digital Nusantara (Fiktif)',
        position: 'Frontend Engineer Intern',
        location: 'Jakarta',
        startDate: 'Februari 2024',
        endDate: 'Juni 2024',
        description: [
          'Membangun komponen antarmuka dasbor analitik menggunakan React dan TypeScript.',
          'Memperbaiki masalah aksesibilitas pada halaman formulir aplikasi web.',
        ],
      },
    ],
    education: [
      {
        institution: 'Universitas Nusantara (Fiktif)',
        degree: 'S1',
        field: 'Teknik Informatika',
        location: 'Bandung',
        startDate: '2020',
        endDate: '2024',
        description: ['IPK: 3.74/4.00', 'Tugas Akhir: Aplikasi Manajemen Antrean Klinik berbasis Web'],
      },
    ],
    projects: [
      {
        name: 'Aplikasi Manajemen Antrean Klinik',
        role: 'Pengembang Tugas Akhir',
        startDate: '2023',
        endDate: '2024',
        description: [
          'Merancang dan membangun sistem pengelolaan antrean pasien berbasis web.',
        ],
        technologies: ['React', 'Node.js', 'PostgreSQL'],
      },
    ],
    organizations: [
      {
        name: 'Himpunan Mahasiswa Informatika',
        role: 'Koordinator Divisi Teknologi',
        startDate: '2022',
        endDate: '2023',
        description: [
          'Mengoordinasikan pelatihan Git dan dasar pemrograman untuk 60 peserta baru.',
        ],
      },
    ],
    skills: ['TypeScript', 'React', 'Next.js', 'Node.js', 'PostgreSQL', 'Tailwind CSS', 'Git'],
    certifications: [
      {
        name: 'Google Cloud Digital Leader (Contoh)',
        issuer: 'Google Cloud',
        date: '2024',
      },
    ],
  };
}

function buildFictionalSampleCvEn(): CvData {
  return {
    language: 'en',
    personalInfo: {
      fullName: 'Nadia Kusuma (Fictional Demo Data)',
      email: 'nadia.kusuma@example.com',
      phone: '+62 812-0000-0456',
      address: 'Jakarta, Indonesia',
      linkedin: 'linkedin.com/in/nadia-kusuma-fictional',
      portfolio: '',
    },
    summary:
      'Computer Science graduate (fictional demo example) with internship experience in product analytics cohorts, SQL reporting, and campus research organization leadership.',
    experience: [
      {
        company: 'PT Data Sentral Indonesia (Fictional)',
        position: 'Product Analyst Intern',
        location: 'Jakarta',
        startDate: 'Jan 2024',
        endDate: 'May 2024',
        description: [
          'Compiled weekly user retention cohorts using SQL.',
          'Built Looker Studio dashboards for the onboarding team.',
        ],
      },
    ],
    education: [
      {
        institution: 'Nusantara University (Fictional)',
        degree: 'Bachelor of Science',
        field: 'Computer Science',
        location: 'Jakarta',
        startDate: '2020',
        endDate: '2024',
        description: ['Capstone Project: Campus Room Scheduling Portal'],
      },
    ],
    projects: [
      {
        name: 'Campus Room Scheduling Portal',
        role: 'Capstone Developer',
        startDate: '2023',
        endDate: '2024',
        description: ['Built a web-based room reservation workflow for campus rooms.'],
        technologies: ['TypeScript', 'Express', 'PostgreSQL'],
      },
    ],
    organizations: [
      {
        name: 'Student Research Club',
        role: 'Secretary',
        startDate: '2022',
        endDate: '2023',
        description: ['Organized monthly academic paper reading sessions.'],
      },
    ],
    skills: ['SQL', 'Python', 'TypeScript', 'Data Visualization', 'Product Analytics', 'Git'],
    certifications: [
      {
        name: 'AWS Certified Cloud Practitioner (Example)',
        issuer: 'AWS',
        date: '2024',
      },
    ],
  };
}

export class MockCvProvider implements AiProvider {
  readonly name = 'mock' as const;

  async generateCv(rawPrompt: string): Promise<CvData> {
    const trimmed = rawPrompt.trim();
    const lang = detectStoryLanguage(trimmed);

    if (
      trimmed === SAMPLE_DUMMY_STORY_ID.trim() ||
      trimmed === buildPromptFromGuidedInput(SAMPLE_GUIDED_INPUT_ID).trim()
    ) {
      return buildFictionalSampleCvId();
    }
    if (
      trimmed === SAMPLE_DUMMY_STORY_EN.trim() ||
      trimmed === buildPromptFromGuidedInput(SAMPLE_GUIDED_INPUT_EN).trim()
    ) {
      return buildFictionalSampleCvEn();
    }

    const email = extractEmail(trimmed);
    const phone = extractPhone(trimmed);
    const linkedin = extractLinkedin(trimmed);

    // Guided form input detection
    if (/^Bahasa CV:/im.test(trimmed)) {
      const fullName = extractLabeledField(trimmed, 'Nama Lengkap');
      const targetRole = extractLabeledField(trimmed, 'Posisi yang Dilamar');
      const educationRaw = extractLabeledField(trimmed, 'Pendidikan Terakhir');
      const experienceBlock = extractLabeledBlock(trimmed, 'Pengalaman / Proyek / Organisasi');
      const skillsRaw = extractLabeledField(trimmed, 'Keterampilan');
      const certsRaw = extractLabeledField(trimmed, 'Sertifikasi');

      const experienceBullets = experienceBlock
        .split('\n')
        .map((line) => line.replace(/^[-•*]\s*/, '').trim())
        .filter(Boolean);

      const skills = skillsRaw
        ? skillsRaw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      const certifications = certsRaw
        ? certsRaw
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean)
            .map((name) => ({ name, issuer: '', date: '' }))
        : [];

      const guidedCandidate: CvData = {
        language: lang,
        personalInfo: {
          fullName:
            fullName ||
            (lang === 'en'
              ? 'Draft Owner (Demo Mode — Edit Name)'
              : 'Nama Pemilik CV (Mode Demo — Ubah Nama)'),
          email,
          phone,
          address: '',
          linkedin,
          portfolio: '',
        },
        summary: targetRole
          ? lang === 'en'
            ? `Candidate targeting ${targetRole} roles.`
            : `Kandidat yang berfokus pada posisi ${targetRole}.`
          : lang === 'en'
          ? 'Draft compiled in local Demo Mode. Edit summary and details directly in the editor.'
          : 'Naskah disusun dalam Mode Demo lokal. Silakan lengkapi ringkasan dan detail di editor.',
        experience:
          experienceBullets.length > 0
            ? [
                {
                  company:
                    lang === 'en'
                      ? 'Experience & Projects (Edit Company)'
                      : 'Pengalaman & Proyek (Sunting Instansi)',
                  position:
                    targetRole ||
                    (lang === 'en' ? 'Edit Position Title' : 'Sunting Jabatan / Peran'),
                  location: '',
                  startDate: '',
                  endDate: '',
                  description: experienceBullets,
                },
              ]
            : [],
        education: educationRaw
          ? [
              {
                institution: educationRaw,
                degree: '',
                field: '',
                location: '',
                startDate: '',
                endDate: '',
                description: [],
              },
            ]
          : [],
        projects: [],
        organizations: [],
        skills,
        certifications,
      };

      const validatedGuided = normalizeAndValidateCvData(guidedCandidate);
      if (!validatedGuided.success) {
        throw new Error(validatedGuided.error);
      }
      return validatedGuided.data;
    }

    // Deterministic extraction of literal contact clues + story sentences without fabricating external facts
    const sentences = trimmed
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .slice(0, 6);

    const candidate: CvData = {
      language: lang,
      personalInfo: {
        fullName:
          lang === 'en'
            ? 'Draft Owner (Demo Mode — Edit Name)'
            : 'Nama Pemilik CV (Mode Demo — Ubah Nama)',
        email,
        phone,
        address: '',
        linkedin,
        portfolio: '',
      },
      summary:
        sentences[0] ||
        (lang === 'en'
          ? 'Generated in local Demo Mode without an AI API key. Edit sections manually in the editor.'
          : 'Disusun dalam Mode Demo lokal tanpa API Key AI. Silakan lengkapi dan sunting bagian CV secara langsung di editor.'),
      experience:
        sentences.length > 1
          ? [
              {
                company:
                  lang === 'en'
                    ? 'Experience From Your Notes (Demo Mode)'
                    : 'Catatan Pengalaman / Aktivitas (Mode Demo)',
                position: lang === 'en' ? 'Edit Position Title' : 'Sunting Jabatan / Peran',
                location: '',
                startDate: '',
                endDate: '',
                description: sentences.slice(1, 5),
              },
            ]
          : [],
      education: [],
      projects: [],
      organizations: [],
      skills: [],
      certifications: [],
    };

    const validated = normalizeAndValidateCvData(candidate);
    if (!validated.success) {
      throw new Error(validated.error);
    }
    return validated.data;
  }
}
