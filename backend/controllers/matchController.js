const Job = require('../models/Job');
const Resume = require('../models/Resume');
const JobMatch = require('../models/JobMatch');
const { calculateMatch } = require('../services/matchingEngine');

// @desc    Get job recommendations for the logged in user
// @route   GET /api/matches/recommendations
// @access  Private
const getRecommendations = async (req, res) => {
  try {
    const userId = req.user._id;

    // 1. Get user's resume to extract skills
    const resume = await Resume.findOne({ userId });
    
    if (!resume || !resume.extractedSkills || resume.extractedSkills.length === 0) {
      return res.status(400).json({ message: 'Please upload a resume and extract skills first.' });
    }

    const userSkills = resume.extractedSkills;

    // 2. Get all jobs
    const jobs = await Job.find({});

    // 3. Compute matches for all jobs
    const matchResults = [];

    for (let job of jobs) {
      const matchData = calculateMatch(userSkills, job.requiredSkills);
      
      matchResults.push({
        job,
        matchPercentage: matchData.matchPercentage,
        matchedSkills: matchData.matchedSkills,
        missingSkills: matchData.missingSkills
      });
      
      // Optionally save to DB (we use upsert to create or update)
      await JobMatch.findOneAndUpdate(
        { userId, jobId: job._id },
        { 
          userId, 
          jobId: job._id, 
          matchPercentage: matchData.matchPercentage,
          matchedSkills: matchData.matchedSkills,
          missingSkills: matchData.missingSkills
        },
        { upsert: true, new: true }
      );
    }

    // 4. Sort jobs from Highest Match to Lowest Match
    matchResults.sort((a, b) => b.matchPercentage - a.matchPercentage);

    res.json(matchResults);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Get match percentage for a specific job
// @route   GET /api/matches/:jobId
// @access  Private
const getMatchForJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const match = await JobMatch.findOne({ userId: req.user._id, jobId }).populate('jobId');

    if (!match) {
      return res.status(404).json({ message: 'Match data not found. Please refresh recommendations.' });
    }

    res.json(match);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

module.exports = {
  getRecommendations,
  getMatchForJob
};
