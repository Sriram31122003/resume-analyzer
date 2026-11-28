const User = require('../models/User');
const Resume = require('../models/Resume');
const Job = require('../models/Job');
const JobMatch = require('../models/JobMatch');

// @desc    Get system statistics for Admin Dashboard
// @route   GET /api/admin/stats
// @access  Private/Admin
const getAdminStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalResumes = await Resume.countDocuments();
    const totalJobs = await Job.countDocuments();
    const totalMatches = await JobMatch.countDocuments();

    res.json({
      totalUsers,
      totalResumes,
      totalJobs,
      totalMatches
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch admin stats', error: error.message });
  }
};

// @desc    Get all users for Admin Dashboard
// @route   GET /api/admin/users
// @access  Private/Admin
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });
    res.json(users);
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

    // Optional: Delete associated resume and matches
    await Resume.deleteOne({ userId: user._id });
    await JobMatch.deleteMany({ userId: user._id });
    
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
