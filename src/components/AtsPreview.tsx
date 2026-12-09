import React from 'react';
import type { CvData } from '../shared/cvSchema';

interface AtsPreviewProps {
  cv: CvData;
}

function getSectionHeadings(language: 'id' | 'en') {
  if (language === 'en') {
    return {
      summary: 'PROFESSIONAL SUMMARY',
      experience: 'WORK EXPERIENCE',
      education: 'EDUCATION',
      projects: 'PROJECTS',
      organizations: 'ORGANIZATIONS & LEADERSHIP',
      skills: 'SKILLS',
      certifications: 'CERTIFICATIONS',
      techPrefix: 'Technologies',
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
    techPrefix: 'Teknologi',
  };
}

function joinParts(parts: Array<string | undefined>, sep = ' | '): string {
  return parts
    .map((p) => (p ?? '').trim())
    .filter((p) => p.length > 0)
    .join(sep);
}

function formatRange(start: string, end: string): string {
  const s = start.trim();
  const e = end.trim();
  if (s && e) return `${s} - ${e}`;
  return s || e;
}

export const AtsPreview: React.FC<AtsPreviewProps> = ({ cv }) => {
  const h = getSectionHeadings(cv.language);

  const contactLine1 = joinParts([
    cv.personalInfo.email,
    cv.personalInfo.phone,
    cv.personalInfo.address,
  ]);
  const contactLine2 = joinParts([
    cv.personalInfo.linkedin,
    cv.personalInfo.portfolio,
  ]);

  const nonEmptyExp = cv.experience.filter(
    (e) => e.company.trim() || e.position.trim() || e.description.some((d) => d.trim())
  );
  const nonEmptyEdu = cv.education.filter(
    (e) => e.institution.trim() || e.degree.trim() || e.field.trim()
  );
  const nonEmptyProj = cv.projects.filter(
    (p) => p.name.trim() || p.description.some((d) => d.trim())
  );
  const nonEmptyOrg = cv.organizations.filter(
    (o) => o.name.trim() || o.role.trim() || o.description.some((d) => d.trim())
  );
  const cleanSkills = cv.skills.map((s) => s.trim()).filter(Boolean);
  const nonEmptyCerts = cv.certifications.filter((c) => c.name.trim());

  const hasAnyContent =
    Boolean(cv.personalInfo.fullName.trim()) ||
    Boolean(contactLine1) ||
    Boolean(cv.summary.trim()) ||
    nonEmptyExp.length > 0 ||
    nonEmptyEdu.length > 0 ||
    nonEmptyProj.length > 0 ||
    nonEmptyOrg.length > 0 ||
    cleanSkills.length > 0 ||
    nonEmptyCerts.length > 0;

  return (
    <div
      className="a4-sheet mx-auto border border-stone-300 bg-white px-7 py-8 text-black shadow-sm sm:px-11 sm:py-12"
      aria-label="Preview Dokumen CV ATS Satu Kolom"
    >
      {!hasAnyContent ? (
        <div className="py-16 text-center text-sm text-neutral-500">
          Isi data pada panel editor untuk melihat pratinjau dokumen CV ATS satu kolom.
        </div>
      ) : (
        <article className="space-y-4 text-[13px] leading-[1.45] text-black">
          {/* Header Informasi Pribadi (satu kolom di badan dokumen utama) */}
          <header className="space-y-1">
            {cv.personalInfo.fullName.trim() && (
              <h1 className="text-[22px] font-bold tracking-tight text-black">
                {cv.personalInfo.fullName.trim()}
              </h1>
            )}
            {contactLine1 && <p className="text-[12px] text-black">{contactLine1}</p>}
            {contactLine2 && <p className="text-[12px] text-black">{contactLine2}</p>}
          </header>

          {/* Ringkasan Profesional */}
          {cv.summary.trim() && (
            <section className="pt-1">
              <h2 className="border-b border-black pb-1 text-[13px] font-bold tracking-wide text-black">
                {h.summary}
              </h2>
              <p className="mt-2 whitespace-pre-line text-[12.5px] text-black">
                {cv.summary.trim()}
              </p>
            </section>
          )}

          {/* Pengalaman Kerja */}
          {nonEmptyExp.length > 0 && (
            <section className="pt-1">
              <h2 className="border-b border-black pb-1 text-[13px] font-bold tracking-wide text-black">
                {h.experience}
              </h2>
              <div className="mt-2 space-y-3">
                {nonEmptyExp.map((item, idx) => {
                  const title = joinParts([item.position, item.company], ' - ');
                  const meta = joinParts([
                    formatRange(item.startDate, item.endDate),
                    item.location,
                  ]);
                  const bullets = item.description.map((d) => d.trim()).filter(Boolean);
                  return (
                    <div key={`exp-${idx}`} className="space-y-1">
                      {title && <p className="text-[13px] font-bold text-black">{title}</p>}
                      {meta && <p className="text-[12px] text-neutral-800">{meta}</p>}
                      {bullets.length > 0 && (
                        <ul className="list-disc space-y-0.5 pl-5 text-[12.5px] text-black">
                          {bullets.map((b, bIdx) => (
                            <li key={`exp-${idx}-b-${bIdx}`}>{b}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Pendidikan */}
          {nonEmptyEdu.length > 0 && (
            <section className="pt-1">
              <h2 className="border-b border-black pb-1 text-[13px] font-bold tracking-wide text-black">
                {h.education}
              </h2>
              <div className="mt-2 space-y-3">
                {nonEmptyEdu.map((item, idx) => {
                  const degreeField = joinParts([item.degree, item.field], ', ');
                  const title = joinParts([item.institution, degreeField], ' - ');
                  const meta = joinParts([
                    formatRange(item.startDate, item.endDate),
                    item.location,
                  ]);
                  const bullets = item.description.map((d) => d.trim()).filter(Boolean);
                  return (
                    <div key={`edu-${idx}`} className="space-y-1">
                      {title && <p className="text-[13px] font-bold text-black">{title}</p>}
                      {meta && <p className="text-[12px] text-neutral-800">{meta}</p>}
                      {bullets.length > 0 && (
                        <ul className="list-disc space-y-0.5 pl-5 text-[12.5px] text-black">
                          {bullets.map((b, bIdx) => (
                            <li key={`edu-${idx}-b-${bIdx}`}>{b}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Proyek */}
          {nonEmptyProj.length > 0 && (
            <section className="pt-1">
              <h2 className="border-b border-black pb-1 text-[13px] font-bold tracking-wide text-black">
                {h.projects}
              </h2>
              <div className="mt-2 space-y-3">
                {nonEmptyProj.map((item, idx) => {
                  const title = joinParts([item.name, item.role], ' - ');
                  const dates = formatRange(item.startDate, item.endDate);
                  const bullets = item.description.map((d) => d.trim()).filter(Boolean);
                  const techs = item.technologies.map((t) => t.trim()).filter(Boolean);
                  return (
                    <div key={`proj-${idx}`} className="space-y-1">
                      {title && <p className="text-[13px] font-bold text-black">{title}</p>}
                      {dates && <p className="text-[12px] text-neutral-800">{dates}</p>}
                      {bullets.length > 0 && (
                        <ul className="list-disc space-y-0.5 pl-5 text-[12.5px] text-black">
                          {bullets.map((b, bIdx) => (
                            <li key={`proj-${idx}-b-${bIdx}`}>{b}</li>
                          ))}
                        </ul>
                      )}
                      {techs.length > 0 && (
                        <p className="pl-1 text-[12px] text-black">
                          {h.techPrefix}: {techs.join(', ')}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Organisasi & Aktivitas */}
          {nonEmptyOrg.length > 0 && (
            <section className="pt-1">
              <h2 className="border-b border-black pb-1 text-[13px] font-bold tracking-wide text-black">
                {h.organizations}
              </h2>
              <div className="mt-2 space-y-3">
                {nonEmptyOrg.map((item, idx) => {
                  const title = joinParts([item.role, item.name], ' - ');
                  const dates = formatRange(item.startDate, item.endDate);
                  const bullets = item.description.map((d) => d.trim()).filter(Boolean);
                  return (
                    <div key={`org-${idx}`} className="space-y-1">
                      {title && <p className="text-[13px] font-bold text-black">{title}</p>}
                      {dates && <p className="text-[12px] text-neutral-800">{dates}</p>}
                      {bullets.length > 0 && (
                        <ul className="list-disc space-y-0.5 pl-5 text-[12.5px] text-black">
                          {bullets.map((b, bIdx) => (
                            <li key={`org-${idx}-b-${bIdx}`}>{b}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Keterampilan */}
          {cleanSkills.length > 0 && (
            <section className="pt-1">
              <h2 className="border-b border-black pb-1 text-[13px] font-bold tracking-wide text-black">
                {h.skills}
              </h2>
              <p className="mt-2 text-[12.5px] text-black">{cleanSkills.join(', ')}</p>
            </section>
          )}

          {/* Sertifikasi */}
          {nonEmptyCerts.length > 0 && (
            <section className="pt-1">
              <h2 className="border-b border-black pb-1 text-[13px] font-bold tracking-wide text-black">
                {h.certifications}
              </h2>
              <ul className="mt-2 list-disc space-y-0.5 pl-5 text-[12.5px] text-black">
                {nonEmptyCerts.map((cert, idx) => {
                  const line = joinParts([cert.name, cert.issuer, cert.date], ' - ');
                  return <li key={`cert-${idx}`}>{line}</li>;
                })}
              </ul>
            </section>
          )}
        </article>
      )}
    </div>
  );
};
