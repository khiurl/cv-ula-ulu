export interface CvSectionLabels {
  summary: string;
  experience: string;
  education: string;
  projects: string;
  organizations: string;
  skills: string;
  certifications: string;
  technologiesPrefix: string;
}

export function getCvSectionLabels(language: 'id' | 'en'): CvSectionLabels {
  if (language === 'en') {
    return {
      summary: 'PROFESSIONAL SUMMARY',
      experience: 'WORK EXPERIENCE',
      education: 'EDUCATION',
      projects: 'PROJECTS',
      organizations: 'ORGANIZATIONS & LEADERSHIP',
      skills: 'SKILLS',
      certifications: 'CERTIFICATIONS',
      technologiesPrefix: 'Technologies',
    };
  }

  return {
    summary: 'RINGKASAN PROFESIONAL',
    experience: 'PENGALAMAN KERJA',
    education: 'PENDIDIKAN',
    projects: 'PROYEK',
    organizations: 'ORGANISASI & AKTIVITAS',
    skills: 'KETERAMPILAN',
    certifications: 'SERTIFIKASI',
    technologiesPrefix: 'Teknologi',
  };
}
