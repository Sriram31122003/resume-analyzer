const Resume = require('../models/Resume');
const Job = require('../models/Job');
const User = require('../models/User');
const { parsePDFDetailed, hasPdfHeader } = require('../services/resumeParser');
const { extractSkills } = require('../services/skillExtractor');
const { analyzeResumeATS } = require('../services/atsAnalyzer');
const { calculateMatch } = require('../services/matchingEngine');
const { generateATSReportPDF } = require('../services/reportGenerator');
const fs = require('fs');
const path = require('path');

// Always resolve relative to this file so local Windows and Render Linux agree with server.js
const UPLOADS_DIR = path.resolve(__dirname, '../uploads');

// Log only non-PII diagnostic metadata (never resume text, filenames, or user details)
const logUploadEvent = (level, stage, meta = {}) => {
  const payload = JSON.stringify({
    stage,
    node: process.version,
    ...meta
  });
  if (level === 'error') {
    console.error('[RESUME_UPLOAD]', payload);
  } else if (level === 'warn') {
    console.warn('[RESUME_UPLOAD]', payload);
  } else {
    console.log('[RESUME_UPLOAD]', payload);
  }
};

const safeRemoveOldUpload = (storedFilePath) => {
  if (!storedFilePath) return;
  try {
    const baseName = path.basename(String(storedFilePath).replace(/\\/g, '/'));
    if (!baseName || baseName === '.' || baseName === '..') return;
    const targetPath = path.join(UPLOADS_DIR, baseName);
    if (fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
  } catch (err) {
    logUploadEvent('warn', 'old_file_cleanup_failed', { errorCode: err.code || null });
  }
};

const persistPdfToUploads = (userId, buffer) => {
  const savedFileName = `${userId}-${Date.now()}.pdf`;
  const relativeKey = `backend/uploads/${savedFileName}`;
  try {
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    fs.writeFileSync(path.join(UPLOADS_DIR, savedFileName), buffer);
    return { filePath: relativeKey, persistedToDisk: true };
  } catch (err) {
    logUploadEvent('warn', 'disk_persist_failed', {
      errorCode: err.code || null,
      errorMessage: err.message
    });
    return { filePath: relativeKey, persistedToDisk: false };
  }
};

const getClientPlatform = (req) => {
  const ua = String(req?.headers?.['user-agent'] || '').toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  if (/mobile/.test(ua)) return 'mobile_other';
  return 'desktop';
};

const ensurePdfDisplayName = (rawName = '') => {
  const cleaned = path.basename(String(rawName || '').trim().replace(/[\r\n"]/g, '')) || 'resume.pdf';
  return /\.pdf$/i.test(cleaned) ? cleaned : `${cleaned}.pdf`;
};

// @desc    Upload & Parse Resume (also computes ATS analysis)
// @route   POST /api/resume/upload
// @access  Private
const uploadResume = async (req, res) => {
  const startMs = Date.now();
  const platform = getClientPlatform(req);
  try {
    if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
      logUploadEvent('warn', 'missing_file', {
        platform,
        hasFile: Boolean(req.file),
        hasBuffer: Boolean(req.file && req.file.buffer),
        bufferLength: req.file && req.file.buffer ? req.file.buffer.length : 0
      });
      return res.status(400).json({
        code: 'NO_FILE',
        message: 'No PDF file data was received. If the file is stored in Google Drive or iCloud, please download it to your device and try again.'
      });
    }

    const fileBuffer = req.file.buffer;
    const rawOriginalName = req.file.originalname || 'resume.pdf';
    const fileName = ensurePdfDisplayName(rawOriginalName);
    const fileExt = path.extname(rawOriginalName).toLowerCase() || 'none';
    const mimeType = String(req.file.mimetype || 'empty').split(';')[0].toLowerCase().trim() || 'empty';
    const sizeBytes = fileBuffer.length;
    const pdfMagicValid = hasPdfHeader(fileBuffer);

    if (!pdfMagicValid) {
      logUploadEvent('warn', 'invalid_pdf_header', {
        platform,
        fileExt,
        mimeType,
        sizeBytes,
        pdfMagicValid
      });
      return res.status(400).json({
        code: 'INVALID_PDF',
        message: 'The uploaded file is not a valid PDF document. Please export or save your resume as a PDF and try again.'
      });
    }

    let parseResult;
    try {
      parseResult = await parsePDFDetailed(fileBuffer);
    } catch (parseErr) {
      logUploadEvent('error', 'pdf_parse_failed', {
        platform,
        fileExt,
        mimeType,
        sizeBytes,
        pdfMagicValid,
        errorCode: parseErr.code || 'PDF_PARSE_ERROR',
        errorName: parseErr.causeName || parseErr.name || 'Error',
        errorMessage: parseErr.message,
        durationMs: Date.now() - startMs
      });
      return res.status(400).json({
        code: 'PDF_PARSE_FAILED',
        message: 'Failed to parse PDF file. Please ensure it is a valid text-based PDF (not password-protected or corrupted).'
      });
    }

    const extractedText = parseResult.text || '';
    const trimmedText = extractedText.trim();
    const wordCount = trimmedText ? trimmedText.split(/\s+/).length : 0;

    if (!trimmedText) {
      logUploadEvent('warn', 'empty_pdf_text', {
        platform,
        fileExt,
        mimeType,
        sizeBytes,
        numPages: parseResult.numPages,
        textLength: 0,
        durationMs: Date.now() - startMs
      });
      return res.status(400).json({
        code: 'EMPTY_PDF_TEXT',
        message: 'No selectable text could be extracted from this PDF. Please upload a text-based PDF rather than a scanned image.'
      });
    }

    const extractedSkills = extractSkills(extractedText);

    if (!extractedSkills || extractedSkills.length === 0) {
      logUploadEvent('warn', 'no_skills_found', {
        platform,
        fileExt,
        mimeType,
        sizeBytes,
        numPages: parseResult.numPages,
        textLength: trimmedText.length,
        wordCount,
        skillsCount: 0,
        durationMs: Date.now() - startMs
      });
      return res.status(400).json({
        code: 'NO_SKILLS_FOUND',
        message: 'No technical skills could be found in this document. Please ensure you are uploading a valid resume containing your technical skills.'
      });
    }

    const jobs = await Job.find({}).select('title company requiredSkills');
    const atsAnalysis = analyzeResumeATS(extractedText, extractedSkills, jobs);

    const { filePath, persistedToDisk } = persistPdfToUploads(req.user._id, fileBuffer);

    let resume = await Resume.findOne({ userId: req.user._id });

    if (resume) {
      safeRemoveOldUpload(resume.filePath);

      resume.fileName = fileName;
      resume.filePath = filePath;
      resume.extractedText = extractedText;
      resume.extractedSkills = extractedSkills;
      resume.atsAnalysis = atsAnalysis;
      resume.lastAnalyzedAt = new Date();
      await resume.save();
    } else {
      resume = await Resume.create({
        userId: req.user._id,
        fileName,
        filePath,
        extractedText,
        extractedSkills,
        atsAnalysis,
        lastAnalyzedAt: new Date()
      });
    }

    logUploadEvent('info', 'upload_success', {
      platform,
      fileExt,
      mimeType,
      sizeBytes,
      numPages: parseResult.numPages,
      parserVersion: parseResult.version,
      textLength: trimmedText.length,
      wordCount,
      skillsCount: extractedSkills.length,
      atsScore: atsAnalysis.atsScore,
      persistedToDisk,
      durationMs: Date.now() - startMs
    });

    res.status(201).json({
      message: 'Resume uploaded and analyzed successfully',
      resume: {
        _id: resume._id,
        fileName: resume.fileName,
        extractedSkills: resume.extractedSkills,
        atsAnalysis: resume.atsAnalysis
      }
    });
  } catch (error) {
    logUploadEvent('error', 'unexpected_error', {
      errorName: error.name || 'Error',
      errorCode: error.code || null,
      errorMessage: error.message,
      durationMs: Date.now() - startMs
    });
    res.status(500).json({ message: error.message || 'Server Error' });
  }
};

// @desc    Get user's resume
// @route   GET /api/resume/my-resume
// @access  Private
const getMyResume = async (req, res) => {
  try {
    const resume = await Resume.findOne({ userId: req.user._id });

    if (!resume) {
      if (req.query.optional === '1') {
        return res.json(null);
      }
      return res.status(404).json({ message: 'No resume found for this user' });
    }

    if (!resume.atsAnalysis) {
      const jobs = await Job.find({}).select('title company requiredSkills');
      resume.atsAnalysis = analyzeResumeATS(resume.extractedText, resume.extractedSkills, jobs);
      resume.lastAnalyzedAt = new Date();
      await resume.save();
    }

    res.json(resume);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get live ATS analysis, skill gap, and improvement suggestions
// @route   GET /api/resume/ats-analysis
// @access  Private
const getATSAnalysis = async (req, res) => {
  try {
    const resume = await Resume.findOne({ userId: req.user._id });
    if (!resume) {
      if (req.query.optional === '1') {
        return res.json({ exists: false, resume: null, atsAnalysis: null });
      }
      return res.status(404).json({ message: 'No resume uploaded yet. Please upload a PDF resume first.' });
    }

    const jobs = await Job.find({}).select('title company requiredSkills');
    const atsAnalysis = analyzeResumeATS(resume.extractedText, resume.extractedSkills, jobs);

    resume.atsAnalysis = atsAnalysis;
    resume.lastAnalyzedAt = new Date();
    await resume.save();

    res.json({
      resume: {
        _id: resume._id,
        fileName: resume.fileName,
        extractedSkills: resume.extractedSkills,
        updatedAt: resume.updatedAt,
        lastAnalyzedAt: resume.lastAnalyzedAt
      },
      atsAnalysis
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to run ATS analysis' });
  }
};

// @desc    Download PDF ATS & Job Matching Report
// @route   GET /api/resume/report
// @access  Private
const downloadATSReport = async (req, res) => {
  try {
    const [user, resume, jobs] = await Promise.all([
      User.findById(req.user._id).select('-password'),
      Resume.findOne({ userId: req.user._id }),
      Job.find({}).select('title company requiredSkills')
    ]);

    if (!resume) {
      return res.status(404).json({ message: 'Please upload your resume first to generate a PDF report.' });
    }

    const atsAnalysis = analyzeResumeATS(resume.extractedText, resume.extractedSkills, jobs);

    const topMatches = jobs
      .map((job) => {
        const m = calculateMatch(resume.extractedSkills, job.requiredSkills);
        return { job, matchPercentage: m.matchPercentage, matchedSkills: m.matchedSkills, missingSkills: m.missingSkills };
      })
      .sort((a, b) => b.matchPercentage - a.matchPercentage);

    const pdfBuffer = generateATSReportPDF({
      user,
      resume,
      atsAnalysis,
      topMatches
    });

    const safeName = String(user?.name || 'Candidate').replace(/[^a-z0-9_-]/gi, '_');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="CareerBoost_ATS_Report_${safeName}.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.send(pdfBuffer);
  } catch (error) {
    console.error('PDF Report Error:', error);
    res.status(500).json({ message: error.message || 'Failed to generate PDF report' });
  }
};

module.exports = {
  uploadResume,
  getMyResume,
  getATSAnalysis,
  downloadATSReport
};
