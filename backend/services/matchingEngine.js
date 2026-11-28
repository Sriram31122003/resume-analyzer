// Intelligent Job Matching Engine Algorithm
const calculateMatch = (userSkills, jobRequiredSkills) => {
  if (!userSkills || !jobRequiredSkills || jobRequiredSkills.length === 0) {
    return { matchedSkills: [], missingSkills: [], matchPercentage: 0 };
  }

  // Convert to lowercase sets for accurate comparison
  const userSkillsLower = new Set(userSkills.map(skill => skill.toLowerCase()));
  
  const matchedSkills = [];
  const missingSkills = [];

  jobRequiredSkills.forEach(reqSkill => {
    if (userSkillsLower.has(reqSkill.toLowerCase())) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  });

  const matchPercentage = Math.round((matchedSkills.length / jobRequiredSkills.length) * 100);

  return {
    matchedSkills,
    missingSkills,
    matchPercentage
  };
};

module.exports = {
  calculateMatch
};
