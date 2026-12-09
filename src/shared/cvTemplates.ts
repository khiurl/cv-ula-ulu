import { createEmptyCvData, type CvData } from './cvSchema';

export interface CvTemplate {
  id: string;
  name: string;
  audience: string;
  description: string;
  language: 'id' | 'en';
  data: CvData;
}

export const CV_TEMPLATES: CvTemplate[] = [
  {
    id: 'fresh-graduate',
    name: 'Lulusan Baru (Fresh Graduate)',
    audience: 'Cocok untuk lulusan S1/D3/SMA',
    description: 'Menonjolkan pendidikan, magang, proyek akhir, organisasi, dan keterampilan.',
    language: 'id',
    data: {
      language: 'id',
      personalInfo: {
        fullName: 'Raka Pratama',
        email: 'raka.pratama@email.com',
        phone: '0812-3456-7890',
        address: 'Bandung, Indonesia',
        linkedin: 'linkedin.com/in/rakapratama',
        portfolio: 'github.com/rakapratama',
      },
      summary:
        'Lulusan S1 Teknik Informatika dengan pengalaman magang pengembangan antarmuka web serta penyusunan sistem informasi berbasis database. Terbiasa bekerja dalam tim lintas fungsi dan cepat beradaptasi dengan alur kerja baru.',
      experience: [
        {
          company: 'PT Aksara Digital Nusantara',
          position: 'Frontend Developer Intern',
          location: 'Jakarta',
          startDate: 'Februari 2024',
          endDate: 'Juni 2024',
          description: [
            'Membangun komponen antarmuka dasbor analitik menggunakan React dan TypeScript.',
            'Memperbaiki masalah tampilan responsif dan validasi formulir pada 6 halaman utama.',
            'Berkolaborasi dengan tim backend untuk mengintegrasikan endpoint REST API.',
          ],
        },
      ],
      education: [
        {
          institution: 'Universitas Nusantara',
          degree: 'S1',
          field: 'Teknik Informatika',
          location: 'Bandung',
          startDate: '2020',
          endDate: '2024',
          description: [
            'IPK: 3.74 / 4.00',
            'Tugas Akhir: Aplikasi Manajemen Antrean Klinik Berbasis Web',
          ],
        },
      ],
      projects: [
        {
          name: 'Aplikasi Manajemen Antrean Klinik',
          role: 'Pengembang Utama',
          startDate: '2023',
          endDate: '2024',
          description: [
            'Merancang alur pendaftaran pasien dan pemantauan antrean secara real-time.',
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
            'Menyelenggarakan lokakarya dasar pemrograman dan Git untuk 60 mahasiswa baru.',
          ],
        },
      ],
      skills: ['TypeScript', 'React', 'Node.js', 'SQL', 'Tailwind CSS', 'Git', 'Komunikasi Tim'],
      certifications: [
        {
          name: 'Dasar Pemrograman Web & Cloud',
          issuer: 'Dicoding Indonesia',
          date: '2024',
        },
      ],
    },
  },
  {
    id: 'experienced',
    name: 'Profesional Berpengalaman',
    audience: 'Cocok untuk pengalaman kerja 1+ tahun',
    description: 'Fokus pada ringkasan karier, riwayat pekerjaan utama, dan hasil yang terukur.',
    language: 'id',
    data: {
      language: 'id',
      personalInfo: {
        fullName: 'Dewi Lestari',
        email: 'dewi.lestari@email.com',
        phone: '0813-9876-5432',
        address: 'Jakarta Selatan, Indonesia',
        linkedin: 'linkedin.com/in/dewilestari',
        portfolio: '',
      },
      summary:
        'Staf Operasional & Administrasi Bisnis dengan pengalaman 3 tahun mengelola pengadaan, pelaporan keuangan harian, serta koordinasi vendor. Terbiasa menyusun laporan rapi menggunakan Excel dan sistem ERP untuk menjaga ketepatan waktu distribusi.',
      experience: [
        {
          company: 'PT Niaga Sentosa Abadi',
          position: 'Operations & Procurement Specialist',
          location: 'Jakarta',
          startDate: 'Mei 2022',
          endDate: 'Sekarang',
          description: [
            'Mengelola proses pembelian dan verifikasi dokumen tagihan dari lebih dari 25 vendor aktif.',
            'Menyusun rekapitulasi stok dan laporan biaya operasional mingguan menggunakan Microsoft Excel.',
            'Mempercepat proses persetujuan invoice internal dari 5 hari kerja menjadi 2 hari kerja.',
          ],
        },
        {
          company: 'CV Karya Mandiri',
          position: 'Admin Operasional',
          location: 'Tangerang',
          startDate: 'Januari 2021',
          endDate: 'April 2022',
          description: [
            'Mencatat transaksi keluar masuk barang serta memastikan kesesuaian surat jalan pengiriman.',
            'Melayani koordinasi jadwal pengiriman dengan tim gudang dan pelanggan korporat.',
          ],
        },
      ],
      education: [
        {
          institution: 'Universitas Airlangga',
          degree: 'S1',
          field: 'Manajemen',
          location: 'Surabaya',
          startDate: '2016',
          endDate: '2020',
          description: ['IPK: 3.62 / 4.00'],
        },
      ],
      projects: [],
      organizations: [],
      skills: [
        'Manajemen Operasional',
        'Microsoft Excel (Pivot & VLOOKUP)',
        'Administrasi Pengadaan',
        'Negosiasi Vendor',
        'Sistem ERP',
        'Pelaporan Keuangan',
      ],
      certifications: [
        {
          name: 'Microsoft Office Specialist: Excel Associate',
          issuer: 'Microsoft',
          date: '2023',
        },
      ],
    },
  },
  {
    id: 'student-intern',
    name: 'Mahasiswa & Pelamar Magang',
    audience: 'Cocok untuk daftar magang / MSIB',
    description: 'Menyoroti IPK, aktivitas organisasi kampus, kepanitiaan, dan tugas proyek.',
    language: 'id',
    data: {
      language: 'id',
      personalInfo: {
        fullName: 'Dimas Aditya',
        email: 'dimas.aditya@email.com',
        phone: '0856-1122-3344',
        address: 'Yogyakarta, Indonesia',
        linkedin: 'linkedin.com/in/dimasaditya',
        portfolio: '',
      },
      summary:
        'Mahasiswa semester 6 jurusan Ilmu Komunikasi yang aktif dalam organisasi kemahasiswaan dan pengelolaan konten media sosial. Memiliki minat kuat pada bidang pemasaran digital, penulisan naskah, dan riset audiens.',
      experience: [],
      education: [
        {
          institution: 'Universitas Gadjah Mada',
          degree: 'S1',
          field: 'Ilmu Komunikasi (Semester 6)',
          location: 'Yogyakarta',
          startDate: '2022',
          endDate: 'Sekarang',
          description: [
            'IPK Sementara: 3.78 / 4.00',
            'Mata kuliah relevan: Komunikasi Pemasaran, Riset Media, Penulisan Kreatif',
          ],
        },
      ],
      projects: [
        {
          name: 'Kampanye Digital Produk UMKM Lokal',
          role: 'Ketua Tim Proyek Kuliah',
          startDate: 'September 2024',
          endDate: 'Desember 2024',
          description: [
            'Merancang kalender konten Instagram selama 4 minggu dan menganalisis keterlibatan audiens.',
            'Menulis 12 naskah copywriting promosi produk bersama tim beranggotakan 4 orang.',
          ],
          technologies: ['Canva', 'Google Analytics', 'Meta Business Suite'],
        },
      ],
      organizations: [
        {
          name: 'BEM Fakultas Ilmu Sosial & Politik',
          role: 'Staf Divisi Media & Publikasi',
          startDate: '2023',
          endDate: '2024',
          description: [
            'Mengelola publikasi informasi kegiatan kampus dan mengoordinasikan dokumentasi acara.',
            'Meningkatkan konsistensi jadwal unggahan informasi mingguan untuk mahasiswa.',
          ],
        },
      ],
      skills: [
        'Copywriting',
        'Manajemen Media Sosial',
        'Riset Audiens',
        'Canva',
        'Google Workspace',
        'Public Speaking',
      ],
      certifications: [],
    },
  },
  {
    id: 'english-ats',
    name: 'English ATS Resume',
    audience: 'For international or English roles',
    description: 'Standard English headings and action-oriented structure ready for global ATS.',
    language: 'en',
    data: {
      language: 'en',
      personalInfo: {
        fullName: 'Nadia Kusuma',
        email: 'nadia.kusuma@email.com',
        phone: '+62 812-0000-0456',
        address: 'Jakarta, Indonesia',
        linkedin: 'linkedin.com/in/nadiakusuma',
        portfolio: 'github.com/nadiakusuma',
      },
      summary:
        'Detail-oriented Data & Product Analyst with hands-on experience in SQL querying, cohort reporting, and dashboard development. Passionate about translating user behavior metrics into clear product recommendations.',
      experience: [
        {
          company: 'PT Data Sentral Indonesia',
          position: 'Product Analyst Intern',
          location: 'Jakarta',
          startDate: 'Jan 2024',
          endDate: 'May 2024',
          description: [
            'Compiled weekly user retention cohorts in SQL to identify onboarding drop-off points.',
            'Built Looker Studio dashboards tracking key activation and funnel conversion metrics.',
            'Presented bi-weekly product insight summaries to product managers and engineers.',
          ],
        },
      ],
      education: [
        {
          institution: 'Universitas Indonesia',
          degree: 'Bachelor of Science',
          field: 'Computer Science',
          location: 'Depok',
          startDate: '2020',
          endDate: '2024',
          description: ['GPA: 3.80 / 4.00', 'Capstone Project: Campus Room Scheduling Portal'],
        },
      ],
      projects: [
        {
          name: 'Campus Room Scheduling Portal',
          role: 'Backend & Data Developer',
          startDate: '2023',
          endDate: '2024',
          description: [
            'Developed a reservation workflow and conflict-checking database schema for 40+ rooms.',
          ],
          technologies: ['TypeScript', 'Express', 'PostgreSQL'],
        },
      ],
      organizations: [
        {
          name: 'Student Research Club',
          role: 'Secretary',
          startDate: '2022',
          endDate: '2023',
          description: ['Organized monthly academic paper reading and peer review sessions.'],
        },
      ],
      skills: ['SQL', 'Python', 'TypeScript', 'Looker Studio', 'Product Analytics', 'Git'],
      certifications: [
        {
          name: 'Google Data Analytics Certificate',
          issuer: 'Coursera',
          date: '2024',
        },
      ],
    },
  },
  {
    id: 'blank',
    name: 'Mulai dari Kosong',
    audience: 'Lembar bersih tanpa contoh',
    description: 'Buat CV dari awal dengan seluruh kolom kosong siap diisi sendiri.',
    language: 'id',
    data: createEmptyCvData('id'),
  },
];

export function getTemplateById(id: string): CvTemplate {
  return CV_TEMPLATES.find((t) => t.id === id) ?? CV_TEMPLATES[0];
}

export function cloneTemplateData(template: CvTemplate): CvData {
  return structuredClone(template.data);
}

export const SUMMARY_STARTERS = {
  id: [
    {
      label: 'Template Fresh Graduate',
      text: 'Lulusan [Jurusan] dari [Nama Universitas] dengan pengalaman [magang/organisasi] di bidang [bidang]. Terbiasa menggunakan [keahlian/alat] dan siap berkontribusi secara teliti serta kolaboratif.',
    },
    {
      label: 'Template Berpengalaman',
      text: '[Nama Posisi] dengan pengalaman [X] tahun di bidang [industri/keahlian]. Berpengalaman dalam [tanggung jawab utama] serta terbiasa bekerja dengan target waktu dan pelaporan terstruktur.',
    },
  ],
  en: [
    {
      label: 'Graduate Starter',
      text: 'Recent [Major] graduate from [University] with hands-on experience in [internship/project area]. Proficient in [key tools/skills] and eager to contribute to a collaborative team.',
    },
    {
      label: 'Experienced Starter',
      text: '[Job Title] with [X] years of experience in [domain]. Proven track record in [core responsibility] using [tools/methods] to deliver reliable results.',
    },
  ],
};

export const EXPERIENCE_BULLET_STARTERS = {
  id: [
    'Mengelola [proses/dokumen/proyek] untuk mendukung operasional tim [divisi] secara tepat waktu.',
    'Membangun dan menyempurnakan [fitur/laporan/sistem] menggunakan [alat/teknologi].',
    'Berkoordinasi dengan [jumlah/tim terkait] untuk menyelesaikan [tugas/target] sesuai standar.',
  ],
  en: [
    'Managed [process/deliverable] to support [team/department] operations on schedule.',
    'Built and maintained [feature/report/workflow] using [tools/technologies].',
    'Collaborated with [cross-functional team] to deliver [project/goal] accurately.',
  ],
};

export const QUICK_SKILL_SUGGESTIONS = {
  id: [
    'Microsoft Excel',
    'Microsoft Word',
    'Google Workspace',
    'SQL',
    'Python',
    'TypeScript',
    'React',
    'Komunikasi Tim',
    'Manajemen Waktu',
    'Analisis Data',
    'Bahasa Inggris',
    'Administrasi',
  ],
  en: [
    'Microsoft Excel',
    'SQL',
    'Python',
    'TypeScript',
    'React',
    'Google Workspace',
    'Project Coordination',
    'Data Analysis',
    'Technical Writing',
    'Communication',
    'Git',
  ],
};
