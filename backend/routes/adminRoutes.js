const express = require('express');
const router = express.Router();
const { getAdminStats, getAllUsers, deleteUser } = require('../controllers/adminController');
const { protect, admin } = require('../middleware/authMiddleware');

// Protect all admin routes
router.use(protect, admin);

router.route('/stats').get(getAdminStats);
router.route('/users').get(getAllUsers);
router.route('/users/:id').delete(deleteUser);

module.exports = router;
