const express = require('express');
const router = express.Router();
const { getRecommendations, getMatchForJob } = require('../controllers/matchController');
const { protect } = require('../middleware/authMiddleware');

router.get('/recommendations', protect, getRecommendations);
router.get('/:jobId', protect, getMatchForJob);

module.exports = router;
