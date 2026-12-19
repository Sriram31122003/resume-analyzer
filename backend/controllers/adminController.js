const User = require('../models/User');
const Resume = require('../models/Resume');
const Job = require('../models/Job');
const JobMatch = require('../models/JobMatch');
const Application = require('../models/Application');

// @desc    Get system & HR pipeline statistics for Admin Dashboard
// @route   GET /api/admin/stats
// @access  Private/Admin
const getAdminStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalCandidates,
      totalResumes,
      totalJobs,
      totalMatches,
      applications
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'user' }),
      Resume.countDocuments(),
      Job.countDocuments(),
      JobMatch.countDocuments(),
      Application.find({}).select('status')
    ]);

    const statusCounts = {
      applied: 0,
      underReview: 0,
      shortlisted: 0,
      interviewScheduled: 0,
      selected: 0,
      hired: 0,
      rejected: 0
    };

    applications.forEach((app) => {
      switch (app.status) {
        case 'Applied':
        case 'Pending':
          statusCounts.applied += 1;
          break;
        case 'Under Review':
          statusCounts.underReview += 1;
          break;
        case 'Shortlisted':
          statusCounts.shortlisted += 1;
          break;
        case 'Interview Scheduled':
          statusCounts.interviewScheduled += 1;
          break;
        case 'Selected':
          statusCounts.selected += 1;
          break;
        case 'Hired':
          statusCounts.hired += 1;
          break;
        case 'Rejected':
        case 'Not Selected':
          statusCounts.rejected += 1;
          break;
      }
    });

    res.json({
      totalUsers,
      totalCandidates,
      totalResumes,
      totalJobs,
      totalMatches,
      totalApplications: applications.length,
      statusCounts
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch admin stats', error: error.message });
  }
};

// @desc    Get all users with resume & application counts for HR/Admin Directory
// @route   GET /api/admin/users
// @access  Private/Admin
const getAllUsers = async (req, res) => {
  try {
    const [users, resumes, applications] = await Promise.all([
      User.find({}).select('-password').sort({ createdAt: -1 }).lean(),
      Resume.find({}).select('userId fileName filePath extractedSkills atsAnalysis updatedAt').lean(),
      Application.find({})
        .select('user status job interviewDate hiredDate hrNotes statusHistory createdAt updatedAt')
        .populate('job', 'title company location salaryRange')
        .sort({ updatedAt: -1, createdAt: -1 })
        .lean()
    ]);

    const resumeByUser = new Map();
    resumes.forEach((r) => resumeByUser.set(String(r.userId), r));

    const appsByUser = new Map();
    applications.forEach((a) => {
      const uid = String(a.user);
      if (!appsByUser.has(uid)) appsByUser.set(uid, []);
      appsByUser.get(uid).push(a);
    });

    const enrichedUsers = users.map((u) => {
      const r = resumeByUser.get(String(u._id));
      const userApps = appsByUser.get(String(u._id)) || [];
      return {
        ...u,
        hasResume: Boolean(r),
        resumeFileName: r?.fileName || null,
        resumeFilePath: r?.filePath || null,
        extractedSkills: r?.extractedSkills || [],
        skillsCount: r?.extractedSkills?.length || 0,
        atsScore: r?.atsAnalysis?.atsScore ?? null,
        applicationsCount: userApps.length,
        applicationsSummary: userApps
      };
    });

    res.json(enrichedUsers);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch users', error: error.message });
  }
};

// @desc    Delete a user
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot delete yourself!' });
    }

    await Resume.deleteOne({ userId: user._id });
    await JobMatch.deleteMany({ userId: user._id });
    await Application.deleteMany({ user: user._id });
    await User.deleteOne({ _id: user._id });

    res.json({ message: 'User removed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete user', error: error.message });
  }
};

module.exports = {
  getAdminStats,
  getAllUsers,
  deleteUser
};
