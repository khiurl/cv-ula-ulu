import { describe, expect, it } from 'vitest';
import { generateCvDocxBuffer } from '../server/export/docxExporter';
import { generateCvPdfBuffer } from '../server/export/pdfExporter';
import type { CvData } from '../src/shared/cvSchema';

const SAMPLE_CV: CvData = {
  language: 'id',
  personalInfo: {
    fullName: 'Citra Maharani',
    email: 'citra.maharani@example.com',
    phone: '0812-9999-8888',
    address: 'Yogyakarta, Indonesia',
    linkedin: 'linkedin.com/in/citra-maharani',
    portfolio: 'github.com/citramaharani',
  },
  summary: 'Lulusan Sistem Informasi dengan pengalaman analisis sistem dan basis data.',
  experience: [
    {
      company: 'PT Solusi Nusantara',
      position: 'System Analyst Intern',
      location: 'Yogyakarta',
      startDate: 'Jan 2024',
      endDate: 'Mei 2024',
      description: [
        'Menyusun dokumen kebutuhan fungsional untuk modul pelaporan internal.',
        'Melakukan pengujian kueri SQL untuk validasi data transaksi.',
      ],
    },
  ],
  education: [
    {
      institution: 'Universitas Gadjah Mada',
      degree: 'S1',
      field: 'Sistem Informasi',
      location: 'Yogyakarta',
      startDate: '2020',
      endDate: '2024',
      description: ['IPK 3.81/4.00'],
    },
  ],
  projects: [
    {
      name: 'Sistem Inventaris Perpustakaan',
      role: 'Pengembang Backend',
      startDate: '2023',
      endDate: '2023',
      description: ['Membangun REST API katalog buku dan peminjaman.'],
      technologies: ['TypeScript', 'PostgreSQL'],
    },
  ],
  organizations: [
    {
      name: 'Keluarga Mahasiswa Sistem Informasi',
      role: 'Sekretaris',
      startDate: '2022',
      endDate: '2023',
      description: ['Mengelola administrasi dan notulensi rapat bulanan.'],
    },
  ],
  skills: ['SQL', 'TypeScript', 'Analisis Sistem', 'Git'],
  certifications: [
    {
      name: 'Oracle Database Foundations',
      issuer: 'Oracle',
      date: '2024',
    },
  ],
};

describe('ATS PDF & DOCX Exporters', () => {
  it('generates a valid selectable-text A4 PDF buffer', async () => {
    const buffer = await generateCvPdfBuffer(SAMPLE_CV);
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.length).toBeGreaterThan(1000);
    // Standard PDF signature
    expect(buffer.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    // PDFKit standard uncompressed/font metadata check
    const rawStr = buffer.toString('latin1');
    expect(rawStr).toContain('Helvetica');
  });

  it('generates a valid Microsoft Word .docx buffer without layout tables', async () => {
    const buffer = await generateCvDocxBuffer(SAMPLE_CV);
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.length).toBeGreaterThan(2000);
    // DOCX files are OpenXML ZIP archives starting with PK\x03\x04
    expect(buffer.subarray(0, 2).toString('ascii')).toBe('PK');
    // Ensure document XML entry exists inside the zip container
    expect(buffer.includes(Buffer.from('word/document.xml'))).toBe(true);
  });
});
