const Resume = require('../models/Resume');
const Job = require('../models/Job');
const User = require('../models/User');
const { parsePDF } = require('../services/resumeParser');
const { extractSkills } = require('../services/skillExtractor');
const { analyzeResumeATS } = require('../services/atsAnalyzer');
const { calculateMatch } = require('../services/matchingEngine');
const { generateATSReportPDF } = require('../services/reportGenerator');
const fs = require('fs');

// @desc    Upload & Parse Resume (also computes ATS analysis)
// @route   POST /api/resume/upload
// @access  Private
const uploadResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a PDF file' });
    }

    const filePath = req.file.path;
    const fileName = req.file.originalname;

    let extractedText = '';
    try {
      extractedText = await parsePDF(filePath);
    } catch (parseErr) {
      console.error('PDF Parse Error:', parseErr.message);
      return res.status(400).json({ message: 'Failed to parse PDF file. Please ensure it is a valid text-based PDF.' });
    }

    const extractedSkills = extractSkills(extractedText);

    if (!extractedSkills || extractedSkills.length === 0) {
      return res.status(400).json({
        message: 'No technical skills could be found in this document. Please ensure you are uploading a valid resume containing your technical skills.'
      });
    }

    const jobs = await Job.find({}).select('title company requiredSkills');
    const atsAnalysis = analyzeResumeATS(extractedText, extractedSkills, jobs);

    let resume = await Resume.findOne({ userId: req.user._id });

    if (resume) {
      if (resume.filePath && fs.existsSync(resume.filePath)) {
        fs.unlinkSync(resume.filePath);
      }

      resume.fileName = fileName;
      resume.filePath = filePath;
      resume.extractedText = extractedText;
      resume.extractedSkills = extractedSkills;
      resume.atsAnalysis = atsAnalysis;
      resume.lastAnalyzedAt = new Date();
      await resume.save();
    } else {
      resume = await Resume.create({
        userId: req.user._id,
        fileName,
        filePath,
        extractedText,
        extractedSkills,
        atsAnalysis,
        lastAnalyzedAt: new Date()
      });
    }

    res.status(201).json({
      message: 'Resume uploaded and analyzed successfully',
      resume: {
        _id: resume._id,
        fileName: resume.fileName,
        extractedSkills: resume.extractedSkills,
        atsAnalysis: resume.atsAnalysis
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message || 'Server Error' });
  }
};

// @desc    Get user's resume
// @route   GET /api/resume/my-resume
// @access  Private
const getMyResume = async (req, res) => {
  try {
    const resume = await Resume.findOne({ userId: req.user._id });

    if (!resume) {
      return res.status(404).json({ message: 'No resume found for this user' });
    }

    if (!resume.atsAnalysis) {
      const jobs = await Job.find({}).select('title company requiredSkills');
      resume.atsAnalysis = analyzeResumeATS(resume.extractedText, resume.extractedSkills, jobs);
      resume.lastAnalyzedAt = new Date();
      await resume.save();
    }

    res.json(resume);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get live ATS analysis, skill gap, and improvement suggestions
// @route   GET /api/resume/ats-analysis
// @access  Private
const getATSAnalysis = async (req, res) => {
  try {
    const resume = await Resume.findOne({ userId: req.user._id });
    if (!resume) {
      return res.status(404).json({ message: 'No resume uploaded yet. Please upload a PDF resume first.' });
    }

    const jobs = await Job.find({}).select('title company requiredSkills');
    const atsAnalysis = analyzeResumeATS(resume.extractedText, resume.extractedSkills, jobs);

    resume.atsAnalysis = atsAnalysis;
    resume.lastAnalyzedAt = new Date();
    await resume.save();

    res.json({
      resume: {
        _id: resume._id,
        fileName: resume.fileName,
        extractedSkills: resume.extractedSkills,
        updatedAt: resume.updatedAt,
        lastAnalyzedAt: resume.lastAnalyzedAt
      },
      atsAnalysis
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to run ATS analysis' });
  }
};

// @desc    Download PDF ATS & Job Matching Report
// @route   GET /api/resume/report
// @access  Private
const downloadATSReport = async (req, res) => {
  try {
    const [user, resume, jobs] = await Promise.all([
      User.findById(req.user._id).select('-password'),
      Resume.findOne({ userId: req.user._id }),
      Job.find({}).select('title company requiredSkills')
    ]);

    if (!resume) {
      return res.status(404).json({ message: 'Please upload your resume first to generate a PDF report.' });
    }

    const atsAnalysis = analyzeResumeATS(resume.extractedText, resume.extractedSkills, jobs);

    const topMatches = jobs
      .map((job) => {
        const m = calculateMatch(resume.extractedSkills, job.requiredSkills);
        return { job, matchPercentage: m.matchPercentage, matchedSkills: m.matchedSkills, missingSkills: m.missingSkills };
      })
      .sort((a, b) => b.matchPercentage - a.matchPercentage);

    const pdfBuffer = generateATSReportPDF({
      user,
      resume,
      atsAnalysis,
      topMatches
    });

    const safeName = String(user?.name || 'Candidate').replace(/[^a-z0-9_-]/gi, '_');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="CareerBoost_ATS_Report_${safeName}.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.send(pdfBuffer);
  } catch (error) {
    console.error('PDF Report Error:', error);
    res.status(500).json({ message: error.message || 'Failed to generate PDF report' });
  }
};

module.exports = {
  uploadResume,
  getMyResume,
  getATSAnalysis,
  downloadATSReport
};
