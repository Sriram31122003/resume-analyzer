const mongoose = require('mongoose');

const APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Hired',
  'Rejected',
  // Legacy statuses preserved for backward compatibility with existing DB documents
  'Pending',
  'Not Selected',
];

const statusHistorySchema = new mongoose.Schema({
  status: {
    type: String,
    required: true,
  },
  changedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  changedByName: {
    type: String,
    default: '',
  },
  changedByEmail: {
    type: String,
    default: '',
  },
  note: {
    type: String,
    default: '',
  },
  changedAt: {
    type: Date,
    default: Date.now,
  },
}, { _id: false });

const applicationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User',
  },
  job: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'Job',
  },
  status: {
    type: String,
    enum: APPLICATION_STATUSES,
    default: 'Applied',
  },
  interviewDate: {
    type: String,
  },
  hiredDate: {
    type: Date,
    default: null,
  },
  hrNotes: {
    type: String,
    default: '',
  },
  lastUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  statusHistory: {
    type: [statusHistorySchema],
    default: [],
  },
}, {
  timestamps: true,
});

const Application = mongoose.model('Application', applicationSchema);
Application.VALID_STATUSES = APPLICATION_STATUSES;
module.exports = Application;
