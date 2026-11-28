const Resume = require('../models/Resume');
const { parsePDF } = require('../services/resumeParser');
const { extractSkills } = require('../services/skillExtractor');
const path = require('path');
const fs = require('fs');

// @desc    Upload & Parse Resume
// @route   POST /api/resume/upload
// @access  Private
const uploadResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a PDF file' });
    }

    const filePath = req.file.path;
    const fileName = req.file.originalname;

    // Parse the PDF
    let extractedText = '';
    try {
      extractedText = await parsePDF(filePath);
    } catch (parseErr) {
      console.error('PDF Parse Error:', parseErr.message);
      return res.status(400).json({ message: 'Failed to parse PDF file. Please ensure it is a valid text-based PDF.' });
    }

    // Extract skills using local dictionary
    const extractedSkills = extractSkills(extractedText);

    if (!extractedSkills || extractedSkills.length === 0) {
      return res.status(400).json({ 
        message: 'No technical skills could be found in this document. Please ensure you are uploading a valid resume containing your technical skills.' 
      });
    }

    // Check if user already has a resume uploaded, if so, update it, otherwise create new
    let resume = await Resume.findOne({ userId: req.user._id });

    if (resume) {
      // Remove old file
      if (fs.existsSync(resume.filePath)) {
        fs.unlinkSync(resume.filePath);
      }
      
      resume.fileName = fileName;
      resume.filePath = filePath;
      resume.extractedText = extractedText;
      resume.extractedSkills = extractedSkills;
      await resume.save();
    } else {
      resume = await Resume.create({
        userId: req.user._id,
        fileName,
        filePath,
        extractedText,
        extractedSkills
      });
    }

    res.status(201).json({
      message: 'Resume uploaded and analyzed successfully',
      resume: {
        _id: resume._id,
        fileName: resume.fileName,
        extractedSkills: resume.extractedSkills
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

    res.json(resume);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = {
  uploadResume,
  getMyResume
};
