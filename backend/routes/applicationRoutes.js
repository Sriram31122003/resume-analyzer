const express = require('express');
const router = express.Router();
const {
  applyForJob,
  getMyApplications,
  getAllApplications,
  updateApplicationStatus,
  getApplicationDetails
} = require('../controllers/applicationController');
const { protect, admin } = require('../middleware/authMiddleware');

router.post('/:jobId', protect, applyForJob);
router.get('/my-applications', protect, getMyApplications);

// Admin Routes
router.get('/all', protect, admin, getAllApplications);
router.get('/:id/details', protect, admin, getApplicationDetails);
router.put('/:id/status', protect, admin, updateApplicationStatus);

module.exports = router;
