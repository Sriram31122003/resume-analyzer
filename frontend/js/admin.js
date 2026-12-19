window.API_ORIGIN = window.API_ORIGIN || (window.location.protocol === 'file:' ? 'http://localhost:5000' : '');
const JOBS_API_URL = `${window.API_ORIGIN}/api/jobs`;
const ADMIN_API_URL = `${window.API_ORIGIN}/api/admin`;

let adminJobsCache = [];
let adminCandidatesCache = [];
let adminAppsCache = [];
let currentAppId = null;

const SECTION_LABELS = {
  overview: 'HR Overview',
  candidates: 'Candidate Management',
  applications: 'Applications & Hiring',
  jobs: 'Job Postings'
};

// Verify live admin role against backend + localStorage
const checkAdminAuth = async () => {
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.replace('login.html');
    return null;
  }

  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('user'));
  } catch {
    user = null;
  }

  try {
    const res = await fetch(`${window.API_ORIGIN}/api/auth/profile`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.replace('login.html');
      return null;
    }
    if (res.ok) {
      const freshUser = await res.json();
      user = { ...(user || {}), ...freshUser };
      localStorage.setItem('user', JSON.stringify(user));
    }
  } catch {
    // fallback to cached user
  }

  if (!user || user.role !== 'admin') {
    window.location.replace('dashboard.html');
    return null;
  }

  return token;
};

// Switch HR Section seamlessly from either HR Sidebar or Tabs
window.switchHRSection = (targetId) => {
  const tabs = document.querySelectorAll('.admin-tab');
  const navBtns = document.querySelectorAll('.hr-nav-btn');
  const contents = document.querySelectorAll('.tab-content');

  tabs.forEach((t) => t.classList.toggle('active', t.getAttribute('data-tab') === targetId));
  navBtns.forEach((b) => b.classList.toggle('active', b.getAttribute('data-hr-tab') === targetId));
  contents.forEach((c) => c.classList.toggle('active', c.id === targetId));

  const titleEl = document.getElementById('hrActiveSectionTitle');
  if (titleEl) titleEl.textContent = SECTION_LABELS[targetId] || 'HR Management';

  // Close mobile sidebar drawer if open
  document.getElementById('appSidebar')?.classList.remove('open');
  document.getElementById('sidebarBackdrop')?.classList.remove('open');
};

const initTabs = () => {
  document.querySelectorAll('.admin-tab').forEach((tab) => {
    tab.addEventListener('click', () => window.switchHRSection(tab.getAttribute('data-tab')));
  });
  document.querySelectorAll('.hr-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => window.switchHRSection(btn.getAttribute('data-hr-tab')));
  });
  const tabParam = new URLSearchParams(window.location.search).get('tab');
  if (tabParam && SECTION_LABELS[tabParam]) {
    window.switchHRSection(tabParam);
  }
};

// Load HR Overview KPIs & Funnel Visualization
const loadAdminStats = async (token) => {
  try {
    const res = await fetch(`${ADMIN_API_URL}/stats`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (res.ok) {
      const stats = await res.json();
      const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val ?? 0;
      };
      set('statCandidates', stats.totalCandidates);
      set('statApplications', stats.totalApplications);

      const sc = stats.statusCounts || {};
      set('statShortlisted', sc.shortlisted);
      set('statInterviews', sc.interviewScheduled);
      set('statSelected', sc.selected);
      set('statHired', sc.hired);
      set('statRejected', sc.rejected);

      const jobsBadge = document.getElementById('hrActiveJobsBadge');
      if (jobsBadge) jobsBadge.textContent = `${stats.totalJobs || 0} Active Jobs`;

      // Render Pipeline Funnel Bars
      const funnelEl = document.getElementById('hrFunnelBars');
      if (funnelEl) {
        const total = Math.max(1, stats.totalApplications || 0);
        const rows = [
          { label: 'Applied', count: sc.applied || 0, cls: '' },
          { label: 'Under Review', count: sc.underReview || 0, cls: 'amber' },
          { label: 'Shortlisted', count: sc.shortlisted || 0, cls: '' },
          { label: 'Interview Scheduled', count: sc.interviewScheduled || 0, cls: 'sky' },
          { label: 'Selected', count: sc.selected || 0, cls: 'sky' },
          { label: 'Hired', count: sc.hired || 0, cls: 'emerald' },
          { label: 'Rejected', count: sc.rejected || 0, cls: 'amber' }
        ];
        funnelEl.innerHTML = rows.map((r) => {
          const pct = stats.totalApplications ? Math.round((r.count / total) * 100) : 0;
          return `
            <div class="bar-row">
              <div class="bar-label-row">
                <span>${r.label}</span>
                <span>${r.count} (${pct}%)</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill ${r.cls}" style="width: ${pct}%;"></div>
              </div>
            </div>
          `;
        }).join('');
      }
    }
  } catch (error) {
    console.error('Failed to load stats', error);
  }
};

// Render Recent Hiring Activity from real applications
const renderRecentActivity = (apps) => {
  const el = document.getElementById('hrRecentActivity');
  if (!el) return;

  const events = [];
  apps.forEach((app) => {
    const history = Array.isArray(app.statusHistory) && app.statusHistory.length > 0
      ? app.statusHistory
      : [{ status: app.status, changedAt: app.updatedAt || app.createdAt, changedByName: 'System' }];

    const latest = history[history.length - 1];
    events.push({
      appId: app._id,
      candidateName: app.user?.name || 'Candidate',
      jobTitle: app.job?.title || 'Role',
      company: app.job?.company || '',
      status: latest.status || app.status,
      changedAt: latest.changedAt || app.updatedAt || app.createdAt,
      actor: latest.changedByName || 'HR'
    });
  });

  events.sort((a, b) => new Date(b.changedAt) - new Date(a.changedAt));

  if (events.length === 0) {
    el.innerHTML = '<p style="font-size:0.875rem; color:var(--text-muted);">No application activity recorded yet.</p>';
    return;
  }

  el.innerHTML = events.slice(0, 6).map((ev) => `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; padding:0.65rem 0; border-bottom:1px solid var(--border-hairline);">
      <div style="min-width:0;">
        <div style="font-size:0.85rem; font-weight:600; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
          ${ev.candidateName} · <span style="font-weight:400; color:var(--text-secondary);">${ev.jobTitle}</span>
        </div>
        <div style="font-size:0.75rem; color:var(--text-muted);">
          ${ev.company ? `${ev.company} · ` : ''}By ${ev.actor} · ${new Date(ev.changedAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
        </div>
      </div>
      <span class="status-pill" style="${window.CareerBoostUI.getStatusBadgeStyle(ev.status)}">${ev.status}</span>
    </div>
  `).join('');
};

// Render Candidate Management Directory (only registered candidates role === 'user')
const renderCandidatesList = (candidates) => {
  const container = document.getElementById('hrCandidatesList');
  const countEl = document.getElementById('candidatesFilterCount');
  if (countEl) countEl.textContent = `${candidates.length} Candidate${candidates.length === 1 ? '' : 's'}`;
  if (!container) return;

  if (candidates.length === 0) {
    container.innerHTML = '<p style="font-size:0.875rem; color:var(--text-muted);">No candidates match your filter criteria.</p>';
    return;
  }

  container.innerHTML = candidates.map((cand) => {
    const emp = cand.employmentStatus;
    const isHired = emp && emp.status === 'Hired';
    const empPill = isHired
      ? `<span class="status-pill" style="background:var(--success-soft); color:#047857; border:1px solid var(--success-border);">Hired · ${emp.companyName || ''} (${emp.jobTitle || ''})</span>`
      : `<span class="status-pill" style="background:var(--bg-subtle); color:var(--text-secondary);">Not Hired</span>`;

    return `
      <div class="list-item" style="${isHired ? 'border-color: var(--success-border); background: #f8fefb;' : ''}">
        <div style="min-width:0; flex:1;">
          <h4 style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
            <span>${cand.name}</span>
            ${empPill}
          </h4>
          <p>
            ${cand.email}
            ${cand.preferredRole ? ` · Target: ${cand.preferredRole}` : ''}
            ${cand.location ? ` · ${cand.location}` : ''}
          </p>
          <p style="margin-top:0.2rem; color:var(--text-muted);">
            ${cand.hasResume ? `Resume: ${cand.skillsCount} skills${cand.atsScore !== null ? ` · ATS Score: ${cand.atsScore}/100` : ''}` : 'No resume uploaded'}
            · ${cand.applicationsCount || 0} application${cand.applicationsCount === 1 ? '' : 's'}
          </p>
        </div>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-sm" onclick="openCandidateModal('${cand._id}')">View Profile</button>
          <button type="button" class="btn btn-danger btn-sm" onclick="deleteUser('${cand._id}')">Remove</button>
        </div>
      </div>
    `;
  }).join('');
};

const applyCandidateFilters = () => {
  const q = (document.getElementById('candidateSearch')?.value || '').trim().toLowerCase();
  const filter = document.getElementById('candidateFilter')?.value || '';

  const filtered = adminCandidatesCache.filter((c) => {
    const isHired = c.employmentStatus?.status === 'Hired';
    if (filter === 'hired' && !isHired) return false;
    if (filter === 'seeking' && isHired) return false;
    if (filter === 'resume' && !c.hasResume) return false;
    if (filter === 'applied' && (c.applicationsCount || 0) === 0) return false;

    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.location || '').toLowerCase().includes(q) ||
      (c.preferredRole || '').toLowerCase().includes(q) ||
      (c.employmentStatus?.companyName || '').toLowerCase().includes(q) ||
      (c.extractedSkills || []).some((s) => s.toLowerCase().includes(q))
    );
  });

  renderCandidatesList(filtered);
};

const loadCandidatesDirectory = async (token) => {
  try {
    const res = await fetch(`${ADMIN_API_URL}/users`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const container = document.getElementById('hrCandidatesList');
    if (!container) return;

    if (res.ok) {
      const users = await res.json();
      // Filter strictly to candidates (role === 'user') for Candidate Management
      adminCandidatesCache = (Array.isArray(users) ? users : []).filter((u) => u.role !== 'admin');
      applyCandidateFilters();
    } else {
      container.innerHTML = '<p class="message error" style="display:block;">Failed to load candidates.</p>';
    }
  } catch (error) {
    console.error('Failed to load candidates', error);
  }
};

// Candidate Profile Modal (from Candidate Management tab)
window.openCandidateModal = (candidateId) => {
  const cand = adminCandidatesCache.find((c) => c._id === candidateId);
  if (!cand) return;

  document.getElementById('candModalName').textContent = cand.name;
  document.getElementById('candModalMeta').textContent =
    `${cand.email}${cand.phone ? ` · ${cand.phone}` : ''}${cand.location ? ` · ${cand.location}` : ''}${cand.preferredRole ? ` · Target: ${cand.preferredRole}` : ''}`;

  const emp = cand.employmentStatus;
  const empBadgeEl = document.getElementById('candModalEmpBadge');
  if (emp && emp.status === 'Hired') {
    const hDate = emp.hiredDate ? new Date(emp.hiredDate).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : '';
    empBadgeEl.innerHTML = `
      <span class="status-pill" style="background:var(--success-soft); color:#047857; border:1px solid var(--success-border);">
        Hired at ${emp.companyName} (${emp.jobTitle})${hDate ? ` · ${hDate}` : ''}
      </span>
    `;
  } else {
    empBadgeEl.innerHTML = '<span class="status-pill" style="background:var(--bg-subtle); color:var(--text-secondary);">Currently Not Hired</span>';
  }

  const resumeInfoEl = document.getElementById('candModalResumeInfo');
  const skillsEl = document.getElementById('candModalSkills');
  if (cand.hasResume) {
    const fileName = cand.resumeFilePath ? cand.resumeFilePath.split(/[\\/]/).pop() : '';
    const pdfLink = fileName
      ? `<a href="${window.API_ORIGIN}/uploads/${fileName}" target="_blank" class="btn btn-outline btn-sm">Open PDF</a>`
      : '';
    resumeInfoEl.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
        <span><strong>${cand.resumeFileName}</strong> · ATS Score: <strong>${cand.atsScore ?? '—'}/100</strong></span>
        ${pdfLink}
      </div>
    `;
    skillsEl.innerHTML = (cand.extractedSkills || []).map((s) => `<span class="skill-badge">${s}</span>`).join('');
  } else {
    resumeInfoEl.innerHTML = '<span style="color:var(--text-muted);">Candidate has not uploaded a resume yet.</span>';
    skillsEl.innerHTML = '';
  }

  const appsEl = document.getElementById('candModalApps');
  const apps = cand.applicationsSummary || [];
  if (apps.length === 0) {
    appsEl.innerHTML = '<p style="font-size:0.85rem; color:var(--text-muted);">No job applications submitted yet.</p>';
  } else {
    appsEl.innerHTML = apps.map((app) => `
      <div class="list-item" style="margin-bottom:0.5rem;">
        <div>
          <h4>${app.job?.title || 'Job Role'} · <span style="font-weight:400; color:var(--text-secondary);">${app.job?.company || ''}</span></h4>
          <p>Applied ${new Date(app.createdAt).toLocaleDateString('en-IN')}${app.hiredDate ? ` · Hired ${new Date(app.hiredDate).toLocaleDateString('en-IN')}` : ''}</p>
        </div>
        <div style="display:flex; align-items:center; gap:0.5rem;">
          <span class="status-pill" style="${window.CareerBoostUI.getStatusBadgeStyle(app.status)}">${app.status}</span>
          <button type="button" class="btn btn-outline btn-sm" onclick="closeCandidateModal(); openHRModal('${app._id}')">Update Status</button>
        </div>
      </div>
    `).join('');
  }

  document.getElementById('candidateProfileModal').classList.add('active');
};

window.closeCandidateModal = () => {
  document.getElementById('candidateProfileModal').classList.remove('active');
};

// Render & Filter Active Jobs
const renderAdminJobsList = (jobs) => {
  const container = document.getElementById('adminJobsList');
  const countBadge = document.getElementById('activeJobsCount');
  if (countBadge) countBadge.textContent = `${jobs.length} Total`;
  if (!container) return;

  if (jobs.length === 0) {
    container.innerHTML = '<p style="font-size:0.875rem;">No jobs found.</p>';
    return;
  }

  container.innerHTML = jobs.map((job) => `
    <div class="list-item">
      <div style="min-width:0;">
        <h4>${job.title}</h4>
        <p>${job.company} · ${job.location}${job.salaryRange ? ` · ${job.salaryRange}` : ''}</p>
      </div>
      <div class="action-btns">
        <button class="btn btn-danger btn-sm" onclick="deleteJob('${job._id}')">Delete</button>
      </div>
    </div>
  `).join('');
};

const loadAdminJobs = async () => {
  try {
    const res = await fetch(JOBS_API_URL);
    const jobs = await res.json();
    adminJobsCache = Array.isArray(jobs) ? jobs : [];
    renderAdminJobsList(adminJobsCache);
  } catch (error) {
    const container = document.getElementById('adminJobsList');
    if (container) container.innerHTML = '<p class="message error" style="display:block;">Failed to load jobs.</p>';
  }
};

// Create Job Handler
const createJobForm = document.getElementById('createJobForm');
if (createJobForm) {
  createJobForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) return;

    const btn = document.getElementById('submitJobBtn');
    const originalText = btn.textContent;
    btn.textContent = 'Publishing...';
    btn.disabled = true;

    const skillsString = document.getElementById('requiredSkills').value;
    const requiredSkills = skillsString.split(',').map((s) => s.trim()).filter((s) => s.length > 0);

    const jobData = {
      title: document.getElementById('title').value,
      company: document.getElementById('company').value,
      location: document.getElementById('location').value,
      salaryRange: document.getElementById('salaryRange').value,
      experienceLevel: document.getElementById('experienceLevel').value,
      requiredSkills,
      description: document.getElementById('description').value
    };

    try {
      const res = await fetch(JOBS_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(jobData)
      });

      const data = await res.json();

      if (res.ok) {
        showMessage('adminMsg', 'Job listing published successfully.', 'success');
        createJobForm.reset();
        loadAdminJobs();
        loadAdminStats(token);
      } else {
        showMessage('adminMsg', data.message || 'Failed to create job', 'error');
      }
    } catch (error) {
      showMessage('adminMsg', 'Server error while publishing job.', 'error');
    } finally {
      btn.textContent = originalText;
      btn.disabled = false;
    }
  });
}

window.deleteJob = async (id) => {
  if (!confirm('Are you sure you want to delete this job?')) return;
  const token = localStorage.getItem('token');
  if (!token) return;

  try {
    const res = await fetch(`${JOBS_API_URL}/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      loadAdminJobs();
      loadAdminStats(token);
    } else {
      alert('Failed to delete job');
    }
  } catch (error) {
    alert('Server error while deleting');
  }
};

window.deleteUser = async (id) => {
  if (!confirm('Are you sure you want to permanently delete this candidate and their applications?')) return;
  const token = localStorage.getItem('token');
  if (!token) return;

  try {
    const res = await fetch(`${ADMIN_API_URL}/users/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      await Promise.all([
        loadCandidatesDirectory(token),
        loadAdminApplications(token),
        loadAdminStats(token)
      ]);
    } else {
      const data = await res.json();
      alert(data.message || 'Failed to delete candidate');
    }
  } catch (error) {
    alert('Server error while deleting candidate');
  }
};

// Applications & Hiring Pipeline
const renderAdminApplications = (apps) => {
  const container = document.getElementById('adminApplicationsList');
  const countEl = document.getElementById('appsFilterCount');
  if (countEl) countEl.textContent = `${apps.length} Application${apps.length === 1 ? '' : 's'}`;
  if (!container) return;

  if (apps.length === 0) {
    container.innerHTML = '<p style="font-size:0.875rem; color:var(--text-muted);">No matching applications found.</p>';
    return;
  }

  container.innerHTML = apps.map((app) => {
    const statusStyle = window.CareerBoostUI.getStatusBadgeStyle(app.status);
    const isHired = app.status === 'Hired';
    const interviewLine = app.interviewDate
      ? `<p style="font-size:0.78rem; color:var(--info); margin-top:0.2rem; font-weight:600;">Interview: ${new Date(app.interviewDate).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>`
      : '';
    const hiredLine = isHired && app.hiredDate
      ? `<p style="font-size:0.78rem; color:#047857; margin-top:0.2rem; font-weight:600;">Hired on: ${new Date(app.hiredDate).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</p>`
      : '';

    return `
      <div class="list-item" style="${isHired ? 'border-color: var(--success-border); background: #f8fefb;' : ''}">
        <div style="min-width:0;">
          <h4>${app.user?.name || 'Candidate'} · <span style="font-weight:500; color:var(--text-secondary);">${app.job?.title || 'Position'} (${app.job?.company || ''})</span></h4>
          <p>${app.user?.email || ''} · Applied ${new Date(app.createdAt).toLocaleDateString('en-IN')} · Updated ${new Date(app.updatedAt || app.createdAt).toLocaleDateString('en-IN')}</p>
          ${interviewLine}
          ${hiredLine}
        </div>
        <div style="display:flex; align-items:center; gap:0.65rem; flex-wrap:wrap;">
          <span class="status-pill" style="${statusStyle}">${app.status}</span>
          <button class="btn btn-outline btn-sm" onclick="openHRModal('${app._id}')">Manage Status</button>
        </div>
      </div>
    `;
  }).join('');
};

const applyAdminAppFilters = () => {
  const q = (document.getElementById('adminAppSearch')?.value || '').trim().toLowerCase();
  const statusFilter = document.getElementById('adminAppStatusFilter')?.value || '';

  const filtered = adminAppsCache.filter((app) => {
    const normalized = app.status === 'Pending' ? 'Applied' : (app.status === 'Not Selected' ? 'Rejected' : app.status);
    if (statusFilter && normalized !== statusFilter && app.status !== statusFilter) return false;
    if (!q) return true;
    return (
      (app.user?.name || '').toLowerCase().includes(q) ||
      (app.user?.email || '').toLowerCase().includes(q) ||
      (app.job?.title || '').toLowerCase().includes(q) ||
      (app.job?.company || '').toLowerCase().includes(q)
    );
  });

  renderAdminApplications(filtered);
};

const loadAdminApplications = async (token) => {
  try {
    const res = await fetch(`${window.API_ORIGIN}/api/applications/all`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    const container = document.getElementById('adminApplicationsList');
    if (!container) return;

    if (res.ok) {
      const apps = await res.json();
      adminAppsCache = Array.isArray(apps) ? apps : [];
      applyAdminAppFilters();
      renderRecentActivity(adminAppsCache);
    } else {
      container.innerHTML = '<p class="message error" style="display:block;">Failed to load applications.</p>';
    }
  } catch (error) {
    console.error('Failed to load applications', error);
  }
};

window.updateApplicationStatus = async (id, status, interviewDate = '', hrNotes = '') => {
  const token = localStorage.getItem('token');
  if (!token) return;

  const body = { status };
  if (interviewDate) body.interviewDate = interviewDate;
  if (hrNotes) body.hrNotes = hrNotes;

  const saveBtn = document.getElementById('saveHiringStatusBtn');
  const origText = saveBtn ? saveBtn.textContent : '';
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';
  }

  try {
    const res = await fetch(`${window.API_ORIGIN}/api/applications/${id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(body)
    });

    const data = await res.json();

    if (res.ok) {
      closeHRModal();
      await Promise.all([
        loadAdminApplications(token),
        loadCandidatesDirectory(token),
        loadAdminStats(token)
      ]);
    } else {
      alert(data.message || 'Failed to update hiring status');
    }
  } catch (error) {
    alert('Server error while updating status');
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = origText;
    }
  }
};

window.openHRModal = async (appId) => {
  const token = localStorage.getItem('token');
  if (!token) return;

  currentAppId = appId;

  try {
    const res = await fetch(`${window.API_ORIGIN}/api/applications/${appId}/details`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!res.ok) { alert('Failed to load candidate details'); return; }

    const { application, resume, match } = await res.json();

    document.getElementById('modalName').textContent = application.user?.name || 'N/A';
    document.getElementById('modalEmail').textContent = application.user?.email || 'N/A';
    document.getElementById('modalJob').textContent = `${application.job?.title || ''} @ ${application.job?.company || ''}`;

    const empEl = document.getElementById('modalEmpStatus');
    if (empEl) {
      const emp = application.user?.employmentStatus;
      if (emp && emp.status === 'Hired') {
        empEl.innerHTML = `<span class="status-pill" style="background:var(--success-soft); color:#047857; border:1px solid var(--success-border);">Currently Hired: ${emp.companyName} (${emp.jobTitle})</span>`;
      } else {
        empEl.innerHTML = `<span class="status-pill" style="background:var(--bg-subtle); color:var(--text-secondary);">Currently Not Hired</span>`;
      }
    }

    const score = match ? match.matchPercentage : 0;
    const scoreEl = document.getElementById('modalMatchScore');
    const barEl = document.getElementById('modalMatchBar');
    const atsLabelEl = document.getElementById('modalAtsLabel');
    scoreEl.textContent = `${score}%`;
    if (atsLabelEl) {
      atsLabelEl.textContent = resume?.atsScore !== null && resume?.atsScore !== undefined
        ? `Job Match (${score}%) · Resume ATS Score: ${resume.atsScore}/100`
        : 'Calculated Job Match Score';
    }
    const barColor = score >= 80 ? 'var(--success)' : score >= 50 ? 'var(--warning)' : 'var(--danger)';
    scoreEl.style.color = barColor;
    barEl.style.width = `${score}%`;
    barEl.style.background = barColor;

    const skillsEl = document.getElementById('modalSkills');
    if (resume && resume.skills && resume.skills.length > 0) {
      skillsEl.innerHTML = resume.skills.map((s) => `<span class="skill-badge">${s}</span>`).join('');
    } else {
      skillsEl.innerHTML = '<p style="color: var(--text-muted); font-size:0.875rem;">No skills extracted yet.</p>';
    }

    const resumeSection = document.getElementById('resumeSection');
    const viewResumeBtn = document.getElementById('viewResumeBtn');
    if (resume && resume.filePath) {
      const fileName = resume.filePath.split(/[\\/]/).pop();
      viewResumeBtn.href = `${window.API_ORIGIN}/uploads/${fileName}`;
      resumeSection.style.display = 'block';
    } else {
      resumeSection.style.display = 'none';
    }

    const statusSelect = document.getElementById('hrStatusSelect');
    const normalizedStatus = application.status === 'Pending' ? 'Applied' : (application.status === 'Not Selected' ? 'Rejected' : application.status);
    if (statusSelect) statusSelect.value = normalizedStatus;

    const dateInput = document.getElementById('interviewDateInput');
    if (dateInput) dateInput.value = application.interviewDate || '';

    const notesInput = document.getElementById('hrNotesInput');
    if (notesInput) notesInput.value = application.hrNotes || '';

    const historyEl = document.getElementById('modalStatusHistory');
    if (historyEl) {
      const history = Array.isArray(application.statusHistory) ? [...application.statusHistory].reverse() : [];
      if (history.length === 0) {
        historyEl.innerHTML = '<p style="color:var(--text-muted);">No status updates logged yet.</p>';
      } else {
        historyEl.innerHTML = history.map((h) => `
          <div style="padding:0.45rem 0; border-bottom:1px solid var(--border-hairline);">
            <div style="display:flex; justify-content:space-between; gap:0.5rem;">
              <strong style="color:var(--text-primary);">${h.status}</strong>
              <span style="color:var(--text-muted);">${new Date(h.changedAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</span>
            </div>
            <div style="color:var(--text-muted);">
              By ${h.changedByName || 'HR'} (${h.changedByEmail || ''})${h.note ? ` — ${h.note}` : ''}
            </div>
          </div>
        `).join('');
      }
    }

    document.getElementById('hrModal').classList.add('active');
  } catch (err) {
    alert('Server error loading profile');
  }
};

window.closeHRModal = () => {
  document.getElementById('hrModal').classList.remove('active');
  const dateInput = document.getElementById('interviewDateInput');
  if (dateInput) dateInput.value = '';
  const notesInput = document.getElementById('hrNotesInput');
  if (notesInput) notesInput.value = '';
  document.getElementById('resumeSection').style.display = 'none';
  currentAppId = null;
};

window.saveHiringStatusUpdate = () => {
  if (!currentAppId) return;
  const status = document.getElementById('hrStatusSelect')?.value;
  const interviewDate = document.getElementById('interviewDateInput')?.value || '';
  const hrNotes = document.getElementById('hrNotesInput')?.value || '';

  if (status === 'Interview Scheduled' && !interviewDate) {
    alert('Please pick an interview date and time before scheduling.');
    return;
  }
  updateApplicationStatus(currentAppId, status, interviewDate, hrNotes);
};

document.addEventListener('DOMContentLoaded', async () => {
  const token = await checkAdminAuth();
  if (token) {
    initTabs();
    loadAdminStats(token);
    loadAdminJobs();
    loadCandidatesDirectory(token);
    loadAdminApplications(token);

    document.getElementById('adminAppSearch')?.addEventListener('input', applyAdminAppFilters);
    document.getElementById('adminAppStatusFilter')?.addEventListener('change', applyAdminAppFilters);

    document.getElementById('candidateSearch')?.addEventListener('input', applyCandidateFilters);
    document.getElementById('candidateFilter')?.addEventListener('change', applyCandidateFilters);

    const adminJobSearch = document.getElementById('adminJobSearch');
    if (adminJobSearch) {
      adminJobSearch.addEventListener('input', () => {
        const q = adminJobSearch.value.trim().toLowerCase();
        const filtered = !q
          ? adminJobsCache
          : adminJobsCache.filter((j) =>
              j.title.toLowerCase().includes(q) ||
              j.company.toLowerCase().includes(q) ||
              j.location.toLowerCase().includes(q)
            );
        renderAdminJobsList(filtered);
      });
    }
  }
});
