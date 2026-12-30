import { Document, Packer, Paragraph, TextRun, AlignmentType, HeadingLevel, BorderStyle } from 'docx';
import { ResumeData } from '../types';

/**
 * Generates and downloads a cleanly formatted Microsoft Word (.docx) document from ResumeData
 */
export async function exportResumeToDocx(resume: ResumeData): Promise<void> {
  const children: Paragraph[] = [];

  // Helper for Section Headings
  const createSectionHeader = (title: string) => {
    return new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 200, after: 80 },
      border: {
        bottom: {
          color: '333333',
          space: 1,
          style: BorderStyle.SINGLE,
          size: 6
        }
      },
      children: [
        new TextRun({
          text: title.toUpperCase(),
          bold: true,
          size: 22, // 11pt
          color: '1E293B',
          font: 'Arial'
        })
      ]
    });
  };

  // 1. Header Name & Contact Info
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: resume.personalInfo.name || 'Candidate Name',
          bold: true,
          size: 32, // 16pt
          color: '0F172A',
          font: 'Arial'
        })
      ]
    })
  );

  const contactLine = [
    resume.personalInfo.email,
    resume.personalInfo.phone,
    resume.personalInfo.location
  ]
    .filter(Boolean)
    .join('  •  ');

  if (contactLine) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 40 },
        children: [
          new TextRun({
            text: contactLine,
            size: 19, // 9.5pt
            color: '475569',
            font: 'Arial'
          })
        ]
      })
    );
  }

  const linksLine = [resume.personalInfo.linkedin, resume.personalInfo.github]
    .filter(Boolean)
    .join('  •  ');

  if (linksLine) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 180 },
        children: [
          new TextRun({
            text: linksLine,
            size: 19, // 9.5pt
            color: '1D4ED8',
            font: 'Arial'
          })
        ]
      })
    );
  }

  // 2. Professional Summary
  if (resume.personalInfo.summary) {
    children.push(createSectionHeader('Professional Summary'));
    children.push(
      new Paragraph({
        spacing: { after: 120 },
        children: [
          new TextRun({
            text: resume.personalInfo.summary,
            size: 20, // 10pt
            color: '334155',
            font: 'Arial'
          })
        ]
      })
    );
  }

  // 3. Technical Skills
  if (resume.skills && resume.skills.length > 0) {
    children.push(createSectionHeader('Technical Skills'));
    children.push(
      new Paragraph({
        spacing: { after: 120 },
        children: [
          new TextRun({
            text: 'Core Competencies: ',
            bold: true,
            size: 20,
            color: '0F172A',
            font: 'Arial'
          }),
          new TextRun({
            text: resume.skills.join('  •  '),
            size: 20,
            color: '334155',
            font: 'Arial'
          })
        ]
      })
    );
  }

  // 4. Featured Projects
  if (resume.projects && resume.projects.length > 0) {
    children.push(createSectionHeader('Featured Projects'));
    resume.projects.forEach((project) => {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 40 },
          children: [
            new TextRun({
              text: project.title,
              bold: true,
              size: 21,
              color: '0F172A',
              font: 'Arial'
            }),
            ...(project.link
              ? [
                  new TextRun({
                    text: `  (${project.link})`,
                    size: 19,
                    color: '2563EB',
                    font: 'Arial'
                  })
                ]
              : [])
          ]
        })
      );

      if (project.description) {
        children.push(
          new Paragraph({
            spacing: { after: 40 },
            bullet: { level: 0 },
            children: [
              new TextRun({
                text: project.description,
                size: 20,
                color: '334155',
                font: 'Arial'
              })
            ]
          })
        );
      }

      if (project.techStack) {
        children.push(
          new Paragraph({
            spacing: { after: 100 },
            children: [
              new TextRun({
                text: 'Tech Stack: ',
                bold: true,
                size: 19,
                color: '475569',
                font: 'Arial'
              }),
              new TextRun({
                text: project.techStack,
                size: 19,
                color: '475569',
                font: 'Arial'
              })
            ]
          })
        );
      }
    });
  }

  // 5. Experience
  if (resume.experience && resume.experience.length > 0) {
    children.push(createSectionHeader('Work Experience'));
    resume.experience.forEach((exp) => {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 40 },
          children: [
            new TextRun({
              text: exp.title,
              bold: true,
              size: 21,
              color: '0F172A',
              font: 'Arial'
            }),
            new TextRun({
              text: ` — ${exp.company}`,
              bold: true,
              size: 20,
              color: '334155',
              font: 'Arial'
            }),
            ...(exp.duration
              ? [
                  new TextRun({
                    text: `  [${exp.duration}]`,
                    size: 19,
                    color: '64748B',
                    font: 'Arial'
                  })
                ]
              : [])
          ]
        })
      );

      if (exp.highlights) {
        children.push(
          new Paragraph({
            spacing: { after: 100 },
            bullet: { level: 0 },
            children: [
              new TextRun({
                text: exp.highlights,
                size: 20,
                color: '334155',
                font: 'Arial'
              })
            ]
          })
        );
      }
    });
  }

  // 6. Education
  if (resume.education && resume.education.length > 0) {
    children.push(createSectionHeader('Education'));
    resume.education.forEach((edu) => {
      children.push(
        new Paragraph({
          spacing: { before: 60, after: 40 },
          children: [
            new TextRun({
              text: edu.degree,
              bold: true,
              size: 21,
              color: '0F172A',
              font: 'Arial'
            }),
            new TextRun({
              text: ` — ${edu.institution}`,
              size: 20,
              color: '334155',
              font: 'Arial'
            }),
            ...(edu.year || edu.cgpa
              ? [
                  new TextRun({
                    text: ` (${[edu.cgpa, edu.year].filter(Boolean).join(' | ')})`,
                    size: 19,
                    color: '64748B',
                    font: 'Arial'
                  })
                ]
              : [])
          ]
        })
      );
    });
  }

  // 7. Certifications & Achievements
  const hasCerts = resume.certifications && resume.certifications.length > 0;
  const hasAch = resume.achievements && resume.achievements.length > 0;

  if (hasCerts || hasAch) {
    children.push(createSectionHeader('Certifications & Achievements'));
    if (hasCerts) {
      resume.certifications.forEach((cert) => {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: cert,
                size: 20,
                color: '334155',
                font: 'Arial'
              })
            ]
          })
        );
      });
    }
    if (hasAch) {
      resume.achievements.forEach((ach) => {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: ach,
                size: 20,
                color: '334155',
                font: 'Arial'
              })
            ]
          })
        );
      });
    }
  }

  // Create Document object
  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 720, // 0.5 in
              bottom: 720,
              left: 720,
              right: 720
            }
          }
        },
        children
      }
    ]
  });

  // Pack into blob and trigger download
  const blob = await Packer.toBlob(doc);
  const fileName = `${(resume.personalInfo.name || 'Resume').replace(/[^a-zA-Z0-9]/g, '_')}_ATS_Resume.docx`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
