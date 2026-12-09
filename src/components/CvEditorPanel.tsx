import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  CertificationItem,
  CvData,
  EducationItem,
  ExperienceItem,
  OrganizationItem,
  ProjectItem,
} from '../shared/cvSchema';
import {
  EXPERIENCE_BULLET_STARTERS,
  QUICK_SKILL_SUGGESTIONS,
  SUMMARY_STARTERS,
} from '../shared/cvTemplates';

interface CvEditorPanelProps {
  cv: CvData;
  onChange: (next: CvData) => void;
}

const INPUT_CLASS =
  'editorial-focus w-full min-h-[40px] border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 transition-colors duration-150 focus:border-blue-900';

const LABEL_CLASS = 'block text-xs font-medium text-stone-700 mb-1.5';

export const CvEditorPanel: React.FC<CvEditorPanelProps> = ({ cv, onChange }) => {
  const [skillInput, setSkillInput] = useState('');

  const updatePersonal = (field: keyof CvData['personalInfo'], value: string) => {
    onChange({
      ...cv,
      personalInfo: {
        ...cv.personalInfo,
        [field]: value,
      },
    });
  };

  // Generic helpers for array sections
  const updateExperience = (index: number, patch: Partial<ExperienceItem>) => {
    const next = cv.experience.map((item, i) => (i === index ? { ...item, ...patch } : item));
    onChange({ ...cv, experience: next });
  };

  const addExperience = () => {
    onChange({
      ...cv,
      experience: [
        ...cv.experience,
        { company: '', position: '', location: '', startDate: '', endDate: '', description: [''] },
      ],
    });
  };

  const removeExperience = (index: number) => {
    onChange({
      ...cv,
      experience: cv.experience.filter((_, i) => i !== index),
    });
  };

  const updateEducation = (index: number, patch: Partial<EducationItem>) => {
    const next = cv.education.map((item, i) => (i === index ? { ...item, ...patch } : item));
    onChange({ ...cv, education: next });
  };

  const addEducation = () => {
    onChange({
      ...cv,
      education: [
        ...cv.education,
        {
          institution: '',
          degree: '',
          field: '',
          location: '',
          startDate: '',
          endDate: '',
          description: [],
        },
      ],
    });
  };

  const removeEducation = (index: number) => {
    onChange({
      ...cv,
      education: cv.education.filter((_, i) => i !== index),
    });
  };

  const updateProject = (index: number, patch: Partial<ProjectItem>) => {
    const next = cv.projects.map((item, i) => (i === index ? { ...item, ...patch } : item));
    onChange({ ...cv, projects: next });
  };

  const addProject = () => {
    onChange({
      ...cv,
      projects: [
        ...cv.projects,
        { name: '', role: '', startDate: '', endDate: '', description: [''], technologies: [] },
      ],
    });
  };

  const removeProject = (index: number) => {
    onChange({
      ...cv,
      projects: cv.projects.filter((_, i) => i !== index),
    });
  };

  const updateOrganization = (index: number, patch: Partial<OrganizationItem>) => {
    const next = cv.organizations.map((item, i) => (i === index ? { ...item, ...patch } : item));
    onChange({ ...cv, organizations: next });
  };

  const addOrganization = () => {
    onChange({
      ...cv,
      organizations: [
        ...cv.organizations,
        { name: '', role: '', startDate: '', endDate: '', description: [''] },
      ],
    });
  };

  const removeOrganization = (index: number) => {
    onChange({
      ...cv,
      organizations: cv.organizations.filter((_, i) => i !== index),
    });
  };

  const updateCertification = (index: number, patch: Partial<CertificationItem>) => {
    const next = cv.certifications.map((item, i) => (i === index ? { ...item, ...patch } : item));
    onChange({ ...cv, certifications: next });
  };

  const addCertification = () => {
    onChange({
      ...cv,
      certifications: [...cv.certifications, { name: '', issuer: '', date: '' }],
    });
  };

  const removeCertification = (index: number) => {
    onChange({
      ...cv,
      certifications: cv.certifications.filter((_, i) => i !== index),
    });
  };

  const handleAddSkills = () => {
    const raw = skillInput.trim();
    if (!raw) return;
    const additions = raw
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !cv.skills.includes(s));
    if (additions.length > 0) {
      onChange({ ...cv, skills: [...cv.skills, ...additions] });
    }
    setSkillInput('');
  };

  const removeSkill = (index: number) => {
    onChange({ ...cv, skills: cv.skills.filter((_, i) => i !== index) });
  };

  const renderBulletListEditor = (
    bullets: string[],
    onUpdateBullets: (next: string[]) => void,
    placeholder: string
  ) => (
    <div className="space-y-2 pt-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-stone-700">Poin Deskripsi</span>
        <button
          type="button"
          onClick={() => onUpdateBullets([...bullets, ''])}
          className="editorial-focus inline-flex items-center gap-1 text-xs font-medium text-blue-950 hover:underline whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Tambah Poin
        </button>
      </div>
      {bullets.length === 0 ? (
        <p className="text-xs text-stone-500">Belum ada poin deskripsi.</p>
      ) : (
        <div className="space-y-2">
          {bullets.map((bullet, bIdx) => (
            <div key={bIdx} className="flex items-start gap-2">
              <textarea
                rows={2}
                value={bullet}
                onChange={(e) => {
                  const next = bullets.map((item, idx) =>
                    idx === bIdx ? e.target.value : item
                  );
                  onUpdateBullets(next);
                }}
                placeholder={placeholder}
                className="editorial-focus w-full border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-blue-900"
              />
              <button
                type="button"
                onClick={() => onUpdateBullets(bullets.filter((_, idx) => idx !== bIdx))}
                aria-label="Hapus poin deskripsi"
                className="editorial-focus flex h-10 w-10 shrink-0 items-center justify-center border border-stone-200 text-stone-500 hover:border-red-300 hover:text-red-800"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="divide-y divide-stone-200 border border-stone-200 bg-white">
      {/* 1. Informasi Pribadi & Kontak */}
      <section className="p-6 sm:p-8 space-y-5">
        <div>
          <h2 className="font-editorial text-xl font-medium text-stone-950">
            01. Informasi Pribadi &amp; Kontak
          </h2>
          <p className="mt-1 text-xs text-stone-600">
            Ditampilkan di bagian paling atas dokumen CV agar mudah diparsing oleh ATS.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="cv-fullName" className={LABEL_CLASS}>
              Nama Lengkap
            </label>
            <input
              id="cv-fullName"
              type="text"
              value={cv.personalInfo.fullName}
              onChange={(e) => updatePersonal('fullName', e.target.value)}
              placeholder="Contoh: Raka Pratama"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="cv-email" className={LABEL_CLASS}>
              Email
            </label>
            <input
              id="cv-email"
              type="email"
              value={cv.personalInfo.email}
              onChange={(e) => updatePersonal('email', e.target.value)}
              placeholder="nama@email.com"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="cv-phone" className={LABEL_CLASS}>
              Nomor Telepon / WhatsApp
            </label>
            <input
              id="cv-phone"
              type="text"
              value={cv.personalInfo.phone}
              onChange={(e) => updatePersonal('phone', e.target.value)}
              placeholder="0812-xxxx-xxxx"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="cv-address" className={LABEL_CLASS}>
              Kota / Domisili
            </label>
            <input
              id="cv-address"
              type="text"
              value={cv.personalInfo.address}
              onChange={(e) => updatePersonal('address', e.target.value)}
              placeholder="Jakarta, Indonesia"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="cv-linkedin" className={LABEL_CLASS}>
              LinkedIn
            </label>
            <input
              id="cv-linkedin"
              type="text"
              value={cv.personalInfo.linkedin}
              onChange={(e) => updatePersonal('linkedin', e.target.value)}
              placeholder="linkedin.com/in/username"
              className={INPUT_CLASS}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="cv-portfolio" className={LABEL_CLASS}>
              Portofolio / GitHub / Situs Pribadi
            </label>
            <input
              id="cv-portfolio"
              type="text"
              value={cv.personalInfo.portfolio}
              onChange={(e) => updatePersonal('portfolio', e.target.value)}
              placeholder="github.com/username atau situs pribadi"
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </section>

      {/* 2. Ringkasan Profesional */}
      <section className="p-6 sm:p-8 space-y-4">
        <div>
          <h2 className="font-editorial text-xl font-medium text-stone-950">
            02. Ringkasan Profesional
          </h2>
          <p className="mt-1 text-xs text-stone-600">
            Paragraf singkat mengenai latar belakang, keahlian utama, dan tujuan karier.
          </p>
        </div>
        <textarea
          rows={4}
          value={cv.summary}
          onChange={(e) => onChange({ ...cv, summary: e.target.value })}
          placeholder="Tuliskan 2–4 kalimat ringkas mengenai profil profesionalmu..."
          className="editorial-focus w-full border border-stone-300 bg-white px-3 py-2.5 text-sm leading-relaxed text-stone-900 placeholder:text-stone-400 focus:border-blue-900"
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-stone-500">Bantuan isi cepat:</span>
          {SUMMARY_STARTERS[cv.language].map((starter) => (
            <button
              key={starter.label}
              type="button"
              onClick={() => onChange({ ...cv, summary: starter.text })}
              className="editorial-focus border border-stone-300 bg-stone-50 px-2.5 py-1 text-xs font-medium text-stone-800 hover:bg-stone-100 whitespace-nowrap shrink-0"
            >
              {starter.label}
            </button>
          ))}
        </div>
      </section>

      {/* 3. Pengalaman Kerja */}
      <section className="p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-medium text-stone-950">
              03. Pengalaman Kerja &amp; Magang
            </h2>
            <p className="mt-1 text-xs text-stone-600">
              Urutkan dari pengalaman terbaru hingga terdahulu.
            </p>
          </div>
          <button
            type="button"
            onClick={addExperience}
            className="editorial-focus inline-flex min-h-[40px] items-center gap-1.5 border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs font-medium text-stone-900 hover:bg-stone-100 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Tambah Pengalaman
          </button>
        </div>

        {cv.experience.length === 0 ? (
          <p className="text-sm text-stone-500">
            Belum ada entri pengalaman kerja. Bagian ini otomatis disembunyikan di dokumen ekspor jika kosong.
          </p>
        ) : (
          <div className="divide-y divide-stone-200 border-t border-stone-200">
            {cv.experience.map((item, idx) => (
              <div key={`exp-edit-${idx}`} className="py-5 space-y-4 first:pt-4 last:pb-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs tabular-nums text-stone-500">
                    Entri #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeExperience(idx)}
                    className="editorial-focus inline-flex items-center gap-1 text-xs text-red-800 hover:underline whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Jabatan / Posisi</label>
                    <input
                      type="text"
                      value={item.position}
                      onChange={(e) => updateExperience(idx, { position: e.target.value })}
                      placeholder="Contoh: Frontend Engineer Intern"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Perusahaan / Instansi</label>
                    <input
                      type="text"
                      value={item.company}
                      onChange={(e) => updateExperience(idx, { company: e.target.value })}
                      placeholder="Contoh: PT Aksara Digital"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Lokasi</label>
                    <input
                      type="text"
                      value={item.location}
                      onChange={(e) => updateExperience(idx, { location: e.target.value })}
                      placeholder="Jakarta / Remote"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={LABEL_CLASS}>Mulai</label>
                      <input
                        type="text"
                        value={item.startDate}
                        onChange={(e) => updateExperience(idx, { startDate: e.target.value })}
                        placeholder="Feb 2024"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Selesai</label>
                      <input
                        type="text"
                        value={item.endDate}
                        onChange={(e) => updateExperience(idx, { endDate: e.target.value })}
                        placeholder="Jun 2024 / Sekarang"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>

                {renderBulletListEditor(
                  item.description,
                  (next) => updateExperience(idx, { description: next }),
                  'Jelaskan tanggung jawab atau kontribusi nyata...'
                )}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs text-stone-500">
                    Tips: awali dengan kata kerja aktif.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const starters = EXPERIENCE_BULLET_STARTERS[cv.language];
                      const nextSample = starters[item.description.length % starters.length];
                      const cleaned = item.description.filter((d) => d.trim().length > 0);
                      updateExperience(idx, { description: [...cleaned, nextSample] });
                    }}
                    className="editorial-focus border border-stone-300 bg-stone-50 px-2.5 py-1 text-xs font-medium text-stone-800 hover:bg-stone-100 whitespace-nowrap shrink-0"
                  >
                    Sisipkan Contoh Kalimat
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. Pendidikan */}
      <section className="p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-medium text-stone-950">
              04. Pendidikan
            </h2>
            <p className="mt-1 text-xs text-stone-600">
              Institusi pendidikan terakhir, gelar, jurusan, dan keterangan relevan.
            </p>
          </div>
          <button
            type="button"
            onClick={addEducation}
            className="editorial-focus inline-flex min-h-[40px] items-center gap-1.5 border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs font-medium text-stone-900 hover:bg-stone-100 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Tambah Pendidikan
          </button>
        </div>

        {cv.education.length === 0 ? (
          <p className="text-sm text-stone-500">Belum ada riwayat pendidikan.</p>
        ) : (
          <div className="divide-y divide-stone-200 border-t border-stone-200">
            {cv.education.map((item, idx) => (
              <div key={`edu-edit-${idx}`} className="py-5 space-y-4 first:pt-4 last:pb-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs tabular-nums text-stone-500">
                    Pendidikan #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeEducation(idx)}
                    className="editorial-focus inline-flex items-center gap-1 text-xs text-red-800 hover:underline whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>Nama Universitas / Sekolah</label>
                    <input
                      type="text"
                      value={item.institution}
                      onChange={(e) => updateEducation(idx, { institution: e.target.value })}
                      placeholder="Contoh: Universitas Indonesia"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Jenjang / Gelar</label>
                    <input
                      type="text"
                      value={item.degree}
                      onChange={(e) => updateEducation(idx, { degree: e.target.value })}
                      placeholder="S1 / D3 / SMA"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Jurusan / Program Studi</label>
                    <input
                      type="text"
                      value={item.field}
                      onChange={(e) => updateEducation(idx, { field: e.target.value })}
                      placeholder="Teknik Informatika"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Lokasi</label>
                    <input
                      type="text"
                      value={item.location}
                      onChange={(e) => updateEducation(idx, { location: e.target.value })}
                      placeholder="Depok"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={LABEL_CLASS}>Tahun Masuk</label>
                      <input
                        type="text"
                        value={item.startDate}
                        onChange={(e) => updateEducation(idx, { startDate: e.target.value })}
                        placeholder="2020"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Tahun Lulus</label>
                      <input
                        type="text"
                        value={item.endDate}
                        onChange={(e) => updateEducation(idx, { endDate: e.target.value })}
                        placeholder="2024"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>

                {renderBulletListEditor(
                  item.description,
                  (next) => updateEducation(idx, { description: next }),
                  'IPK, tugas akhir, atau mata kuliah relevan...'
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. Proyek */}
      <section className="p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-medium text-stone-950">05. Proyek</h2>
            <p className="mt-1 text-xs text-stone-600">
              Proyek tugas akhir, portofolio pribadi, atau studi kasus.
            </p>
          </div>
          <button
            type="button"
            onClick={addProject}
            className="editorial-focus inline-flex min-h-[40px] items-center gap-1.5 border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs font-medium text-stone-900 hover:bg-stone-100 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Tambah Proyek
          </button>
        </div>

        {cv.projects.length === 0 ? (
          <p className="text-sm text-stone-500">Belum ada entri proyek.</p>
        ) : (
          <div className="divide-y divide-stone-200 border-t border-stone-200">
            {cv.projects.map((item, idx) => (
              <div key={`proj-edit-${idx}`} className="py-5 space-y-4 first:pt-4 last:pb-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs tabular-nums text-stone-500">
                    Proyek #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeProject(idx)}
                    className="editorial-focus inline-flex items-center gap-1 text-xs text-red-800 hover:underline whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Nama Proyek</label>
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => updateProject(idx, { name: e.target.value })}
                      placeholder="Aplikasi Manajemen Antrean"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Peran</label>
                    <input
                      type="text"
                      value={item.role}
                      onChange={(e) => updateProject(idx, { role: e.target.value })}
                      placeholder="Pengembang Utama"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Mulai</label>
                    <input
                      type="text"
                      value={item.startDate}
                      onChange={(e) => updateProject(idx, { startDate: e.target.value })}
                      placeholder="2023"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Selesai</label>
                    <input
                      type="text"
                      value={item.endDate}
                      onChange={(e) => updateProject(idx, { endDate: e.target.value })}
                      placeholder="2024"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>
                      Teknologi / Alat (pisahkan dengan koma)
                    </label>
                    <input
                      type="text"
                      value={item.technologies.join(', ')}
                      onChange={(e) =>
                        updateProject(idx, {
                          technologies: e.target.value
                            .split(',')
                            .map((t) => t.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="React, Node.js, PostgreSQL"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                {renderBulletListEditor(
                  item.description,
                  (next) => updateProject(idx, { description: next }),
                  'Apa yang dibangun dan tujuan proyek...'
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. Organisasi & Aktivitas */}
      <section className="p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-medium text-stone-950">
              06. Organisasi &amp; Aktivitas
            </h2>
            <p className="mt-1 text-xs text-stone-600">
              Kepanitiaan, himpunan mahasiswa, atau kegiatan sukarela.
            </p>
          </div>
          <button
            type="button"
            onClick={addOrganization}
            className="editorial-focus inline-flex min-h-[40px] items-center gap-1.5 border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs font-medium text-stone-900 hover:bg-stone-100 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Tambah Organisasi
          </button>
        </div>

        {cv.organizations.length === 0 ? (
          <p className="text-sm text-stone-500">Belum ada entri organisasi.</p>
        ) : (
          <div className="divide-y divide-stone-200 border-t border-stone-200">
            {cv.organizations.map((item, idx) => (
              <div key={`org-edit-${idx}`} className="py-5 space-y-4 first:pt-4 last:pb-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs tabular-nums text-stone-500">
                    Organisasi #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeOrganization(idx)}
                    className="editorial-focus inline-flex items-center gap-1 text-xs text-red-800 hover:underline whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Nama Organisasi</label>
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => updateOrganization(idx, { name: e.target.value })}
                      placeholder="Himpunan Mahasiswa Informatika"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Peran / Jabatan</label>
                    <input
                      type="text"
                      value={item.role}
                      onChange={(e) => updateOrganization(idx, { role: e.target.value })}
                      placeholder="Koordinator Divisi"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Mulai</label>
                    <input
                      type="text"
                      value={item.startDate}
                      onChange={(e) => updateOrganization(idx, { startDate: e.target.value })}
                      placeholder="2022"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Selesai</label>
                    <input
                      type="text"
                      value={item.endDate}
                      onChange={(e) => updateOrganization(idx, { endDate: e.target.value })}
                      placeholder="2023"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                {renderBulletListEditor(
                  item.description,
                  (next) => updateOrganization(idx, { description: next }),
                  'Kegiatan atau program yang dijalankan...'
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 7. Keterampilan */}
      <section className="p-6 sm:p-8 space-y-4">
        <div>
          <h2 className="font-editorial text-xl font-medium text-stone-950">
            07. Keterampilan
          </h2>
          <p className="mt-1 text-xs text-stone-600">
            Tambahkan satu per satu atau pisahkan dengan tanda koma.
          </p>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddSkills();
              }
            }}
            placeholder="Contoh: TypeScript, SQL, Analisis Data"
            className={INPUT_CLASS}
          />
          <button
            type="button"
            onClick={handleAddSkills}
            className="editorial-focus min-h-[40px] border border-stone-900 bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 whitespace-nowrap shrink-0"
          >
            Tambah
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-stone-500">Klik untuk menambahkan cepat:</p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_SKILL_SUGGESTIONS[cv.language]
              .filter((s) => !cv.skills.includes(s))
              .slice(0, 8)
              .map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => onChange({ ...cv, skills: [...cv.skills, suggestion] })}
                  className="editorial-focus border border-stone-300 bg-stone-50 px-2.5 py-1 text-xs text-stone-800 hover:bg-stone-100 whitespace-nowrap shrink-0"
                >
                  + {suggestion}
                </button>
              ))}
          </div>
        </div>

        {cv.skills.length === 0 ? (
          <p className="text-sm text-stone-500">Belum ada keterampilan ditambahkan.</p>
        ) : (
          <ul className="divide-y divide-stone-200 border-t border-b border-stone-200">
            {cv.skills.map((skill, idx) => (
              <li
                key={`skill-${idx}`}
                className="flex items-center justify-between gap-3 py-2 text-sm text-stone-900"
              >
                <span>{skill}</span>
                <button
                  type="button"
                  onClick={() => removeSkill(idx)}
                  aria-label={`Hapus keterampilan ${skill}`}
                  className="editorial-focus text-xs text-stone-500 hover:text-red-800 whitespace-nowrap shrink-0"
                >
                  Hapus
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 8. Sertifikasi */}
      <section className="p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-medium text-stone-950">
              08. Sertifikasi
            </h2>
            <p className="mt-1 text-xs text-stone-600">
              Sertifikat kompetensi atau pelatihan resmi (opsional).
            </p>
          </div>
          <button
            type="button"
            onClick={addCertification}
            className="editorial-focus inline-flex min-h-[40px] items-center gap-1.5 border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs font-medium text-stone-900 hover:bg-stone-100 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Tambah Sertifikasi
          </button>
        </div>

        {cv.certifications.length === 0 ? (
          <p className="text-sm text-stone-500">Belum ada entri sertifikasi.</p>
        ) : (
          <div className="divide-y divide-stone-200 border-t border-stone-200">
            {cv.certifications.map((cert, idx) => (
              <div key={`cert-edit-${idx}`} className="py-4 space-y-3 first:pt-3 last:pb-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs tabular-nums text-stone-500">
                    Sertifikasi #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeCertification(idx)}
                    className="editorial-focus inline-flex items-center gap-1 text-xs text-red-800 hover:underline whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className={LABEL_CLASS}>Nama Sertifikasi</label>
                    <input
                      type="text"
                      value={cert.name}
                      onChange={(e) => updateCertification(idx, { name: e.target.value })}
                      placeholder="Google Cloud Digital Leader"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Penerbit</label>
                    <input
                      type="text"
                      value={cert.issuer}
                      onChange={(e) => updateCertification(idx, { issuer: e.target.value })}
                      placeholder="Google Cloud"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Tahun / Tanggal</label>
                    <input
                      type="text"
                      value={cert.date}
                      onChange={(e) => updateCertification(idx, { date: e.target.value })}
                      placeholder="2024"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
