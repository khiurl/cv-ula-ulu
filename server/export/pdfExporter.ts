import PDFDocument from 'pdfkit';
import type { CvData } from '../../src/shared/cvSchema';
import { getCvSectionLabels } from './labels';

/**
 * Strips non-printable control characters and normalizes characters
 * outside WinAnsiEncoding safely so standard PDF Helvetica renders cleanly.
 */
function sanitizePdfText(input: string): string {
  return input
    .replace(/\u00a0/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u2013/g, '-')
    .replace(/\u2014/g, ' - ')
    .replace(/\u2022/g, '-')
    .replace(/[\r\t]+/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '')
    .trim();
}

function joinNonEmpty(parts: Array<string | undefined>, separator = ' | '): string {
  return parts
    .map((p) => sanitizePdfText(p ?? ''))
    .filter((p) => p.length > 0)
    .join(separator);
}

function formatDateRange(start: string, end: string): string {
  const s = sanitizePdfText(start);
  const e = sanitizePdfText(end);
  if (s && e) return `${s} - ${e}`;
  return s || e;
}

export async function generateCvPdfBuffer(cv: CvData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4', // 595.28 x 841.89 pt
        margin: 48,
        info: {
          Title: sanitizePdfText(cv.personalInfo.fullName || 'ATS CV'),
          Author: sanitizePdfText(cv.personalInfo.fullName || 'NaskahCV'),
          Creator: 'NaskahCV ATS-Friendly Generator',
        },
      });

      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      const labels = getCvSectionLabels(cv.language);
      const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
      const bottomLimit = doc.page.height - doc.page.margins.bottom;

      const ensureSpace = (neededHeight: number) => {
        if (doc.y + neededHeight > bottomLimit) {
          doc.addPage();
        }
      };

      const renderSectionHeading = (title: string) => {
        ensureSpace(44);
        doc.moveDown(0.65);
        doc
          .font('Helvetica-Bold')
          .fontSize(10.5)
          .fillColor('#000000')
          .text(title, { width: pageWidth });
        const lineY = doc.y + 2;
        doc
          .moveTo(doc.page.margins.left, lineY)
          .lineTo(doc.page.margins.left + pageWidth, lineY)
          .lineWidth(0.75)
          .strokeColor('#111111')
          .stroke();
        doc.y = lineY + 6;
      };

      const renderBullets = (items: string[]) => {
        for (const bullet of items) {
          const clean = sanitizePdfText(bullet);
          if (!clean) continue;
          ensureSpace(24);
          doc
            .font('Helvetica')
            .fontSize(9.5)
            .fillColor('#000000')
            .text(`-  ${clean}`, doc.page.margins.left + 8, doc.y, {
              width: pageWidth - 8,
              lineGap: 2,
            });
        }
      };

      // 1. Personal Info Header (in document body, single-column)
      const fullName = sanitizePdfText(cv.personalInfo.fullName);
      if (fullName) {
        doc
          .font('Helvetica-Bold')
          .fontSize(17)
          .fillColor('#000000')
          .text(fullName, { width: pageWidth });
      }

      const contactLine1 = joinNonEmpty([
        cv.personalInfo.email,
        cv.personalInfo.phone,
        cv.personalInfo.address,
      ]);
      const contactLine2 = joinNonEmpty([
        cv.personalInfo.linkedin,
        cv.personalInfo.portfolio,
      ]);

      if (contactLine1) {
        doc
          .font('Helvetica')
          .fontSize(9.5)
          .fillColor('#111111')
          .text(contactLine1, { width: pageWidth });
      }
      if (contactLine2) {
        doc
          .font('Helvetica')
          .fontSize(9.5)
          .fillColor('#111111')
          .text(contactLine2, { width: pageWidth });
      }

      // 2. Professional Summary
      const summary = sanitizePdfText(cv.summary);
      if (summary) {
        renderSectionHeading(labels.summary);
        doc
          .font('Helvetica')
          .fontSize(9.5)
          .fillColor('#000000')
          .text(summary, { width: pageWidth, lineGap: 2 });
      }

      // 3. Work Experience
      const nonEmptyExp = cv.experience.filter(
        (e) => e.company.trim() || e.position.trim() || e.description.length > 0
      );
      if (nonEmptyExp.length > 0) {
        renderSectionHeading(labels.experience);
        for (const item of nonEmptyExp) {
          ensureSpace(36);
          const titleLine = joinNonEmpty([item.position, item.company], ' - ');
          const metaLine = joinNonEmpty([
            formatDateRange(item.startDate, item.endDate),
            item.location,
          ]);
          if (titleLine) {
            doc
              .font('Helvetica-Bold')
              .fontSize(10)
              .fillColor('#000000')
              .text(titleLine, { width: pageWidth });
          }
          if (metaLine) {
            doc
              .font('Helvetica')
              .fontSize(9)
              .fillColor('#222222')
              .text(metaLine, { width: pageWidth });
          }
          renderBullets(item.description);
          doc.moveDown(0.35);
        }
      }

      // 4. Education
      const nonEmptyEdu = cv.education.filter(
        (e) => e.institution.trim() || e.degree.trim() || e.field.trim()
      );
      if (nonEmptyEdu.length > 0) {
        renderSectionHeading(labels.education);
        for (const item of nonEmptyEdu) {
          ensureSpace(34);
          const degreeField = joinNonEmpty([item.degree, item.field], ', ');
          const titleLine = joinNonEmpty([item.institution, degreeField], ' - ');
          const metaLine = joinNonEmpty([
            formatDateRange(item.startDate, item.endDate),
            item.location,
          ]);
          if (titleLine) {
            doc
              .font('Helvetica-Bold')
              .fontSize(10)
              .fillColor('#000000')
              .text(titleLine, { width: pageWidth });
          }
          if (metaLine) {
            doc
              .font('Helvetica')
              .fontSize(9)
              .fillColor('#222222')
              .text(metaLine, { width: pageWidth });
          }
          renderBullets(item.description);
          doc.moveDown(0.35);
        }
      }

      // 5. Projects
      const nonEmptyProj = cv.projects.filter(
        (p) => p.name.trim() || p.description.length > 0
      );
      if (nonEmptyProj.length > 0) {
        renderSectionHeading(labels.projects);
        for (const item of nonEmptyProj) {
          ensureSpace(34);
          const titleLine = joinNonEmpty([item.name, item.role], ' - ');
          const dateLine = formatDateRange(item.startDate, item.endDate);
          if (titleLine) {
            doc
              .font('Helvetica-Bold')
              .fontSize(10)
              .fillColor('#000000')
              .text(titleLine, { width: pageWidth });
          }
          if (dateLine) {
            doc
              .font('Helvetica')
              .fontSize(9)
              .fillColor('#222222')
              .text(dateLine, { width: pageWidth });
          }
          renderBullets(item.description);
          if (item.technologies.length > 0) {
            const techLine = `${labels.technologiesPrefix}: ${joinNonEmpty(item.technologies, ', ')}`;
            doc
              .font('Helvetica')
              .fontSize(9)
              .fillColor('#111111')
              .text(techLine, doc.page.margins.left + 8, doc.y, {
                width: pageWidth - 8,
              });
          }
          doc.moveDown(0.35);
        }
      }

      // 6. Organizations
      const nonEmptyOrg = cv.organizations.filter(
        (o) => o.name.trim() || o.role.trim() || o.description.length > 0
      );
      if (nonEmptyOrg.length > 0) {
        renderSectionHeading(labels.organizations);
        for (const item of nonEmptyOrg) {
          ensureSpace(34);
          const titleLine = joinNonEmpty([item.role, item.name], ' - ');
          const dateLine = formatDateRange(item.startDate, item.endDate);
          if (titleLine) {
            doc
              .font('Helvetica-Bold')
              .fontSize(10)
              .fillColor('#000000')
              .text(titleLine, { width: pageWidth });
          }
          if (dateLine) {
            doc
              .font('Helvetica')
              .fontSize(9)
              .fillColor('#222222')
              .text(dateLine, { width: pageWidth });
          }
          renderBullets(item.description);
          doc.moveDown(0.35);
        }
      }

      // 7. Skills
      const cleanSkills = cv.skills.map(sanitizePdfText).filter(Boolean);
      if (cleanSkills.length > 0) {
        renderSectionHeading(labels.skills);
        doc
          .font('Helvetica')
          .fontSize(9.5)
          .fillColor('#000000')
          .text(cleanSkills.join(', '), { width: pageWidth, lineGap: 2 });
      }

      // 8. Certifications
      const nonEmptyCerts = cv.certifications.filter((c) => c.name.trim());
      if (nonEmptyCerts.length > 0) {
        renderSectionHeading(labels.certifications);
        for (const cert of nonEmptyCerts) {
          const line = joinNonEmpty([cert.name, cert.issuer, cert.date], ' - ');
          if (line) {
            ensureSpace(20);
            doc
              .font('Helvetica')
              .fontSize(9.5)
              .fillColor('#000000')
              .text(`-  ${line}`, doc.page.margins.left + 8, doc.y, {
                width: pageWidth - 8,
              });
          }
        }
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
