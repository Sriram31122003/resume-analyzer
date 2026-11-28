const mongoose = require('mongoose');

const jobMatchSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  jobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true,
  },
  matchedSkills: [{
    type: String
  }],
  missingSkills: [{
    type: String
  }],
  matchPercentage: {
    type: Number,
    required: true
  }
}, {
  timestamps: true,
});

// Ensure a user can only have one match record per job
jobMatchSchema.index({ userId: 1, jobId: 1 }, { unique: true });

const JobMatch = mongoose.model('JobMatch', jobMatchSchema);
module.exports = JobMatch;
