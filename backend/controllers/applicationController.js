const Application = require('../models/Application');
const Job = require('../models/Job');
const JobMatch = require('../models/JobMatch');
const Resume = require('../models/Resume');

// @desc    Apply for a job
// @route   POST /api/applications/:jobId
// @access  Private
const applyForJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Check if user already applied
    const alreadyApplied = await Application.findOne({
      user: req.user._id,
      job: req.params.jobId
    });

    if (alreadyApplied) {
      return res.status(400).json({ message: 'You have already applied for this job' });
    }

    // Enforce 50% match requirement
    const match = await JobMatch.findOne({
      userId: req.user._id,
      jobId: req.params.jobId
    });

    if (!match || match.matchPercentage < 20) {
      return res.status(403).json({ message: 'You are not eligible to apply. Minimum 20% match required.' });
    }

    const application = await Application.create({
      user: req.user._id,
      job: req.params.jobId
    });

    res.status(201).json({ message: 'Application submitted successfully', application });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Get user's applications
// @route   GET /api/applications/my-applications
// @access  Private
const getMyApplications = async (req, res) => {
  try {
    const applications = await Application.find({ user: req.user._id })
      .populate('job')
      .sort({ createdAt: -1 });
    res.json(applications);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Get all applications (Admin)
// @route   GET /api/applications/all
// @access  Private/Admin
const getAllApplications = async (req, res) => {
  try {
    const applications = await Application.find({})
      .populate('user', 'name email')
      .populate('job', 'title company')
      .sort({ createdAt: -1 });
    res.json(applications);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Update application status (Admin)
// @route   PUT /api/applications/:id/status
// @access  Private/Admin
const updateApplicationStatus = async (req, res) => {
  try {
    const { status, interviewDate } = req.body;
    
    if (!['Pending', 'Interview Scheduled', 'Hired', 'Not Selected', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    application.status = status;
    if (interviewDate) {
      application.interviewDate = interviewDate;
    }
    
    await application.save();

    res.json({ message: `Application updated successfully`, application });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Get detailed application profile (Admin)
// @route   GET /api/applications/:id/details
// @access  Private/Admin
const getApplicationDetails = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate('user', 'name email')
      .populate('job', 'title company');

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    const resume = await Resume.findOne({ userId: application.user._id });
    const match = await JobMatch.findOne({ 
      userId: application.user._id,
      jobId: application.job._id
    });

    res.json({
      application,
      resume: resume ? { skills: resume.extractedSkills, filePath: resume.filePath } : null,
      match: match || null
    });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

module.exports = {
  applyForJob,
  getMyApplications,
  getAllApplications,
  updateApplicationStatus,
  getApplicationDetails
};
