const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  fileName: {
    type: String,
    required: true,
  },
  filePath: {
    type: String,
    required: true,
  },
  extractedText: {
    type: String,
  },
  extractedSkills: [{
    type: String
  }],
  education: {
    type: String
  },
  experience: {
    type: String
  },
  certifications: {
    type: String
  },
  projects: {
    type: String
  },
  atsAnalysis: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  lastAnalyzedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true,
});

const Resume = mongoose.model('Resume', resumeSchema);
module.exports = Resume;
