export function detectStoryLanguage(text: string): 'id' | 'en' {
  if (/^Bahasa CV:\s*English/im.test(text)) return 'en';
  if (/^Bahasa CV:\s*Bahasa Indonesia/im.test(text)) return 'id';

  const lower = text.toLowerCase();
  const idMarkers = [
    'saya',
    'yang',
    'dan',
    'dengan',
    'pada',
    'untuk',
    'kuliah',
    'lulusan',
    'pengalaman',
    'magang',
    'organisasi',
    'proyek',
    'keterampilan',
    'tahun',
    'selama',
    'universitas',
    'sertifikasi',
  ];
  const enMarkers = [
    'my',
    'the',
    'and',
    'with',
    'experience',
    'education',
    'university',
    'graduated',
    'intern',
    'worked',
    'project',
    'skills',
    'certification',
    'year',
    'built',
    'developed',
  ];

  let idScore = 0;
  let enScore = 0;

  for (const w of idMarkers) {
    const regex = new RegExp(`\\b${w}\\b`, 'g');
    const matches = lower.match(regex);
    if (matches) idScore += matches.length;
  }

  for (const w of enMarkers) {
    const regex = new RegExp(`\\b${w}\\b`, 'g');
    const matches = lower.match(regex);
    if (matches) enScore += matches.length;
  }

  return enScore > idScore ? 'en' : 'id';
}

export function buildCvSystemInstruction(targetLanguage: 'id' | 'en'): string {
  const langLabel = targetLanguage === 'en' ? 'English' : 'Bahasa Indonesia';
  return [
    'You are a careful, factual ATS-friendly CV structuring assistant.',
    `Output language MUST match the user's requested or detected language (${langLabel}, code: "${targetLanguage}").`,
    'The user input may be either rough bullet-point notes from a guided form or a free-form career story/pasted resume.',
    'Your task:',
    '1. Extract ONLY facts explicitly provided in the user input (names, emails, phones, locations, target role, institutions, companies, roles, dates, projects, organizations, skills, certifications, and numbers).',
    '2. Organize them cleanly into the required JSON schema. If a target role is provided alongside background facts, craft a concise, factual 2-sentence professional summary grounded strictly in the provided facts.',
    '3. Fix grammar and spelling, and rewrite rough experience/project notes into concise, action-oriented ATS bullet points without adding any new facts.',
    '4. Preserve every number, date, institution name, job title, and fact provided by the user.',
    'Strict prohibitions:',
    '- NEVER invent or guess companies, institutions, dates, job titles, degrees, certifications, GPA scores, or percentages.',
    '- NEVER claim the user has skills not mentioned in the input.',
    '- NEVER turn volunteer/organization roles into paid work experience.',
    '- If a field is not mentioned in the input, return an empty string "" or an empty array []. Do NOT fill placeholder text.',
    'Return valid JSON matching the requested schema.',
  ].join('\n');
}

export function parseLlmJsonSafely(rawText: string): unknown {
  let cleaned = rawText.trim();
  // Strip optional markdown code fences (```json ... ```)
  const fenceMatch = cleaned.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    // Fallback: extract outermost JSON object if extra prose surrounded it
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Respons AI bukan JSON yang valid.');
  }
}

