const { extractSkills, skillsDictionary } = require('./skillExtractor');

const INDUSTRY_KEYWORDS = [
  'REST API', 'Microservices', 'Agile', 'CI/CD', 'Unit Testing', 'System Design',
  'Data Structures', 'Algorithms', 'OOP', 'Cloud', 'GraphQL', 'Next.js',
  'Tailwind CSS', 'Spring Boot', 'TypeScript', 'Docker', 'Kubernetes', 'AWS',
  'PostgreSQL', 'MongoDB', 'Redis', 'Git'
];

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const extractIndustryKeywords = (text = '') => {
  const found = [];
  for (const kw of INDUSTRY_KEYWORDS) {
    const regex = new RegExp(`\\b${escapeRegex(kw)}\\b`, 'i');
    if (regex.test(text)) {
      found.push(kw);
    }
  }
  return found;
};

/**
 * Computes a comprehensive, deterministic ATS score, skill gap, and actionable
 * improvement suggestions from real parsed resume text and live DB job requirements.
 */
const analyzeResumeATS = (extractedText = '', extractedSkills = [], jobs = []) => {
  const text = String(extractedText || '');
  const lower = text.toLowerCase();
  const words = text.trim() ? text.trim().split(/\s+/) : [];
  const wordCount = words.length;

  const skills = Array.isArray(extractedSkills) && extractedSkills.length > 0
    ? extractedSkills
    : extractSkills(text);

  const industryKeywords = extractIndustryKeywords(text);

  // Section & structural signals
  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text);
  const hasPhone = /(\+?\d[\d\s\-()]{8,14}\d)/.test(text);
  const hasLinks = /(github\.com|linkedin\.com|portfolio|behance|gitlab|https?:\/\/)/i.test(lower);
  const hasSummary = /\b(summary|objective|profile|about me)\b/i.test(text);
  const hasEducation = /\b(education|b\.?tech|b\.?e\.?|b\.?sc|m\.?tech|m\.?sc|mca|bca|bachelor|master|university|college|cgpa|gpa)\b/i.test(text);
  const hasExperience = /\b(experience|employment|internship|intern|worked at|work history|engineer at|developer at)\b/i.test(text);
  const hasProjects = /\b(projects?|built|developed|architected|implemented|designed|deployed)\b/i.test(text);
  const hasMetrics = /(\d+%|\d+\+|\d+x|\b\d{2,}\s*(users|requests|ms|clients|apis|customers|transactions))/i.test(text);
  const hasActionVerbs = /\b(built|designed|implemented|optimized|reduced|increased|led|launched|automated|managed|created|developed)\b/i.test(text);

  // 1. Keyword Score (0 - 30)
  const keywordSignals = skills.length + industryKeywords.length * 0.6;
  const keywordScore = Math.min(30, Math.round((keywordSignals / 14) * 30));

  // 2. Domain Skills Balance Score (0 - 25)
  const domainBreakdown = Object.entries(skillsDictionary).map(([key, dictList]) => {
    const labelMap = {
      programming: 'Programming',
      webDevelopment: 'Web Frameworks',
      database: 'Databases',
      tools: 'Cloud & DevOps',
    };
    const matched = dictList.filter((d) =>
      skills.some((s) => s.toLowerCase() === d.toLowerCase())
    );
    return {
      key,
      category: labelMap[key] || key,
      available: matched,
      totalInCategory: dictList.length,
      percent: Math.round((matched.length / dictList.length) * 100),
    };
  });
  const coveredDomains = domainBreakdown.filter((d) => d.available.length > 0).length;
  const skillsScore = Math.min(25, Math.round(((skills.length / 10) * 15) + ((coveredDomains / 4) * 10)));

  // 3. Education Score (0 - 15)
  const hasDegreeKeywords = /\b(b\.?tech|b\.?e\.?|b\.?sc|m\.?tech|mca|bca|bachelor|master|engineering|computer science)\b/i.test(text);
  const hasGradYear = /\b(19\d{2}|20[0-3]\d)\b/.test(text);
  const educationScore = (hasEducation ? 8 : 0) + (hasDegreeKeywords ? 4 : 0) + (hasGradYear ? 3 : 0);

  // 4. Experience & Impact Score (0 - 20)
  const experienceScore =
    (hasExperience ? 7 : 0) +
    (hasProjects ? 5 : 0) +
    (hasActionVerbs ? 4 : 0) +
    (hasMetrics ? 4 : 0);

  // 5. Formatting & Contact Completeness (0 - 10)
  const wordLengthGood = wordCount >= 180 && wordCount <= 1100;
  const formattingScore =
    (hasEmail ? 3 : 0) +
    (hasPhone ? 2 : 0) +
    (hasLinks ? 2 : 0) +
    (hasSummary ? 1 : 0) +
    (wordLengthGood ? 2 : wordCount >= 100 ? 1 : 0);

  const atsScore = Math.min(100, keywordScore + skillsScore + educationScore + experienceScore + formattingScore);

  // Identify missing high-demand skills & keywords from actual DB jobs
  const jobSkillDemand = {};
  (jobs || []).forEach((job) => {
    (job.requiredSkills || []).forEach((reqSkill) => {
      jobSkillDemand[reqSkill] = (jobSkillDemand[reqSkill] || 0) + 1;
    });
  });

  const userSkillsLower = new Set(skills.map((s) => s.toLowerCase()));
  const missingSkillsRanked = Object.entries(jobSkillDemand)
    .filter(([skill]) => !userSkillsLower.has(skill.toLowerCase()))
    .sort((a, b) => b[1] - a[1])
    .map(([skill, demandCount]) => ({ skill, demandCount }));

  const missingKeywords = missingSkillsRanked.slice(0, 10).map((m) => m.skill);

  // Also add missing industry keywords if none from jobs
  const missingGeneralKeywords = INDUSTRY_KEYWORDS.filter(
    (kw) => !userSkillsLower.has(kw.toLowerCase()) && !industryKeywords.includes(kw)
  ).slice(0, 6);

  // Categorized Improvement Feedback (does NOT alter original resume)
  const weakSections = [];
  if (!hasSummary) weakSections.push('Professional Summary / Career Objective section is missing or not clearly labeled.');
  if (!hasExperience) weakSections.push('Work Experience / Internship section lacks clear role headings or date ranges.');
  if (!hasProjects) weakSections.push('Projects section needs clearer implementation details (stack used, problem solved, outcomes).');
  if (coveredDomains <= 2) weakSections.push('Technical Skills coverage is narrow—missing breadth across databases or Cloud/DevOps tooling.');

  const missingInformation = [];
  if (!hasEmail) missingInformation.push('Email address was not clearly detected in plain text.');
  if (!hasPhone) missingInformation.push('Phone number was not detected—add a reachable contact number in the header.');
  if (!hasLinks) missingInformation.push('GitHub, LinkedIn, or portfolio URL was not detected.');
  if (!hasEducation) missingInformation.push('Education details (degree, institution, graduation year) could not be clearly parsed.');
  if (!hasMetrics) missingInformation.push('Quantified impact metrics (percentages, user counts, latency/time savings) are missing.');

  const grammarAndFormatting = [];
  if (wordCount < 180) {
    grammarAndFormatting.push(`Resume text is quite short (${wordCount} words). Aim for 300–650 words so ATS parsers capture sufficient context.`);
  } else if (wordCount > 1100) {
    grammarAndFormatting.push(`Resume text is dense (${wordCount} words). Tighten bullet points to keep it concise (1–2 pages).`);
  } else {
    grammarAndFormatting.push(`Healthy document length (${wordCount} words) for ATS parsing.`);
  }
  if (!hasActionVerbs) {
    grammarAndFormatting.push('Start bullet points with strong action verbs ("Built", "Architected", "Reduced", "Automated") instead of passive phrasing.');
  }
  if (text.includes('  ') && !hasSummary) {
    grammarAndFormatting.push('Use standard single-column headings ("Summary", "Experience", "Projects", "Skills", "Education") to avoid ATS column misreads.');
  }

  const summaryImprovements = [];
  if (!hasSummary) {
    const topTwo = skills.slice(0, 3).join(', ') || 'your core stack';
    summaryImprovements.push(`Add a 2–3 line Professional Summary at the top highlighting your target role, experience level, and core stack (${topTwo}).`);
  } else {
    summaryImprovements.push('Tailor your Professional Summary with 2–3 measurable achievements and keywords from your target job description.');
  }

  const skillsImprovements = [];
  if (missingSkillsRanked.length > 0) {
    const top3 = missingSkillsRanked.slice(0, 3).map((m) => `${m.skill} (${m.demandCount} roles)`).join(', ');
    skillsImprovements.push(`High-demand skills missing from your resume: ${top3}. Add them only if you have hands-on experience, or prioritize learning them.`);
  }
  const emptyDomains = domainBreakdown.filter((d) => d.available.length === 0).map((d) => d.category);
  if (emptyDomains.length > 0) {
    skillsImprovements.push(`Consider building projects that demonstrate skills in: ${emptyDomains.join(', ')}.`);
  }

  const actionableRecommendations = [
    ...summaryImprovements,
    ...skillsImprovements.slice(0, 2),
    ...(!hasMetrics ? ['Rewrite at least 3 project/experience bullets using the "Action + Tool + Quantified Result" formula (e.g., "Reduced query latency by 35% using Redis caching").'] : []),
    ...(!hasLinks ? ['Add clickable GitHub and LinkedIn links in your contact header.'] : []),
  ];

  const tier = atsScore >= 80 ? 'Excellent ATS Fit' : atsScore >= 60 ? 'Good ATS Fit' : atsScore >= 40 ? 'Moderate ATS Fit' : 'Needs Improvement';
  const overallSummary = `Your resume scored ${atsScore}/100 (${tier}) with ${skills.length} verified technical skills across ${coveredDomains}/4 domains and ${wordCount} parsed words.`;

  return {
    atsScore,
    tier,
    wordCount,
    overallSummary,
    breakdown: {
      keywords: { score: keywordScore, max: 30 },
      skills: { score: skillsScore, max: 25 },
      education: { score: educationScore, max: 15 },
      experience: { score: experienceScore, max: 20 },
      formatting: { score: formattingScore, max: 10 },
    },
    detectedSections: {
      contact: hasEmail || hasPhone,
      email: hasEmail,
      phone: hasPhone,
      links: hasLinks,
      summary: hasSummary,
      education: hasEducation,
      experience: hasExperience,
      projects: hasProjects,
      metrics: hasMetrics,
    },
    domainBreakdown,
    availableSkills: skills,
    industryKeywords,
    missingKeywords,
    missingGeneralKeywords,
    skillGap: {
      availableSkills: skills,
      missingSkills: missingSkillsRanked.slice(0, 12).map((m) => m.skill),
      suggestedToLearn: missingSkillsRanked.slice(0, 6),
    },
    improvements: {
      weakSections,
      missingInformation,
      grammarAndFormatting,
      summaryImprovements,
      skillsImprovements,
      actionableRecommendations,
    },
  };
};

module.exports = {
  analyzeResumeATS,
};
