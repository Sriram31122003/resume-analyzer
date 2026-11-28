const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User'
  },
  job: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'Job'
  },
  status: {
    type: String,
    enum: ['Pending', 'Interview Scheduled', 'Hired', 'Not Selected', 'Rejected'],
    default: 'Pending'
  },
  interviewDate: {
    type: String
  }
}, {
  timestamps: true,
});

const Application = mongoose.model('Application', applicationSchema);
module.exports = Application;
