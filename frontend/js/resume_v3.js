window.API_ORIGIN = window.API_ORIGIN || (window.location.protocol === 'file:' ? 'http://localhost:5000' : '');
const RESUME_API_URL = `${window.API_ORIGIN}/api/resume`;

const formatBytes = (bytes) => {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const renderScoreRing = (score) => {
  const circle = document.getElementById('scoreRingCircle');
  const valEl = document.getElementById('resumeScoreVal');
  const tierEl = document.getElementById('resumeScoreTier');

  if (valEl) valEl.textContent = `${score}`;
  if (circle) {
    const radius = 46;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (score / 100) * circumference;
    circle.style.strokeDasharray = `${circumference}`;
    circle.style.strokeDashoffset = `${offset}`;
    circle.style.stroke = score >= 75 ? 'var(--success)' : score >= 50 ? 'var(--accent)' : 'var(--warning)';
  }
  if (tierEl) {
    if (score >= 80) tierEl.textContent = 'Excellent ATS Fit';
    else if (score >= 60) tierEl.textContent = 'Good ATS Fit';
    else if (score >= 40) tierEl.textContent = 'Moderate ATS Fit';
    else tierEl.textContent = 'Needs Improvement';
  }
};

const renderSkillCategories = (container, domainBreakdown = []) => {
  if (!container) return;
  const colors = ['', 'emerald', 'sky', 'amber'];
  container.innerHTML = domainBreakdown.map((stat, idx) => `
    <div class="bar-row">
      <div class="bar-label-row">
        <span>${stat.category}</span>
        <span>${stat.available.length} / ${stat.totalInCategory} (${stat.percent}%)</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill ${colors[idx % colors.length]}" style="width: ${stat.percent}%;"></div>
      </div>
    </div>
  `).join('');
};

const renderATSBreakdownBars = (container, breakdown = {}) => {
  if (!container) return;
  const rows = [
    { label: 'Keywords & Industry Terms', data: breakdown.keywords, cls: '' },
    { label: 'Technical Skills Coverage', data: breakdown.skills, cls: 'emerald' },
    { label: 'Experience & Impact Metrics', data: breakdown.experience, cls: 'sky' },
    { label: 'Education & Credentials', data: breakdown.education, cls: 'amber' },
    { label: 'Formatting & Contact Signals', data: breakdown.formatting, cls: '' }
  ];

  container.innerHTML = rows.map((r) => {
    const score = r.data?.score ?? 0;
    const max = r.data?.max ?? 100;
    const pct = max > 0 ? Math.round((score / max) * 100) : 0;
    return `
      <div class="bar-row">
        <div class="bar-label-row">
          <span>${r.label}</span>
          <span>${score} / ${max}</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${r.cls}" style="width: ${pct}%;"></div>
        </div>
      </div>
    `;
  }).join('');
};

const renderHiredNotificationBanner = (user) => {
  const banner = document.getElementById('hiredNotificationBanner');
  if (!banner) return;

  const emp = user?.employmentStatus;
  if (emp && emp.status === 'Hired') {
    const hiredDateStr = emp.hiredDate
      ? new Date(emp.hiredDate).toLocaleDateString('en-IN', { dateStyle: 'medium' })
      : 'Recently';
    banner.style.display = 'flex';
    banner.innerHTML = `
      <div>
        <div class="hired-banner-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          Congratulations — You have been Hired!
        </div>
        <div class="hired-banner-meta">
          <strong>${emp.jobTitle || 'Role'}</strong> at <strong>${emp.companyName || 'Company'}</strong> · Hiring Date: <strong>${hiredDateStr}</strong>
        </div>
      </div>
      <a href="profile.html" class="btn btn-success btn-sm">View Employment Status</a>
    `;
  } else {
    banner.style.display = 'none';
  }
};

const MAX_PDF_BYTES = 5 * 1024 * 1024;
const UPLOAD_TIMEOUT_MS = 60000;

const readFileAsArrayBuffer = (file) => {
  if (file && typeof file.arrayBuffer === 'function') {
    return file.arrayBuffer();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error('Unable to read selected file.'));
    reader.readAsArrayBuffer(file);
  });
};

const bufferHasPdfHeader = (arrayBuffer) => {
  const bytes = new Uint8Array(arrayBuffer, 0, Math.min(1024, arrayBuffer.byteLength));
  // "%PDF-" in ASCII: [0x25, 0x50, 0x44, 0x46, 0x2D]
  for (let i = 0; i <= bytes.length - 5; i++) {
    if (
      bytes[i] === 0x25 &&
      bytes[i + 1] === 0x50 &&
      bytes[i + 2] === 0x44 &&
      bytes[i + 3] === 0x46 &&
      bytes[i + 4] === 0x2d
    ) {
      return true;
    }
  }
  return false;
};

const buildSafePdfFilename = (rawName = '') => {
  const cleaned = String(rawName || '')
    .trim()
    .split(/[\\/]/)
    .pop()
    .replace(/[\r\n"]/g, '');
  if (!cleaned) return 'resume.pdf';
  return /\.pdf$/i.test(cleaned) ? cleaned : `${cleaned}.pdf`;
};

const setUploadStatusMessage = (msgEl, text, type = 'error') => {
  if (!msgEl) return;
  msgEl.className = `message ${type}`;
  msgEl.textContent = text;
  msgEl.style.display = 'block';
};

// Handle PDF Resume Upload (upload-resume.html)
const initUploadHandler = () => {
  const uploadBtn = document.getElementById('uploadBtn');
  if (!uploadBtn) return;

  uploadBtn.addEventListener('click', async (e) => {
    e.preventDefault();

    const fileInput = document.getElementById('resumeFile');
    const file = fileInput && fileInput.files ? fileInput.files[0] : null;
    const msgEl = document.getElementById('uploadMsg');

    if (!file) {
      setUploadStatusMessage(msgEl, 'Please select a PDF resume file to upload.');
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setUploadStatusMessage(msgEl, 'PDF file exceeds the 5 MB size limit. Please upload a smaller file.');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = 'login.html';
      return;
    }

    const originalText = uploadBtn.textContent;
    uploadBtn.textContent = 'Reading PDF file...';
    uploadBtn.disabled = true;

    let arrayBuffer;
    try {
      // Materialize file bytes before FormData append so mobile content:// URIs
      // (Google Drive, WhatsApp, Android Files) and iOS iCloud placeholders cannot
      // stream as empty or unreadable multipart bodies.
      arrayBuffer = await readFileAsArrayBuffer(file);
    } catch {
      uploadBtn.textContent = originalText;
      uploadBtn.disabled = false;
      setUploadStatusMessage(
        msgEl,
        'Could not read the selected file from your device. If it is stored in Google Drive, WhatsApp, or iCloud, download it to local storage and try again.'
      );
      return;
    }

    if (!arrayBuffer || arrayBuffer.byteLength === 0) {
      uploadBtn.textContent = originalText;
      uploadBtn.disabled = false;
      setUploadStatusMessage(
        msgEl,
        'The selected file appears to be empty (0 bytes). Please download the PDF to your device storage before uploading.'
      );
      return;
    }

    if (arrayBuffer.byteLength > MAX_PDF_BYTES) {
      uploadBtn.textContent = originalText;
      uploadBtn.disabled = false;
      setUploadStatusMessage(msgEl, 'PDF file exceeds the 5 MB size limit. Please upload a smaller file.');
      return;
    }

    if (!bufferHasPdfHeader(arrayBuffer)) {
      uploadBtn.textContent = originalText;
      uploadBtn.disabled = false;
      setUploadStatusMessage(
        msgEl,
        'The selected file is not a valid PDF document. Please select or export your resume as a PDF file.'
      );
      return;
    }

    const safeFileName = buildSafePdfFilename(file.name);
    const pdfBlob = new Blob([arrayBuffer], { type: 'application/pdf' });
    const formData = new FormData();
    formData.append('resume', pdfBlob, safeFileName);

    uploadBtn.textContent = 'Analyzing resume & ATS score...';

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS) : null;

    try {
      // Do NOT set Content-Type manually so the browser sets multipart boundary.
      const res = await fetch(`${RESUME_API_URL}/upload`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData,
        ...(controller ? { signal: controller.signal } : {})
      });

      const rawText = await res.text();
      let data = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = { message: `Server returned an unexpected response (HTTP ${res.status}).` };
      }

      if (res.ok) {
        const count = data.resume?.extractedSkills?.length || 0;
        const ats = data.resume?.atsAnalysis?.atsScore ?? 0;
        setUploadStatusMessage(msgEl, `Parsed ${count} skills · ATS Score: ${ats}/100. Opening ATS analysis...`, 'success');
        setTimeout(() => {
          window.location.href = 'resume-analysis.html';
        }, 900);
      } else {
        uploadBtn.textContent = originalText;
        uploadBtn.disabled = false;

        let friendlyMessage = data.message || `Upload failed (HTTP ${res.status}). Please check the PDF file.`;
        if (res.status === 401) {
          friendlyMessage = 'Your session has expired. Please sign in again and re-upload your resume.';
        } else if (res.status === 413) {
          friendlyMessage = data.message || 'PDF file exceeds the 5 MB size limit. Please upload a smaller file.';
        } else if (data.code && !data.message) {
          friendlyMessage = `Upload rejected (${data.code}). Please try another text-based PDF.`;
        }

        setUploadStatusMessage(msgEl, friendlyMessage);
      }
    } catch (error) {
      uploadBtn.textContent = originalText;
      uploadBtn.disabled = false;
      if (error && error.name === 'AbortError') {
        setUploadStatusMessage(
          msgEl,
          'Upload timed out. On mobile networks or server wake-up, please wait a few seconds and try again.'
        );
      } else {
        setUploadStatusMessage(
          msgEl,
          'Network error while uploading resume. Please check your internet connection and try again.'
        );
      }
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  });
};

// Download Real PDF Report from Backend
const downloadPdfReport = async () => {
  const token = localStorage.getItem('token');
  if (!token) return;

  const btn = document.getElementById('downloadPdfReportBtn');
  const originalText = btn ? btn.textContent : '';
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Generating PDF...';
  }

  try {
    const res = await fetch(`${RESUME_API_URL}/report`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      alert(errData.message || 'Could not generate PDF report. Please upload your resume first.');
      return;
    }

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'CareerBoost_ATS_Report.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    alert('Error downloading PDF report.');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = originalText;
    }
  }
};

// Load Dashboard, ATS Analysis, Skills & Upload Record
const loadResumeData = async () => {
  const token = localStorage.getItem('token');
  if (!token) return;

  // Always sync live user profile from DB (picks up HR Hired updates immediately across sessions)
  try {
    const profileRes = await fetch(`${window.API_ORIGIN}/api/auth/profile`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (profileRes.ok) {
      const freshUser = await profileRes.json();
      const stored = JSON.parse(localStorage.getItem('user') || '{}');
      localStorage.setItem('user', JSON.stringify({ ...stored, ...freshUser }));
      const nameEl = document.getElementById('userNameDisplay');
      if (nameEl && freshUser.name) nameEl.textContent = freshUser.name;
      renderHiredNotificationBanner(freshUser);
    }
  } catch (err) {
    console.error('Failed to refresh user profile:', err);
  }

  let resume = null;
  let atsAnalysis = null;
  let recommendations = [];

  try {
    const atsRes = await fetch(`${RESUME_API_URL}/ats-analysis?optional=1`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (atsRes.ok) {
      const payload = await atsRes.json();
      if (payload && payload.resume && payload.atsAnalysis) {
        resume = payload.resume;
        atsAnalysis = payload.atsAnalysis;
      }
    }
  } catch (err) {
    console.error('Failed to fetch ATS analysis:', err);
  }

  // Current resume summary card on upload-resume.html
  const currentResumePanel = document.getElementById('currentResumePanel');
  if (currentResumePanel) {
    if (resume && atsAnalysis) {
      const updated = resume.updatedAt ? new Date(resume.updatedAt).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : 'Recently';
      currentResumePanel.innerHTML = `
        <div class="kv-item" style="margin-bottom: 0.85rem;">
          <div class="kv-label">Current File on Record</div>
          <div class="kv-value" style="word-break: break-word;">${resume.fileName}</div>
        </div>
        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:0.6rem; margin-bottom:1rem;">
          <div class="kv-item">
            <div class="kv-label">ATS Score</div>
            <div class="kv-value tabular-nums" style="color:var(--accent);">${atsAnalysis.atsScore}/100</div>
          </div>
          <div class="kv-item">
            <div class="kv-label">Skills</div>
            <div class="kv-value tabular-nums">${(resume.extractedSkills || []).length}</div>
          </div>
          <div class="kv-item">
            <div class="kv-label">Updated</div>
            <div class="kv-value">${updated}</div>
          </div>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:0.25rem; margin-bottom:1rem;">
          ${(resume.extractedSkills || []).slice(0, 10).map((s) => `<span class="skill-badge">${s}</span>`).join('')}
        </div>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          <a href="resume-analysis.html" class="btn btn-outline btn-sm">ATS Report</a>
          <a href="job-recommendations.html" class="btn btn-sm">View Job Matches</a>
        </div>
      `;
    } else {
      currentResumePanel.innerHTML = `
        <p style="font-size:0.875rem; color:var(--text-secondary); margin-bottom:0.75rem;">
          No resume uploaded yet. Upload a text-based PDF (max 5 MB) to unlock ATS scoring, skill gap analysis, and job matching.
        </p>
        <ul class="insight-list">
          <li><span class="insight-dot indigo"></span><span>Calculates ATS compatibility score across 5 dimensions</span></li>
          <li><span class="insight-dot green"></span><span>Matches your skills against active tech openings</span></li>
          <li><span class="insight-dot amber"></span><span>Generates downloadable PDF analysis reports</span></li>
        </ul>
      `;
    }
  }

  if (resume && atsAnalysis) {
    try {
      const recRes = await fetch(`${window.API_ORIGIN}/api/matches/recommendations`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (recRes.ok) {
        const recData = await recRes.json();
        if (Array.isArray(recData)) recommendations = recData;
      }
    } catch (err) {
      console.error('Failed to load match recommendations:', err);
    }

    const avgMatch = recommendations.length > 0
      ? Math.round(recommendations.reduce((s, r) => s + (r.matchPercentage || 0), 0) / recommendations.length)
      : 0;
    const eligibleCount = recommendations.filter((r) => (r.matchPercentage || 0) >= 20).length;

    const profileEl = document.getElementById('profileCompletion');
    if (profileEl) {
      profileEl.textContent = `${atsAnalysis.atsScore} / 100`;
      const profileLink = document.getElementById('profileLink');
      if (profileLink) profileLink.textContent = `${atsAnalysis.tier} →`;
    }

    const resumeStatusEl = document.getElementById('resumeStatus');
    const resumeStatusLink = document.getElementById('resumeStatusLink');
    if (resumeStatusEl) {
      resumeStatusEl.textContent = 'Analyzed';
      if (resumeStatusLink) {
        resumeStatusLink.textContent = resume.fileName;
        resumeStatusLink.href = 'resume-analysis.html';
      }
    }

    const totalSkillsEl = document.getElementById('totalSkills');
    if (totalSkillsEl) totalSkillsEl.textContent = `${(atsAnalysis.availableSkills || []).length}`;

    const avgMatchEl = document.getElementById('avgMatch');
    if (avgMatchEl) avgMatchEl.textContent = recommendations.length > 0 ? `${avgMatch}%` : '0%';

    const eligibleMetaEl = document.getElementById('eligibleMeta');
    if (eligibleMetaEl) eligibleMetaEl.textContent = `${eligibleCount} roles >= 20% match`;

    renderScoreRing(atsAnalysis.atsScore);
    renderSkillCategories(document.getElementById('categoryBarsContainer'), atsAnalysis.domainBreakdown || []);
    renderATSBreakdownBars(document.getElementById('atsBreakdownContainer'), atsAnalysis.breakdown || {});

    const fileMetaEl = document.getElementById('analysisFileMeta');
    if (fileMetaEl) {
      fileMetaEl.textContent = `${resume.fileName} · ${atsAnalysis.wordCount} words parsed · ${(atsAnalysis.availableSkills || []).length} skills verified`;
    }

    const overallSummaryEl = document.getElementById('overallAnalysisSummary');
    if (overallSummaryEl) overallSummaryEl.textContent = atsAnalysis.overallSummary;

    // Detected Sections Checklist
    const sectionsEl = document.getElementById('detectedSectionsGrid');
    if (sectionsEl && atsAnalysis.detectedSections) {
      const s = atsAnalysis.detectedSections;
      const checks = [
        { label: 'Email Detected', ok: s.email },
        { label: 'Phone Detected', ok: s.phone },
        { label: 'Portfolio / GitHub / LinkedIn', ok: s.links },
        { label: 'Summary / Objective', ok: s.summary },
        { label: 'Work Experience / Internships', ok: s.experience },
        { label: 'Projects Section', ok: s.projects },
        { label: 'Education Details', ok: s.education },
        { label: 'Quantified Metrics', ok: s.metrics }
      ];
      sectionsEl.innerHTML = checks.map((c) => `
        <div class="check-pill ${c.ok ? 'ok' : 'miss'}">
          <span>${c.ok ? '✓' : '!'}</span>
          <span>${c.label}</span>
        </div>
      `).join('');
    }

    // Top 5 Matched Roles (Dashboard)
    const topMatchesEl = document.getElementById('topMatchesContainer');
    if (topMatchesEl) {
      const top5 = recommendations.slice(0, 5);
      if (top5.length === 0) {
        topMatchesEl.innerHTML = '<p style="font-size:0.875rem; color:var(--text-muted);">No open jobs found to match against yet.</p>';
      } else {
        topMatchesEl.innerHTML = top5.map((item) => {
          const pct = item.matchPercentage || 0;
          const badgeCls = pct >= 80 ? 'match-high' : pct >= 50 ? 'match-med' : 'match-low';
          return `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; padding:0.7rem 0; border-bottom:1px solid var(--border-hairline);">
              <div style="min-width:0;">
                <a href="job-details.html?id=${item.job._id}" style="font-size:0.875rem; font-weight:600; color:var(--text-primary); display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${item.job.title}
                </a>
                <div style="font-size:0.78rem; color:var(--text-muted);">${item.job.company} · ${item.job.location}</div>
              </div>
              <span class="match-indicator ${badgeCls}">${pct}%</span>
            </div>
          `;
        }).join('');
      }
    }

    // Available & Missing Skills (Skill Gap Analysis)
    const skillsContainer = document.getElementById('skillsContainer');
    if (skillsContainer) {
      skillsContainer.innerHTML = (atsAnalysis.availableSkills || []).map((skill) =>
        `<span class="skill-badge skill-matched">✓ ${skill}</span>`
      ).join('');
    }

    const availableGapEl = document.getElementById('availableSkillsGap');
    if (availableGapEl) {
      availableGapEl.innerHTML = (atsAnalysis.skillGap?.availableSkills || []).map((s) =>
        `<span class="skill-badge skill-matched">✓ ${s}</span>`
      ).join('') || '<span style="font-size:0.85rem; color:var(--text-muted);">None detected</span>';
    }

    const missingGapEl = document.getElementById('missingSkillsGap');
    if (missingGapEl) {
      const suggested = atsAnalysis.skillGap?.suggestedToLearn || [];
      missingGapEl.innerHTML = suggested.length > 0
        ? suggested.map((m) => `<span class="skill-badge skill-missing">✕ ${m.skill} · ${m.demandCount} jobs</span>`).join('')
        : '<span style="font-size:0.85rem; color:var(--success);">No major skill gaps detected across current openings.</span>';
    }

    const missingKeywordsEl = document.getElementById('missingKeywordsContainer');
    if (missingKeywordsEl) {
      const kws = [...new Set([...(atsAnalysis.missingKeywords || []), ...(atsAnalysis.missingGeneralKeywords || [])])];
      missingKeywordsEl.innerHTML = kws.length > 0
        ? kws.map((kw) => `<span class="skill-badge skill-missing">${kw}</span>`).join('')
        : '<span style="font-size:0.85rem; color:var(--success);">Strong keyword coverage.</span>';
    }

    const groupedSkillsEl = document.getElementById('groupedSkillsContainer');
    if (groupedSkillsEl) {
      groupedSkillsEl.innerHTML = (atsAnalysis.domainBreakdown || []).map((cat) => `
        <div class="kv-item">
          <div class="kv-label">${cat.category} (${cat.available.length}/${cat.totalInCategory})</div>
          <div style="margin-top:0.35rem; display:flex; flex-wrap:wrap; gap:0.25rem;">
            ${cat.available.length > 0
          ? cat.available.map((s) => `<span class="skill-badge skill-matched">${s}</span>`).join('')
          : '<span style="font-size:0.8rem; color:var(--text-muted);">None detected</span>'}
          </div>
        </div>
      `).join('');
    }

    // Resume Improvement Suggestions (6 structured buckets)
    const imp = atsAnalysis.improvements || {};
    const fillList = (id, items, dotClass, emptyText) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.innerHTML = items && items.length > 0
        ? items.map((t) => `<li><span class="insight-dot ${dotClass}"></span><span>${t}</span></li>`).join('')
        : `<li><span class="insight-dot green"></span><span>${emptyText}</span></li>`;
    };

    fillList('weakSectionsList', imp.weakSections, 'amber', 'All major resume sections look well structured.');
    fillList('missingInfoList', imp.missingInformation, 'amber', 'Key contact and education details are present.');
    fillList('grammarFormattingList', imp.grammarAndFormatting, 'indigo', 'Formatting and word count are well balanced.');
    fillList('summaryImprovementsList', imp.summaryImprovements, 'indigo', 'Professional summary detected.');
    fillList('skillsImprovementsList', imp.skillsImprovements, 'indigo', 'Strong technical skills balance.');
    fillList('actionableRecsList', imp.actionableRecommendations, 'green', 'Resume is well optimized for ATS.');
  } else {
    const emptyAnalysisEl = document.getElementById('analysisEmptyState');
    const analysisMainEl = document.getElementById('analysisContent');
    if (emptyAnalysisEl && analysisMainEl) {
      emptyAnalysisEl.style.display = 'block';
      analysisMainEl.style.display = 'none';
    }
    const categoryBars = document.getElementById('categoryBarsContainer');
    if (categoryBars) {
      categoryBars.innerHTML = '<p style="font-size:0.875rem; color:var(--text-muted);">Upload a PDF resume to visualize your ATS score and skill coverage.</p>';
    }
    const topMatchesEl = document.getElementById('topMatchesContainer');
    if (topMatchesEl) {
      topMatchesEl.innerHTML = '<p style="font-size:0.875rem; color:var(--text-muted);">Upload your resume to compute ranked job compatibility.</p>';
    }
  }

  // Application Tracker (dashboard.html)
  const appContainer = document.getElementById('myApplicationsContainer');
  if (appContainer) {
    try {
      const appRes = await fetch(`${window.API_ORIGIN}/api/applications/my-applications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (appRes.ok) {
        const apps = await appRes.json();
        const appCountEl = document.getElementById('applicationsCount');
        if (appCountEl) appCountEl.textContent = `${apps.length}`;

        if (apps.length === 0) {
          appContainer.innerHTML = `
            <div style="text-align: center; padding: 2rem 1rem;">
              <p style="font-size: 0.9rem; margin-bottom: 1rem;">You haven't applied to any roles yet.</p>
              <a href="jobs.html" class="btn btn-sm">Browse Open Roles</a>
            </div>
          `;
        } else {
          appContainer.innerHTML = apps.map((app) => {
            const statusStyle = window.CareerBoostUI.getStatusBadgeStyle(app.status);
            const isHired = app.status === 'Hired';
            const appliedDate = new Date(app.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' });
            const updatedDate = new Date(app.updatedAt || app.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' });

            const extraMeta = [];
            if (app.interviewDate) {
              extraMeta.push(`<span class="status-pill" style="background:var(--info-soft); color:var(--info); border:1px solid var(--info-border);">Interview: ${new Date(app.interviewDate).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>`);
            }
            if (isHired && app.hiredDate) {
              extraMeta.push(`<span class="status-pill" style="background:var(--success-soft); color:#047857; border:1px solid var(--success-border);">Hired on ${new Date(app.hiredDate).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</span>`);
            }

            return `
              <div class="app-tracker-card ${isHired ? 'is-hired' : ''}">
                <div class="app-tracker-top">
                  <div>
                    <div style="font-weight:700; font-size:0.98rem; color:var(--text-primary);">${app.job?.title || 'Job Role'}</div>
                    <div style="font-size:0.84rem; color:var(--text-secondary); margin-top:0.15rem;">
                      <strong>${app.job?.company || 'Company'}</strong>${app.job?.location ? ` · ${app.job.location}` : ''}
                    </div>
                    <div style="font-size:0.76rem; color:var(--text-muted); margin-top:0.35rem;">
                      Applied: ${appliedDate} · Last updated: ${updatedDate}
                    </div>
                    ${extraMeta.length > 0 ? `<div style="display:flex; gap:0.4rem; flex-wrap:wrap; margin-top:0.55rem;">${extraMeta.join('')}</div>` : ''}
                  </div>
                  <span class="status-pill" style="${statusStyle}">${app.status}</span>
                </div>
                ${window.CareerBoostUI.renderApplicationProgress(app.status)}
              </div>
            `;
          }).join('');
        }
      }
    } catch (err) {
      console.error('Failed to load applications:', err);
    }
  }
};

// Load User Profile + Employment Status + Edit Profile + Applications (profile.html)
const loadProfilePage = async () => {
  const profileContainer = document.getElementById('profileDetailsGrid');
  if (!profileContainer) return;

  const token = localStorage.getItem('token');
  if (!token) return;

  try {
    const [profileRes, resumeRes, appsRes] = await Promise.all([
      fetch(`${window.API_ORIGIN}/api/auth/profile`, { headers: { 'Authorization': `Bearer ${token}` } }),
      fetch(`${RESUME_API_URL}/my-resume?optional=1`, { headers: { 'Authorization': `Bearer ${token}` } }),
      fetch(`${window.API_ORIGIN}/api/applications/my-applications`, { headers: { 'Authorization': `Bearer ${token}` } })
    ]);

    const apps = appsRes.ok ? await appsRes.json() : [];

    if (profileRes.ok) {
      const user = await profileRes.json();
      const stored = JSON.parse(localStorage.getItem('user') || '{}');
      localStorage.setItem('user', JSON.stringify({ ...stored, ...user }));

      const initialsEl = document.getElementById('profileAvatar');
      const nameHeadEl = document.getElementById('profileFullName');
      const emailHeadEl = document.getElementById('profileEmailHeader');
      const roleBadgeEl = document.getElementById('profileRoleBadge');

      if (initialsEl && window.CareerBoostUI) initialsEl.textContent = window.CareerBoostUI.getInitials(user.name);
      if (nameHeadEl) nameHeadEl.textContent = user.name;
      if (emailHeadEl) emailHeadEl.textContent = user.email;
      if (roleBadgeEl) roleBadgeEl.textContent = user.role === 'admin' ? 'HR Admin' : 'Candidate';

      profileContainer.innerHTML = `
        <div class="kv-item">
          <div class="kv-label">Full Name</div>
          <div class="kv-value">${user.name || '—'}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Email Address</div>
          <div class="kv-value">${user.email || '—'}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Target Role</div>
          <div class="kv-value">${user.preferredRole || 'Not specified'}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Location</div>
          <div class="kv-value">${user.location || 'Not specified'}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Education</div>
          <div class="kv-value">${user.education || 'Not specified'}${user.graduationYear ? ` (${user.graduationYear})` : ''}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Member Since</div>
          <div class="kv-value">${user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : '—'}</div>
        </div>
      `;

      // Render Dedicated "Employment Status" Section
      const empContainer = document.getElementById('employmentStatusSection');
      if (empContainer) {
        const emp = user.employmentStatus || { status: 'Not Hired' };
        const isHired = emp.status === 'Hired';
        const latestApp = apps[0] || null;

        if (isHired) {
          const hiredDateText = emp.hiredDate
            ? new Date(emp.hiredDate).toLocaleDateString('en-IN', { dateStyle: 'long' })
            : 'Recorded';
          empContainer.innerHTML = `
            <div class="hired-banner" style="margin-bottom: 1rem;">
              <div>
                <div class="hired-banner-title">Status: Hired</div>
                <div class="hired-banner-meta">Official offer confirmed by HR in CareerBoost.</div>
              </div>
              <span class="status-pill" style="background: var(--success); color: #fff; font-weight:700;">HIRED</span>
            </div>
            <div class="profile-kv-grid">
              <div class="kv-item">
                <div class="kv-label">Current Employment Status</div>
                <div class="kv-value" style="color: var(--success);">Hired</div>
              </div>
              <div class="kv-item">
                <div class="kv-label">Company Name</div>
                <div class="kv-value">${emp.companyName || '—'}</div>
              </div>
              <div class="kv-item">
                <div class="kv-label">Job Title</div>
                <div class="kv-value">${emp.jobTitle || '—'}</div>
              </div>
              <div class="kv-item">
                <div class="kv-label">Hiring Date</div>
                <div class="kv-value">${hiredDateText}</div>
              </div>
              <div class="kv-item">
                <div class="kv-label">Application Status</div>
                <div class="kv-value" style="color: var(--success);">Hired (${apps.length} total application${apps.length === 1 ? '' : 's'})</div>
              </div>
            </div>
          `;
        } else {
          empContainer.innerHTML = `
            <div class="profile-kv-grid">
              <div class="kv-item">
                <div class="kv-label">Current Employment Status</div>
                <div class="kv-value">Seeking Opportunities</div>
              </div>
              <div class="kv-item">
                <div class="kv-label">Company Name</div>
                <div class="kv-value">—</div>
              </div>
              <div class="kv-item">
                <div class="kv-label">Job Title</div>
                <div class="kv-value">—</div>
              </div>
              <div class="kv-item">
                <div class="kv-label">Hiring Date</div>
                <div class="kv-value">—</div>
              </div>
              <div class="kv-item">
                <div class="kv-label">Latest Application Status</div>
                <div class="kv-value">${latestApp ? `${latestApp.status} (${latestApp.job?.company || ''})` : 'No applications yet'}</div>
              </div>
            </div>
          `;
        }
      }
    }

    // Separate per-application statuses list on Profile
    const profileAppsList = document.getElementById('profileApplicationsList');
    if (profileAppsList) {
      if (apps.length === 0) {
        profileAppsList.innerHTML = '<p style="font-size:0.875rem; color:var(--text-muted);">No job applications submitted yet.</p>';
      } else {
        profileAppsList.innerHTML = apps.map((app) => `
          <div class="list-item">
            <div>
              <h4>${app.job?.title || 'Job Role'}</h4>
              <p>${app.job?.company || 'Company'} · Applied ${new Date(app.createdAt).toLocaleDateString('en-IN')}${app.hiredDate ? ` · Hired ${new Date(app.hiredDate).toLocaleDateString('en-IN')}` : ''}</p>
            </div>
            <span class="status-pill" style="${window.CareerBoostUI.getStatusBadgeStyle(app.status)}">${app.status}</span>
          </div>
        `).join('');
      }
    }

    const resumeSummaryEl = document.getElementById('profileResumeSummary');
    if (resumeSummaryEl) {
      const resume = resumeRes.ok ? await resumeRes.json() : null;
      if (resume && resume._id) {
        resumeSummaryEl.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:1rem;">
            <div>
              <div style="font-weight:600; color:var(--text-primary);">${resume.fileName}</div>
              <div style="font-size:0.8rem; color:var(--text-muted);">${(resume.extractedSkills || []).length} extracted skills · ATS Score: ${resume.atsAnalysis?.atsScore ?? '—'}/100</div>
            </div>
            <div style="display:flex; gap:0.5rem;">
              <button type="button" class="btn btn-outline btn-sm" onclick="downloadPdfReport()">Download PDF Report</button>
              <a href="upload-resume.html" class="btn btn-outline btn-sm">Replace PDF</a>
            </div>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:0.25rem;">
            ${(resume.extractedSkills || []).map((s) => `<span class="skill-badge">${s}</span>`).join('')}
          </div>
        `;
      } else {
        resumeSummaryEl.innerHTML = `
          <p style="font-size:0.875rem; margin-bottom:0.85rem;">No resume uploaded yet.</p>
          <a href="upload-resume.html" class="btn btn-sm">Upload PDF Resume</a>
        `;
      }
    }

    const appSummaryEl = document.getElementById('profileAppsCount');
    if (appSummaryEl) {
      appSummaryEl.textContent = `${apps.length} submitted application${apps.length === 1 ? '' : 's'}`;
    }
  } catch (err) {
    console.error('Failed to load profile:', err);
  }
};

window.formatBytes = formatBytes;
window.loadResumeData = loadResumeData;
window.loadProfilePage = loadProfilePage;
window.downloadPdfReport = downloadPdfReport;

document.addEventListener('DOMContentLoaded', () => {
  initUploadHandler();

  const pdfBtn = document.getElementById('downloadPdfReportBtn');
  if (pdfBtn) {
    pdfBtn.addEventListener('click', () => downloadPdfReport());
  }

  const path = window.location.pathname;
  if (path.includes('dashboard.html') || path.includes('skills.html') || path.includes('resume-analysis.html') || path.includes('upload-resume.html')) {
    loadResumeData();
  }
  if (path.includes('profile.html')) {
    loadProfilePage();
  }
});
