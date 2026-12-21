const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');

const {
  uploadResume,
  getMyResume,
  getATSAnalysis,
  downloadATSReport
} = require('../controllers/resumeController');
const { protect } = require('../middleware/authMiddleware');

const MAX_FILE_SIZE_BYTES = 1024 * 1024 * 5; // 5MB limit
const ALLOWED_PDF_MIME_TYPES = new Set([
  'application/pdf',
  'application/x-pdf',
  'application/acrobat',
  'application/vnd.pdf',
  'applications/vnd.pdf',
  'text/pdf',
  'text/x-pdf'
]);

// Mobile browsers (Android Chrome/Firefox, iOS Safari) and cloud file providers
// (Google Drive, WhatsApp, iCloud, content:// URIs) frequently send empty or generic
// binary MIME types and sometimes omit the .pdf extension for valid PDF files.
const GENERIC_BINARY_MIME_TYPES = new Set([
  '',
  'application/octet-stream',
  'binary/octet-stream',
  'application/force-download',
  'application/x-download',
  'application/unknown'
]);

const normalizeMime = (rawMime = '') =>
  String(rawMime || '').split(';')[0].toLowerCase().trim();

const getClientPlatform = (req) => {
  const ua = String(req.headers['user-agent'] || '').toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  if (/mobile/.test(ua)) return 'mobile_other';
  return 'desktop';
};

// Use memory storage so parsing never depends on relative/ephemeral disk paths.
// Actual PDF magic-header validation (%PDF-) is always enforced on the file buffer.
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const mime = normalizeMime(file.mimetype);
  const ext = path.extname(String(file.originalname || '')).toLowerCase();

  const hasPdfMime = ALLOWED_PDF_MIME_TYPES.has(mime);
  const hasPdfExt = ext === '.pdf';
  const hasGenericMime = GENERIC_BINARY_MIME_TYPES.has(mime);
  // Busboy defaults missing/empty multipart Content-Type headers to "text/plain"
  // (RFC 7578). Allow extensionless text/plain through strictly so %PDF- magic-byte
  // validation in uploadResume decides whether it is a valid PDF.
  const isOmittedMobileMime = mime === 'text/plain' && ext === '';

  if (hasPdfMime || hasPdfExt || hasGenericMime || isOmittedMobileMime) {
    return cb(null, true);
  }

  console.warn('[RESUME_UPLOAD]', JSON.stringify({
    stage: 'file_filter_rejected',
    platform: getClientPlatform(req),
    mimeTypeRaw: String(file.mimetype || ''),
    mimeTypeBase: mime || 'empty',
    fileExt: ext || 'none'
  }));

  const err = new Error('Not a PDF file! Please upload only PDFs.');
  err.statusCode = 400;
  err.code = 'INVALID_MIME_TYPE';
  return cb(err, false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES
  }
});

// Explicit Multer error handler so upload errors return 400/413 JSON instead of 500
const handleResumeUpload = (req, res, next) => {
  upload.single('resume')(req, res, (err) => {
    if (!err) return next();

    const contentLength = Number(req.headers['content-length'] || 0) || null;
    console.warn('[RESUME_UPLOAD]', JSON.stringify({
      stage: 'multer_error',
      platform: getClientPlatform(req),
      code: err.code || 'UPLOAD_ERROR',
      name: err.name || 'Error',
      message: err.message,
      contentLength
    }));

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          code: 'FILE_TOO_LARGE',
          message: 'PDF file exceeds the 5 MB size limit. Please upload a smaller file.'
        });
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({
          code: 'INVALID_FIELD_NAME',
          message: 'Unexpected upload field. Please submit the PDF under the "resume" field.'
        });
      }
      return res.status(400).json({
        code: err.code || 'MULTER_ERROR',
        message: err.message || 'Invalid file upload request.'
      });
    }

    return res.status(err.statusCode || 400).json({
      code: err.code || 'INVALID_FILE',
      message: err.message || 'Not a PDF file! Please upload only PDFs.'
    });
  });
};

// Routes
router.post('/upload', protect, handleResumeUpload, uploadResume);
router.get('/my-resume', protect, getMyResume);
router.get('/ats-analysis', protect, getATSAnalysis);
router.get('/report', protect, downloadATSReport);

module.exports = router;
