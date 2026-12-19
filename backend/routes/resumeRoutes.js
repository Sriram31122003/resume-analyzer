const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const {
  uploadResume,
  getMyResume,
  getATSAnalysis,
  downloadATSReport
} = require('../controllers/resumeController');
const { protect } = require('../middleware/authMiddleware');

// Disk storage for candidate PDF resumes
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = 'backend/uploads/';
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    cb(null, `${req.user._id}-${Date.now()}${path.extname(file.originalname)}`);
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Not a PDF file! Please upload only PDFs.'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 1024 * 1024 * 5 // 5MB limit
  }
});

// Routes
router.post('/upload', protect, upload.single('resume'), uploadResume);
router.get('/my-resume', protect, getMyResume);
router.get('/ats-analysis', protect, getATSAnalysis);
router.get('/report', protect, downloadATSReport);

module.exports = router;
