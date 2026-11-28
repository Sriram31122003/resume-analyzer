const skillsDictionary = {
  programming: ['Java', 'Python', 'JavaScript', 'C', 'C++', 'Ruby', 'Go', 'PHP', 'Swift', 'TypeScript'],
  webDevelopment: ['HTML', 'CSS', 'React', 'Node.js', 'Express.js', 'Angular', 'Vue.js', 'Django', 'Flask'],
  database: ['MySQL', 'MongoDB', 'PostgreSQL', 'SQLite', 'Oracle', 'Redis'],
  tools: ['Git', 'GitHub', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'Linux', 'Jenkins']
};

const extractSkills = (text) => {
  const extractedSkills = new Set();
  const lowerText = text.toLowerCase();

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
    
    // Create regex with word boundaries for exact matching
    const regex = new RegExp(`\\b${escapedSkill}\\b`, 'i');
    
    if (regex.test(lowerText)) {
      extractedSkills.add(skill);
    }
  });

  return Array.from(extractedSkills);
};

module.exports = {
  extractSkills,
  skillsDictionary
};
