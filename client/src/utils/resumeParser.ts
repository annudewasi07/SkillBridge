import JSZip from 'jszip';
import { ResumeData } from '../types';

/**
 * Extracts plain text from a DOCX file using JSZip to parse word/document.xml
 */
export async function extractTextFromDocx(file: File): Promise<string> {
  try {
    const zip = new JSZip();
    const contents = await zip.loadAsync(file);
    const xmlFile = contents.file('word/document.xml');
    if (!xmlFile) {
      throw new Error('document.xml not found in DOCX file');
    }
    const xmlText = await xmlFile.async('text');
    
    // Parse XML and extract text elements <w:t>
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
    const textNodes = xmlDoc.getElementsByTagName('w:t');
    
    let extractedText = '';
    const paragraphs = xmlDoc.getElementsByTagName('w:p');
    
    if (paragraphs.length > 0) {
      for (let i = 0; i < paragraphs.length; i++) {
        const pNodes = paragraphs[i].getElementsByTagName('w:t');
        let pText = '';
        for (let j = 0; j < pNodes.length; j++) {
          pText += pNodes[j].textContent || '';
        }
        if (pText.trim()) {
          extractedText += pText.trim() + '\n';
        }
      }
    } else {
      for (let i = 0; i < textNodes.length; i++) {
        extractedText += textNodes[i].textContent + ' ';
      }
    }
    return extractedText;
  } catch (err) {
    console.warn('JSZip docx extraction failed, using fallback reader:', err);
    const text = await file.text();
    return text.replace(/<[^>]+>/g, ' ');
  }
}

/**
 * Extracts text content from PDF binary using text streams / pattern matching
 */
export async function extractTextFromPdf(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  let rawString = '';
  
  // Convert bytes to string safely
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    rawString += String.fromCharCode.apply(null, Array.from(chunk));
  }

  // Find PDF text streams (Tj, TJ, BT...ET blocks)
  const extractedLines: string[] = [];
  const textMatches = rawString.match(/\(([^)]+)\)\s*Tj|\[([^\]]+)\]\s*TJ/g);

  if (textMatches && textMatches.length > 0) {
    textMatches.forEach((match) => {
      const cleaned = match
        .replace(/^\(/, '')
        .replace(/\)\s*Tj$/, '')
        .replace(/^\[/, '')
        .replace(/\]\s*TJ$/, '')
        .replace(/\\(\d{3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)))
        .replace(/\\(.)/g, '$1')
        .replace(/\([^)]*\)/g, (m) => m.slice(1, -1));
      
      const words = cleaned.split(/\s+/).filter(Boolean);
      if (words.length > 0) {
        extractedLines.push(words.join(' '));
      }
    });
  }

  if (extractedLines.length < 5) {
    // Fallback: extract readable ascii sequences of length >= 3
    const asciiMatches = rawString.match(/[\x20-\x7E\s]{4,}/g) || [];
    asciiMatches.forEach((line) => {
      const trimmed = line.trim();
      if (
        trimmed.length > 3 &&
        !trimmed.startsWith('%PDF') &&
        !trimmed.includes('obj') &&
        !trimmed.includes('endobj') &&
        !trimmed.includes('stream')
      ) {
        extractedLines.push(trimmed);
      }
    });
  }

  return extractedLines.join('\n');
}

/**
 * Main parser function to convert raw text into a structured ResumeData object
 */
export function parseResumeText(rawText: string, fileName: string = ''): ResumeData {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // 1. Extract Contact Info
  const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0] : '';

  const phoneMatch = rawText.match(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\+?\d{10,12}/);
  const phone = phoneMatch ? phoneMatch[0] : '';

  const linkedinMatch = rawText.match(/(https?:\/\/)?(www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const linkedin = linkedinMatch ? linkedinMatch[0].replace(/^https?:\/\//, '') : '';

  const githubMatch = rawText.match(/(https?:\/\/)?(www\.)?github\.com\/[a-zA-Z0-9_-]+/i);
  const github = githubMatch ? githubMatch[0].replace(/^https?:\/\//, '') : '';

  // Extract Name (first non-header non-contact line)
  let name = '';
  for (const line of lines) {
    if (
      line.length > 2 &&
      line.length < 40 &&
      !line.includes('@') &&
      !line.includes('http') &&
      !line.toLowerCase().includes('resume') &&
      !line.toLowerCase().includes('curriculum') &&
      !line.toLowerCase().includes('cv') &&
      !/\d{5,}/.test(line)
    ) {
      name = line;
      break;
    }
  }
  if (!name) {
    name = fileName.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ') || 'Uploaded Candidate';
  }

  // Location heuristics
  let location = '';
  const locationLine = lines.find(
    (l) =>
      /([A-Z][a-z]+,\s*[A-Z][a-z]+)|(Bangalore|Vellore|Mumbai|Delhi|Hyderabad|Pune|Chennai|New York|San Francisco|London|California|Texas|Seattle|India|USA)/i.test(l) &&
      !l.includes('@') &&
      l.length < 50
  );
  if (locationLine) {
    location = locationLine;
  }

  // 2. Identify Sections
  const sectionHeaders = {
    summary: ['summary', 'profile', 'objective', 'about me', 'professional summary'],
    skills: ['skills', 'technical skills', 'core competencies', 'technologies', 'tools'],
    education: ['education', 'academic background', 'qualifications', 'education & credentials'],
    projects: ['projects', 'portfolio', 'personal projects', 'key projects', 'featured projects'],
    experience: ['experience', 'work experience', 'employment', 'internships', 'work history'],
    certifications: ['certifications', 'certificates', 'licenses', 'courses'],
    achievements: ['achievements', 'awards', 'honors', 'accomplishments']
  };

  const sectionBuckets: Record<string, string[]> = {
    summary: [],
    skills: [],
    education: [],
    projects: [],
    experience: [],
    certifications: [],
    achievements: []
  };

  let currentSection = 'summary';

  lines.forEach((line) => {
    const lineLower = line.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();

    // Check if line matches a section header
    let matchedHeader = false;
    for (const [key, keywords] of Object.entries(sectionHeaders)) {
      if (keywords.some((kw) => lineLower === kw || lineLower.startsWith(kw + ':') || lineLower === `${kw}s`)) {
        currentSection = key;
        matchedHeader = true;
        break;
      }
    }

    if (!matchedHeader && line) {
      sectionBuckets[currentSection].push(line);
    }
  });

  // 3. Process Summary (only keep actual extracted text — never fabricate summary)
  const summary = sectionBuckets.summary.join(' ').slice(0, 350);

  // 4. Process Skills
  let skills: string[] = [];
  const rawSkillsText = sectionBuckets.skills.join(', ');
  if (rawSkillsText) {
    skills = rawSkillsText
      .split(/[,•|·;\n]+/)
      .map((s) => s.trim().replace(/^[-*•]\s*/, ''))
      .filter((s) => s.length > 1 && s.length < 35 && !/skills|technical/i.test(s));
  }
  if (skills.length === 0) {
    // Only extract known technical terms genuinely found in raw text (boundary-safe)
    const knownSkills = [
      'React.js', 'React', 'TypeScript', 'JavaScript', 'Node.js', 'Express.js', 'Express',
      'Python', 'Java', 'C++', 'SQL', 'PostgreSQL', 'MongoDB', 'Docker', 'AWS', 'Git',
      'HTML', 'CSS', 'Tailwind CSS', 'REST API', 'GraphQL', 'Redux', 'System Design'
    ];
    skills = knownSkills.filter((sk) => new RegExp(`(?:^|[^a-z0-9])${sk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:$|[^a-z0-9])`, 'i').test(rawText));
  }

  // 5. Process Education (no synthetic university/CGPA fabrication)
  const education: ResumeData['education'] = [];
  const eduLines = sectionBuckets.education;
  if (eduLines.length > 0) {
    let currentEdu = { degree: '', institution: '', year: '', cgpa: '' };
    eduLines.forEach((line) => {
      if (/(b\.tech|b\.s|b\.e|m\.tech|m\.s|bachelor|master|degree|diploma|phd)/i.test(line)) {
        if (currentEdu.degree) education.push(currentEdu);
        currentEdu = { degree: line, institution: '', year: '', cgpa: '' };
      } else if (/(university|institute|college|school|vit|iit|nit)/i.test(line)) {
        currentEdu.institution = line;
      } else if (/\b(20\d{2}\s*[-–]\s*20\d{2}|20\d{2})\b/.test(line)) {
        currentEdu.year = line.match(/\b(20\d{2}\s*[-–]\s*20\d{2}|20\d{2})\b/)?.[0] || '';
      } else if (/(cgpa|gpa|marks|grade|\d\.\d\s*\/\s*10)/i.test(line)) {
        currentEdu.cgpa = line;
      }
    });
    if (currentEdu.degree) education.push(currentEdu);
  }

  // 6. Process Projects (no synthetic project fabrication)
  const projects: ResumeData['projects'] = [];
  const projLines = sectionBuckets.projects;
  if (projLines.length > 0) {
    let currentProj = { title: '', description: '', techStack: '', link: '' };
    projLines.forEach((line) => {
      if (line.startsWith('http') || line.includes('github.com')) {
        currentProj.link = line;
      } else if (/(tech|built with|stack):/i.test(line)) {
        currentProj.techStack = line.replace(/(tech|built with|stack):/i, '').trim();
      } else if (!currentProj.title && line.length < 60) {
        if (currentProj.description) projects.push(currentProj);
        currentProj = { title: line.replace(/^[-*•]\s*/, ''), description: '', techStack: '', link: '' };
      } else {
        currentProj.description += (currentProj.description ? ' ' : '') + line;
      }
    });
    if (currentProj.title) projects.push(currentProj);
  }

  // 7. Process Experience (no synthetic internship fabrication)
  const experience: ResumeData['experience'] = [];
  const expLines = sectionBuckets.experience;
  if (expLines.length > 0) {
    let currentExp = { title: '', company: '', duration: '', highlights: '' };
    expLines.forEach((line) => {
      if (/\b(20\d{2}|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|Present)\b/i.test(line) && /\d/.test(line) && line.length < 40) {
        currentExp.duration = line;
      } else if (!currentExp.title && line.length < 50) {
        if (currentExp.highlights) experience.push(currentExp);
        currentExp = { title: line.replace(/^[-*•]\s*/, ''), company: '', duration: '', highlights: '' };
      } else if (!currentExp.company && line.length < 50 && !line.startsWith('-')) {
        currentExp.company = line;
      } else {
        currentExp.highlights += (currentExp.highlights ? ' ' : '') + line;
      }
    });
    if (currentExp.title) experience.push(currentExp);
  }

  // 8. Process Certifications & Achievements (only genuinely parsed entries)
  const certifications = sectionBuckets.certifications.map((c) => c.replace(/^[-*•]\s*/, '')).filter(Boolean);
  const achievements = sectionBuckets.achievements.map((a) => a.replace(/^[-*•]\s*/, '')).filter(Boolean);

  // Calculate honest baseline score from extracted data only (zero artificial floor)
  const hasExtracted = skills.length > 0 || projects.length > 0 || experience.length > 0 || summary.length > 0;
  let atsScore = 0;
  if (hasExtracted) {
    atsScore = Math.min(
      94,
      Math.min(40, skills.length * 6) +
        Math.min(25, projects.length * 12) +
        Math.min(20, experience.length * 15) +
        (email ? 10 : 0) +
        (education.length > 0 ? 5 : 0)
    );
  }

  return {
    personalInfo: {
      name,
      email,
      phone,
      location: location || '',
      linkedin: linkedin || '',
      github: github || '',
      summary
    },
    education,
    skills,
    projects,
    experience,
    certifications,
    achievements,
    atsScore
  };
}

/**
 * Full file processing wrapper that accepts a File and returns parsed ResumeData
 */
export async function parseResumeFile(file: File): Promise<ResumeData> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  let rawText = '';

  if (extension === 'docx') {
    rawText = await extractTextFromDocx(file);
  } else if (extension === 'pdf') {
    rawText = await extractTextFromPdf(file);
  } else {
    rawText = await file.text();
  }

  return parseResumeText(rawText, file.name);
}
