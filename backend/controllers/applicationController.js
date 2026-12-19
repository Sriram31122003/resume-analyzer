const Application = require('../models/Application');
const Job = require('../models/Job');
const JobMatch = require('../models/JobMatch');
const Resume = require('../models/Resume');
const User = require('../models/User');

// @desc    Apply for a job
// @route   POST /api/applications/:jobId
// @access  Private
const applyForJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    const alreadyApplied = await Application.findOne({
      user: req.user._id,
      job: req.params.jobId
    });

    if (alreadyApplied) {
      return res.status(400).json({ message: 'You have already applied for this job' });
    }

    const match = await JobMatch.findOne({
      userId: req.user._id,
      jobId: req.params.jobId
    });

    if (!match || match.matchPercentage < 20) {
      return res.status(403).json({ message: 'You are not eligible to apply. Minimum 20% match required.' });
    }

    const application = await Application.create({
      user: req.user._id,
      job: req.params.jobId,
      status: 'Applied',
      statusHistory: [{
        status: 'Applied',
        changedBy: req.user._id,
        changedByName: req.user.name,
        changedByEmail: req.user.email,
        note: 'Candidate submitted application',
        changedAt: new Date()
      }]
    });

    res.status(201).json({ message: 'Application submitted successfully', application });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Get user's applications (strictly scoped to req.user._id)
// @route   GET /api/applications/my-applications
// @access  Private
const getMyApplications = async (req, res) => {
  try {
    const applications = await Application.find({ user: req.user._id })
      .populate('job', 'title company location salaryRange experienceLevel')
      .sort({ updatedAt: -1, createdAt: -1 });
    res.json(applications);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Get all applications (Admin/HR)
// @route   GET /api/applications/all
// @access  Private/Admin
const getAllApplications = async (req, res) => {
  try {
    const applications = await Application.find({})
      .populate('user', 'name email employmentStatus location preferredRole')
      .populate('job', 'title company location salaryRange')
      .populate('lastUpdatedBy', 'name email')
      .sort({ updatedAt: -1, createdAt: -1 });
    res.json(applications);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Update application hiring status & sync User employmentStatus (Admin/HR only)
// @route   PUT /api/applications/:id/status
// @access  Private/Admin
const updateApplicationStatus = async (req, res) => {
  try {
    const { status, interviewDate, hiredDate, hrNotes } = req.body;

    if (!Application.VALID_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid hiring status' });
    }

    const application = await Application.findById(req.params.id).populate('job', 'title company');
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    const previousStatus = application.status;
    application.status = status;
    application.lastUpdatedBy = req.user._id;

    if (interviewDate !== undefined && interviewDate !== '') {
      application.interviewDate = interviewDate;
    }
    if (typeof hrNotes === 'string') {
      application.hrNotes = hrNotes.trim();
    }

    if (status === 'Hired') {
      application.hiredDate = hiredDate ? new Date(hiredDate) : (application.hiredDate || new Date());
    } else if (previousStatus === 'Hired') {
      // Status moved away from Hired on this application; keep statusHistory intact
      application.hiredDate = null;
    }

    application.statusHistory.push({
      status,
      changedBy: req.user._id,
      changedByName: req.user.name,
      changedByEmail: req.user.email,
      note: typeof hrNotes === 'string' && hrNotes.trim()
        ? hrNotes.trim()
        : `Updated from ${previousStatus} to ${status}`,
      changedAt: new Date()
    });

    await application.save();

    // Sync candidate's User.employmentStatus permanently in DB
    let updatedEmploymentStatus = null;
    const candidate = await User.findById(application.user);

    if (candidate) {
      if (status === 'Hired') {
        candidate.employmentStatus = {
          status: 'Hired',
          companyName: application.job?.company || 'Company',
          jobTitle: application.job?.title || 'Role',
          hiredDate: application.hiredDate,
          applicationId: application._id,
          updatedBy: req.user._id
        };
        await candidate.save();
        updatedEmploymentStatus = candidate.employmentStatus;
      } else {
        const linkedAppId = candidate.employmentStatus?.applicationId?.toString();
        if (linkedAppId === application._id.toString() || previousStatus === 'Hired') {
          // Check if candidate still has another Hired application
          const otherHiredApp = await Application.findOne({
            user: candidate._id,
            _id: { $ne: application._id },
            status: 'Hired'
          })
            .populate('job', 'title company')
            .sort({ hiredDate: -1, updatedAt: -1 });

          if (otherHiredApp) {
            candidate.employmentStatus = {
              status: 'Hired',
              companyName: otherHiredApp.job?.company || 'Company',
              jobTitle: otherHiredApp.job?.title || 'Role',
              hiredDate: otherHiredApp.hiredDate || otherHiredApp.updatedAt,
              applicationId: otherHiredApp._id,
              updatedBy: req.user._id
            };
          } else {
            candidate.employmentStatus = {
              status: 'Not Hired',
              companyName: '',
              jobTitle: '',
              hiredDate: null,
              applicationId: null,
              updatedBy: req.user._id
            };
          }
          await candidate.save();
        }
        updatedEmploymentStatus = candidate.employmentStatus;
      }
    }

    res.json({
      message: 'Application updated successfully',
      application,
      employmentStatus: updatedEmploymentStatus
    });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Get detailed application profile (Admin/HR)
// @route   GET /api/applications/:id/details
// @access  Private/Admin
const getApplicationDetails = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate('user', 'name email phone location preferredRole employmentStatus createdAt')
      .populate('job', 'title company location salaryRange')
      .populate('lastUpdatedBy', 'name email');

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
      resume: resume ? { skills: resume.extractedSkills, filePath: resume.filePath, fileName: resume.fileName, atsScore: resume.atsAnalysis?.atsScore ?? null } : null,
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
