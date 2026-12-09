import type { CvData } from './cvSchema';

export interface CompletenessItem {
  key: string;
  labelId: string;
  labelEn: string;
  filled: boolean;
}

export interface CvCompletenessReport {
  filledCount: number;
  totalCount: number;
  percentage: number;
  items: CompletenessItem[];
}

export interface CvSuggestion {
  id: string;
  titleId: string;
  titleEn: string;
  detailId: string;
  detailEn: string;
}

export interface AtsReadabilityCheck {
  id: string;
  labelId: string;
  labelEn: string;
  passed: boolean;
}

export function evaluateCvCompleteness(cv: CvData): CvCompletenessReport {
  const hasContact =
    cv.personalInfo.fullName.trim().length > 0 &&
    (cv.personalInfo.email.trim().length > 0 || cv.personalInfo.phone.trim().length > 0);
  const hasSummary = cv.summary.trim().length > 0;
  const hasEducation = cv.education.some(
    (e) => e.institution.trim().length > 0 || e.degree.trim().length > 0
  );
  const hasExperienceOrProjects =
    cv.experience.some((e) => e.company.trim().length > 0 || e.position.trim().length > 0) ||
    cv.projects.some((p) => p.name.trim().length > 0);
  const hasSkills = cv.skills.some((s) => s.trim().length > 0);

  const items: CompletenessItem[] = [
    {
      key: 'contact',
      labelId: 'Nama & informasi kontak',
      labelEn: 'Name & contact details',
      filled: hasContact,
    },
    {
      key: 'summary',
      labelId: 'Ringkasan profesional',
      labelEn: 'Professional summary',
      filled: hasSummary,
    },
    {
      key: 'experience_projects',
      labelId: 'Pengalaman kerja atau proyek',
      labelEn: 'Work experience or projects',
      filled: hasExperienceOrProjects,
    },
    {
      key: 'education',
      labelId: 'Riwayat pendidikan',
      labelEn: 'Education history',
      filled: hasEducation,
    },
    {
      key: 'skills',
      labelId: 'Daftar keterampilan',
      labelEn: 'Skills list',
      filled: hasSkills,
    },
  ];

  const filledCount = items.filter((i) => i.filled).length;
  const totalCount = items.length;
  const percentage = Math.round((filledCount / totalCount) * 100);

  return { filledCount, totalCount, percentage, items };
}

export function evaluateImprovementSuggestions(cv: CvData): CvSuggestion[] {
  const suggestions: CvSuggestion[] = [];

  if (!cv.personalInfo.email.trim() || !cv.personalInfo.phone.trim()) {
    suggestions.push({
      id: 'missing-contact',
      titleId: 'Lengkapi email dan nomor telepon aktif',
      titleEn: 'Add active email and phone number',
      detailId: 'Perekrut memerlukan minimal satu saluran kontak langsung yang jelas di bagian atas CV.',
      detailEn: 'Recruiters rely on clear direct contact details at the top of the CV.',
    });
  }

  if (!cv.summary.trim()) {
    suggestions.push({
      id: 'missing-summary',
      titleId: 'Tambahkan ringkasan singkat profilmu',
      titleEn: 'Add a concise professional summary',
      detailId: 'Tuliskan 2–3 kalimat mengenai latar belakang, fokus keahlian, dan peran yang kamu tuju.',
      detailEn: 'Write 2–3 sentences describing your background, core strengths, and target role.',
    });
  }

  const expWithoutBullets = cv.experience.some(
    (e) => (e.company.trim() || e.position.trim()) && e.description.length === 0
  );
  if (expWithoutBullets) {
    suggestions.push({
      id: 'exp-context',
      titleId: 'Jelaskan tanggung jawab pada setiap pengalaman',
      titleEn: 'Add bullet points to each experience entry',
      detailId: 'Tambahkan poin ringkas yang menjelaskan tugas utama, alat yang digunakan, dan hasil kerja nyata tanpa melebih-lebihkan.',
      detailEn: 'Include concise bullet points describing core responsibilities, tools used, and actual outcomes.',
    });
  }

  const missingDates = [...cv.experience, ...cv.education].some(
    (item) => !item.startDate.trim() && !item.endDate.trim()
  );
  if (missingDates) {
    suggestions.push({
      id: 'missing-dates',
      titleId: 'Sertakan rentang waktu yang konsisten',
      titleEn: 'Include consistent date ranges',
      detailId: 'Cantumkan bulan dan tahun mulai serta selesai pada pengalaman atau pendidikan agar kronologi mudah dibaca.',
      detailEn: 'Specify start and end month/year on experience or education entries so chronology stays clear.',
    });
  }

  if (cv.skills.length === 0) {
    suggestions.push({
      id: 'missing-skills',
      titleId: 'Daftarkan keterampilan yang kamu kuasai',
      titleEn: 'List your relevant skills',
      detailId: 'Tambahkan kata kunci alat, bahasa pemrograman, atau kompetensi kerja yang benar-benar kamu gunakan.',
      detailEn: 'Add tools, languages, or domain competencies that you genuinely use.',
    });
  }

  return suggestions;
}

export function evaluateAtsReadability(cv: CvData): AtsReadabilityCheck[] {
  const hasFullName = cv.personalInfo.fullName.trim().length > 0;
  const hasStandardSections =
    cv.experience.length > 0 || cv.education.length > 0 || cv.projects.length > 0;
  const allDatesReasonable = [...cv.experience, ...cv.education].every(
    (item) => item.startDate.trim().length > 0 || item.endDate.trim().length > 0
  );

  return [
    {
      id: 'single-column',
      labelId: 'Tata letak satu kolom tanpa tabel atau grafik',
      labelEn: 'Single-column layout without tables or graphics',
      passed: true,
    },
    {
      id: 'selectable-text',
      labelId: 'Teks standar (bukan gambar hasil pindaian)',
      labelEn: 'Standard selectable text (not rasterized images)',
      passed: true,
    },
    {
      id: 'header-name',
      labelId: 'Nama lengkap dan kontak berada di badan dokumen utama',
      labelEn: 'Full name and contact details in main document body',
      passed: hasFullName,
    },
    {
      id: 'standard-headings',
      labelId: 'Menggunakan heading bagian standar ATS',
      labelEn: 'Uses standard ATS section headings',
      passed: hasStandardSections,
    },
    {
      id: 'dates-present',
      labelId: 'Kronologi tanggal terisi pada entri pengalaman/pendidikan',
      labelEn: 'Dates present on experience/education entries',
      passed: hasStandardSections ? allDatesReasonable : false,
    },
  ];
}
