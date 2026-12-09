import {
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import type { CvData } from '../../src/shared/cvSchema';
import { getCvSectionLabels } from './labels';

function joinNonEmpty(parts: Array<string | undefined>, separator = ' | '): string {
  return parts
    .map((p) => (p ?? '').trim())
    .filter((p) => p.length > 0)
    .join(separator);
}

function formatDateRange(start: string, end: string): string {
  const s = start.trim();
  const e = end.trim();
  if (s && e) return `${s} - ${e}`;
  return s || e;
}

function createSectionHeading(title: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 220, after: 80 },
    border: {
      bottom: {
        color: '111111',
        space: 4,
        style: BorderStyle.SINGLE,
        size: 6,
      },
    },
    children: [
      new TextRun({
        text: title,
        bold: true,
        size: 22, // 11pt
        font: 'Arial',
        color: '000000',
      }),
    ],
  });
}

function createBulletParagraph(text: string): Paragraph {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { before: 20, after: 40 },
    children: [
      new TextRun({
        text: text.trim(),
        size: 20, // 10pt
        font: 'Arial',
        color: '000000',
      }),
    ],
  });
}

export async function generateCvDocxBuffer(cv: CvData): Promise<Buffer> {
  const labels = getCvSectionLabels(cv.language);
  const children: Paragraph[] = [];

  // 1. Personal Info Header
  if (cv.personalInfo.fullName.trim()) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 0, after: 60 },
        children: [
          new TextRun({
            text: cv.personalInfo.fullName.trim(),
            bold: true,
            size: 32, // 16pt
            font: 'Arial',
            color: '000000',
          }),
        ],
      })
    );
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
    children.push(
      new Paragraph({
        spacing: { before: 0, after: 30 },
        children: [
          new TextRun({
            text: contactLine1,
            size: 19,
            font: 'Arial',
            color: '111111',
          }),
        ],
      })
    );
  }

  if (contactLine2) {
    children.push(
      new Paragraph({
        spacing: { before: 0, after: 60 },
        children: [
          new TextRun({
            text: contactLine2,
            size: 19,
            font: 'Arial',
            color: '111111',
          }),
        ],
      })
    );
  }

  // 2. Summary
  if (cv.summary.trim()) {
    children.push(createSectionHeading(labels.summary));
    children.push(
      new Paragraph({
        spacing: { before: 40, after: 80 },
        children: [
          new TextRun({
            text: cv.summary.trim(),
            size: 20,
            font: 'Arial',
            color: '000000',
          }),
        ],
      })
    );
  }

  // 3. Work Experience
  const nonEmptyExp = cv.experience.filter(
    (e) => e.company.trim() || e.position.trim() || e.description.length > 0
  );
  if (nonEmptyExp.length > 0) {
    children.push(createSectionHeading(labels.experience));
    for (const item of nonEmptyExp) {
      const titleLine = joinNonEmpty([item.position, item.company], ' - ');
      const metaLine = joinNonEmpty([
        formatDateRange(item.startDate, item.endDate),
        item.location,
      ]);

      if (titleLine) {
        children.push(
          new Paragraph({
            spacing: { before: 100, after: 20 },
            children: [
              new TextRun({
                text: titleLine,
                bold: true,
                size: 21,
                font: 'Arial',
                color: '000000',
              }),
            ],
          })
        );
      }
      if (metaLine) {
        children.push(
          new Paragraph({
            spacing: { before: 0, after: 40 },
            children: [
              new TextRun({
                text: metaLine,
                size: 18,
                font: 'Arial',
                color: '222222',
              }),
            ],
          })
        );
      }
      for (const desc of item.description) {
        if (desc.trim()) children.push(createBulletParagraph(desc));
      }
    }
  }

  // 4. Education
  const nonEmptyEdu = cv.education.filter(
    (e) => e.institution.trim() || e.degree.trim() || e.field.trim()
  );
  if (nonEmptyEdu.length > 0) {
    children.push(createSectionHeading(labels.education));
    for (const item of nonEmptyEdu) {
      const degreeField = joinNonEmpty([item.degree, item.field], ', ');
      const titleLine = joinNonEmpty([item.institution, degreeField], ' - ');
      const metaLine = joinNonEmpty([
        formatDateRange(item.startDate, item.endDate),
        item.location,
      ]);

      if (titleLine) {
        children.push(
          new Paragraph({
            spacing: { before: 100, after: 20 },
            children: [
              new TextRun({
                text: titleLine,
                bold: true,
                size: 21,
                font: 'Arial',
                color: '000000',
              }),
            ],
          })
        );
      }
      if (metaLine) {
        children.push(
          new Paragraph({
            spacing: { before: 0, after: 40 },
            children: [
              new TextRun({
                text: metaLine,
                size: 18,
                font: 'Arial',
                color: '222222',
              }),
            ],
          })
        );
      }
      for (const desc of item.description) {
        if (desc.trim()) children.push(createBulletParagraph(desc));
      }
    }
  }

  // 5. Projects
  const nonEmptyProj = cv.projects.filter(
    (p) => p.name.trim() || p.description.length > 0
  );
  if (nonEmptyProj.length > 0) {
    children.push(createSectionHeading(labels.projects));
    for (const item of nonEmptyProj) {
      const titleLine = joinNonEmpty([item.name, item.role], ' - ');
      const dateLine = formatDateRange(item.startDate, item.endDate);

      if (titleLine) {
        children.push(
          new Paragraph({
            spacing: { before: 100, after: 20 },
            children: [
              new TextRun({
                text: titleLine,
                bold: true,
                size: 21,
                font: 'Arial',
                color: '000000',
              }),
            ],
          })
        );
      }
      if (dateLine) {
        children.push(
          new Paragraph({
            spacing: { before: 0, after: 40 },
            children: [
              new TextRun({
                text: dateLine,
                size: 18,
                font: 'Arial',
                color: '222222',
              }),
            ],
          })
        );
      }
      for (const desc of item.description) {
        if (desc.trim()) children.push(createBulletParagraph(desc));
      }
      if (item.technologies.length > 0) {
        children.push(
          new Paragraph({
            spacing: { before: 20, after: 40 },
            children: [
              new TextRun({
                text: `${labels.technologiesPrefix}: ${joinNonEmpty(item.technologies, ', ')}`,
                size: 19,
                font: 'Arial',
                color: '111111',
              }),
            ],
          })
        );
      }
    }
  }

  // 6. Organizations
  const nonEmptyOrg = cv.organizations.filter(
    (o) => o.name.trim() || o.role.trim() || o.description.length > 0
  );
  if (nonEmptyOrg.length > 0) {
    children.push(createSectionHeading(labels.organizations));
    for (const item of nonEmptyOrg) {
      const titleLine = joinNonEmpty([item.role, item.name], ' - ');
      const dateLine = formatDateRange(item.startDate, item.endDate);

      if (titleLine) {
        children.push(
          new Paragraph({
            spacing: { before: 100, after: 20 },
            children: [
              new TextRun({
                text: titleLine,
                bold: true,
                size: 21,
                font: 'Arial',
                color: '000000',
              }),
            ],
          })
        );
      }
      if (dateLine) {
        children.push(
          new Paragraph({
            spacing: { before: 0, after: 40 },
            children: [
              new TextRun({
                text: dateLine,
                size: 18,
                font: 'Arial',
                color: '222222',
              }),
            ],
          })
        );
      }
      for (const desc of item.description) {
        if (desc.trim()) children.push(createBulletParagraph(desc));
      }
    }
  }

  // 7. Skills
  const cleanSkills = cv.skills.map((s) => s.trim()).filter(Boolean);
  if (cleanSkills.length > 0) {
    children.push(createSectionHeading(labels.skills));
    children.push(
      new Paragraph({
        spacing: { before: 40, after: 60 },
        children: [
          new TextRun({
            text: cleanSkills.join(', '),
            size: 20,
            font: 'Arial',
            color: '000000',
          }),
        ],
      })
    );
  }

  // 8. Certifications
  const nonEmptyCerts = cv.certifications.filter((c) => c.name.trim());
  if (nonEmptyCerts.length > 0) {
    children.push(createSectionHeading(labels.certifications));
    for (const cert of nonEmptyCerts) {
      const line = joinNonEmpty([cert.name, cert.issuer, cert.date], ' - ');
      if (line) {
        children.push(createBulletParagraph(line));
      }
    }
  }

  const doc = new Document({
    creator: 'NaskahCV ATS-Friendly Generator',
    title: cv.personalInfo.fullName.trim() || 'ATS CV',
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906, // A4 width in twips (210mm)
              height: 16838, // A4 height in twips (297mm)
            },
            margin: {
              top: 1080, // 0.75 inch
              right: 1080,
              bottom: 1080,
              left: 1080,
            },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}
