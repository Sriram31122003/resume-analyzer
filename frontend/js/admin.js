window.API_ORIGIN = window.API_ORIGIN || (window.location.protocol === 'file:' ? 'http://localhost:5000' : '');
const JOBS_API_URL = `${window.API_ORIGIN}/api/jobs`;
const ADMIN_API_URL = `${window.API_ORIGIN}/api/admin`;

// Check Auth
const checkAdminAuth = () => {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user'));
  if (!token || !user || user.role !== 'admin') {
    window.location.href = 'dashboard.html';
    return null;
  }
  return token;
};

// Tab Switching Logic
const initTabs = () => {
  const tabs = document.querySelectorAll('.admin-tab');
  const contents = document.querySelectorAll('.tab-content');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      // Remove active from all
      tabs.forEach(t => t.classList.remove('active'));
      contents.forEach(c => c.classList.remove('active'));

      // Add active to clicked
      tab.classList.add('active');
      const targetId = tab.getAttribute('data-tab');
      document.getElementById(targetId).classList.add('active');
    });
  });
};

// Fetch and display System Stats
const loadAdminStats = async (token) => {
  try {
    const res = await fetch(`${ADMIN_API_URL}/stats`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (res.ok) {
      const stats = await res.json();
      document.getElementById('statUsers').textContent = stats.totalUsers;
      document.getElementById('statResumes').textContent = stats.totalResumes;
      document.getElementById('statJobs').textContent = stats.totalJobs;
      document.getElementById('statMatches').textContent = stats.totalMatches;
    }
  } catch (error) {
    console.error('Failed to load stats', error);
  }
};

// Fetch and display Users
const loadAdminUsers = async (token) => {
  try {
    const res = await fetch(`${ADMIN_API_URL}/users`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    const container = document.getElementById('adminUsersList');
    if (!container) return;

    if (res.ok) {
      const users = await res.json();
      if (users.length === 0) {
        container.innerHTML = '<p>No users found.</p>';
        return;
      }

      container.innerHTML = users.map(user => `
        <div class="list-item">
          <div>
            <h4>${user.name} <span class="badge ${user.role}">${user.role}</span></h4>
            <p>${user.email} | Joined: ${new Date(user.createdAt).toLocaleDateString()}</p>
          </div>
          <div class="action-btns">
            ${user.role !== 'admin' ? `<button class="btn btn-danger" onclick="deleteUser('${user._id}')">Delete</button>` : ''}
          </div>
        </div>
      `).join('');
    } else {
      container.innerHTML = '<p class="message error" style="display:block;">Failed to load users.</p>';
    }
  } catch (error) {
    console.error('Failed to load users', error);
  }
};

// Fetch and display jobs
const loadAdminJobs = async (token) => {
  try {
    const res = await fetch(JOBS_API_URL);
    const jobs = await res.json();
    
    const container = document.getElementById('adminJobsList');
    const countBadge = document.getElementById('activeJobsCount');
    if (countBadge) countBadge.textContent = `${jobs.length} Total`;
    if (!container) return;

    if (jobs.length === 0) {
      container.innerHTML = '<p>No jobs found.</p>';
      return;
    }

    container.innerHTML = jobs.map(job => `
      <div class="list-item">
        <div>
          <h4>${job.title}</h4>
          <p>${job.company} | ${job.location}</p>
        </div>
        <div class="action-btns">
          <button class="btn btn-danger" onclick="deleteJob('${job._id}')">Delete</button>
        </div>
      </div>
    `).join('');
  } catch (error) {
    document.getElementById('adminJobsList').innerHTML = '<p class="message error" style="display:block;">Failed to load jobs.</p>';
  }
};

// Handle Job Creation
const createJobForm = document.getElementById('createJobForm');
if (createJobForm) {
  createJobForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) return;
    
    const btn = document.getElementById('submitJobBtn');
    btn.textContent = 'Creating...';
    btn.disabled = true;

    // Convert comma-separated string to array and trim whitespace
    const skillsString = document.getElementById('requiredSkills').value;
    const requiredSkills = skillsString.split(',').map(s => s.trim()).filter(s => s.length > 0);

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
        showMessage('adminMsg', 'Job created successfully!', 'success');
        createJobForm.reset();
        loadAdminJobs(token); // Refresh list
        loadAdminStats(token); // Refresh stats
      } else {
        showMessage('adminMsg', data.message || 'Failed to create job', 'error');
      }
    } catch (error) {
      showMessage('adminMsg', 'Server error', 'error');
    } finally {
      btn.textContent = 'Create Job';
      btn.disabled = false;
    }
  });
}

// Handle Job Deletion
const deleteJob = async (id) => {
  if (!confirm('Are you sure you want to delete this job?')) return;
  
  const token = localStorage.getItem('token');
  if (!token) return;

  try {
    const res = await fetch(`${JOBS_API_URL}/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (res.ok) {
      loadAdminJobs(token);
      loadAdminStats(token);
    } else {
      alert('Failed to delete job');
    }
  } catch (error) {
    alert('Server error while deleting');
  }
};

// Handle User Deletion
const deleteUser = async (id) => {
  if (!confirm('Are you sure you want to permanently delete this user? This cannot be undone.')) return;
  
  const token = localStorage.getItem('token');
  if (!token) return;

  try {
    const res = await fetch(`${ADMIN_API_URL}/users/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (res.ok) {
      loadAdminUsers(token);
      loadAdminStats(token);
    } else {
      const data = await res.json();
      alert(data.message || 'Failed to delete user');
    }
  } catch (error) {
    alert('Server error while deleting user');
  }
};

// Fetch and display Applications
const loadAdminApplications = async (token) => {
  try {
    const res = await fetch(`${window.API_ORIGIN}/api/applications/all`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    const container = document.getElementById('adminApplicationsList');
    if (!container) return;

    if (res.ok) {
      const apps = await res.json();
      if (apps.length === 0) {
        container.innerHTML = '<p>No applications found.</p>';
        return;
      }

      container.innerHTML = apps.map(app => {
        let statusColor = 'var(--pastel-butter)';
        let statusBg = 'rgba(255, 232, 163, 0.12)';
        let statusBorder = 'rgba(255, 232, 163, 0.35)';

        if (app.status === 'Interview Scheduled') {
          statusColor = 'var(--pastel-sky)';
          statusBg = 'rgba(160, 216, 239, 0.14)';
          statusBorder = 'rgba(160, 216, 239, 0.4)';
        } else if (app.status === 'Hired') {
          statusColor = 'var(--pastel-mint)';
          statusBg = 'rgba(168, 230, 207, 0.14)';
          statusBorder = 'rgba(168, 230, 207, 0.4)';
        } else if (app.status === 'Rejected' || app.status === 'Not Selected') {
          statusColor = 'var(--pastel-rose)';
          statusBg = 'rgba(251, 180, 185, 0.14)';
          statusBorder = 'rgba(251, 180, 185, 0.4)';
        }

        const interviewLine = app.interviewDate
          ? `<p style="font-size:0.82rem; color: var(--pastel-sky); margin-top:0.35rem; font-weight:600;">📅 Interview: ${new Date(app.interviewDate).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>`
          : '';

        return `
          <div class="list-item">
            <div>
              <h4 style="color: var(--text-bright);">${app.user?.name || 'Candidate'} applied for <strong>${app.job?.title || 'Position'}</strong></h4>
              <p style="color: var(--text-secondary);">${app.user?.email || ''} | Applied: ${new Date(app.createdAt).toLocaleDateString('en-IN')}</p>
              ${interviewLine}
              <span style="display: inline-block; margin-top: 0.5rem; padding: 0.2rem 0.65rem; border-radius: var(--radius-full); font-size: 0.75rem; font-weight: 700; color: ${statusColor}; background: ${statusBg}; border: 1px solid ${statusBorder};">
                ${app.status}
              </span>
            </div>
            <div class="action-btns">
              <button class="btn btn-outline" style="padding: 0.4rem 1rem; font-size: 0.82rem;" onclick="openHRModal('${app._id}')">Review Profile & Resume →</button>
            </div>
          </div>
        `;
      }).join('');
    } else {
      container.innerHTML = '<p class="message error" style="display:block;">Failed to load applications.</p>';
    }
  } catch (error) {
    console.error('Failed to load applications', error);
  }
};

// Update Application Status (called from modal)
window.updateApplicationStatus = async (id, status, interviewDate) => {
  const token = localStorage.getItem('token');
  if (!token) return;

  const body = { status };
  if (interviewDate) body.interviewDate = interviewDate;

  try {
    const res = await fetch(`${window.API_ORIGIN}/api/applications/${id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(body)
    });

    if (res.ok) {
      closeHRModal();
      loadAdminApplications(token);
    } else {
      alert('Failed to update status');
    }
  } catch (error) {
    alert('Server error while updating status');
  }
};

// HR Modal State
let currentAppId = null;

// Open HR Profile Modal
window.openHRModal = async (appId) => {
  const token = localStorage.getItem('token');
  if (!token) return;

  currentAppId = appId;

  try {
    const res = await fetch(`${window.API_ORIGIN}/api/applications/${appId}/details`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!res.ok) { alert('Failed to load profile'); return; }

    const { application, resume, match } = await res.json();

    document.getElementById('modalName').textContent = application.user?.name || 'N/A';
    document.getElementById('modalEmail').textContent = application.user?.email || 'N/A';
    document.getElementById('modalJob').textContent = `${application.job?.title} @ ${application.job?.company}`;

    const score = match ? match.matchPercentage : 0;
    const scoreEl = document.getElementById('modalMatchScore');
    const barEl = document.getElementById('modalMatchBar');
    scoreEl.textContent = `${score}%`;
    const barColor = score >= 80 ? 'var(--status-success)' : score >= 50 ? 'var(--pastel-butter-dark)' : 'var(--pastel-rose)';
    scoreEl.style.color = barColor;
    barEl.style.width = `${score}%`;
    barEl.style.background = barColor;

    const skillsEl = document.getElementById('modalSkills');
    if (resume && resume.skills && resume.skills.length > 0) {
      skillsEl.innerHTML = resume.skills.map(s => `<span class="skill-badge" style="margin-right:0.4rem;">${s}</span>`).join(' ');
    } else {
      skillsEl.innerHTML = '<p style="color: var(--text-muted); font-size:0.9rem;">No skills extracted yet.</p>';
    }

    // Show resume PDF link if available
    const resumeSection = document.getElementById('resumeSection');
    const viewResumeBtn = document.getElementById('viewResumeBtn');
    if (resume && resume.filePath) {
      // filePath stored as backend path e.g. backend/uploads/file.pdf, serve via /uploads/
      const fileName = resume.filePath.split(/[\\/]/).pop();
      viewResumeBtn.href = `${window.API_ORIGIN}/uploads/${fileName}`;
      resumeSection.style.display = 'block';
    } else {
      resumeSection.style.display = 'none';
    }

    const scheduleSection = document.getElementById('scheduleSection');
    const alreadySection = document.getElementById('alreadyDecidedSection');
    const postInterviewSection = document.getElementById('postInterviewSection');

    // Reset all sections
    scheduleSection.style.display = 'none';
    alreadySection.style.display = 'none';
    postInterviewSection.style.display = 'none';

    if (application.status === 'Pending') {
      scheduleSection.style.display = 'block';
    } else if (application.status === 'Interview Scheduled') {
      postInterviewSection.style.display = 'block';
      document.getElementById('interviewInfoLine').textContent = application.interviewDate
        ? `Interview was on: ${new Date(application.interviewDate).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`
        : '';
    } else {
      alreadySection.style.display = 'block';
      alreadySection.innerHTML = `
        <p style="text-align:center; font-weight: 600; color: ${application.status === 'Hired' ? 'var(--success-color)' : 'var(--error-color)'}">
          Final Status: ${application.status}
          ${application.interviewDate ? `<br><span style="font-size:0.9rem; color:var(--text-muted);">📅 ${new Date(application.interviewDate).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>` : ''}
        </p>`;
    }

    document.getElementById('hrModal').classList.add('active');
  } catch (err) {
    alert('Server error loading profile');
  }
};

// Close HR Modal
window.closeHRModal = () => {
  document.getElementById('hrModal').classList.remove('active');
  document.getElementById('interviewDateInput').value = '';
  document.getElementById('resumeSection').style.display = 'none';
  currentAppId = null;
};

// Schedule Interview from modal
window.scheduleInterview = () => {
  const dateVal = document.getElementById('interviewDateInput').value;
  if (!dateVal) { alert('Please pick an interview date and time.'); return; }
  if (!currentAppId) return;
  updateApplicationStatus(currentAppId, 'Interview Scheduled', dateVal);
};

// Reject from modal
window.rejectApplication = () => {
  if (!currentAppId) return;
  if (confirm('Are you sure you want to reject this application?')) {
    updateApplicationStatus(currentAppId, 'Rejected');
  }
};

// Initialize Admin Dashboard
document.addEventListener('DOMContentLoaded', () => {
  const token = checkAdminAuth();
  if (token) {
    initTabs();
    loadAdminStats(token);
    loadAdminJobs(token);
    loadAdminUsers(token);
    loadAdminApplications(token);
  }
});
