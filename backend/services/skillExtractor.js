const skillsDictionary = {
  programming: ['Java', 'Python', 'JavaScript', 'C', 'C++', 'Ruby', 'Go', 'PHP', 'Swift', 'TypeScript'],
  webDevelopment: ['HTML', 'CSS', 'React', 'Node.js', 'Express.js', 'Angular', 'Vue.js', 'Django', 'Flask'],
  database: ['MySQL', 'MongoDB', 'PostgreSQL', 'SQLite', 'Oracle', 'Redis'],
  tools: ['Git', 'GitHub', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'Linux', 'Jenkins']
};

const extractSkills = (text = '') => {
  const extractedSkills = new Set();
  const normalizedText = String(text || '')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '')
    .toLowerCase();

  // Combine all skills into one array for searching
  const allSkills = [
    ...skillsDictionary.programming,
    ...skillsDictionary.webDevelopment,
    ...skillsDictionary.database,
    ...skillsDictionary.tools
  ];

  allSkills.forEach(skill => {
    // Escape regex special characters in skill names (e.g., C++, Node.js)
    const escapedSkill = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Use alphanumeric/symbol lookarounds instead of \b so skills with
    // non-word characters (such as C++) match reliably, and "C++" does not
    // falsely match standalone "C".
    const regex = new RegExp(`(?<![a-z0-9_+#])${escapedSkill}(?![a-z0-9_+#])`, 'i');

    if (regex.test(normalizedText)) {
      extractedSkills.add(skill);
    }
  });

  return Array.from(extractedSkills);
};

module.exports = {
  extractSkills,
  skillsDictionary
};
