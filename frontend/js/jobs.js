window.API_ORIGIN = window.API_ORIGIN || (window.location.protocol === 'file:' ? 'http://localhost:5000' : '');
const JOBS_API_URL = `${window.API_ORIGIN}/api/jobs`;
const MATCHES_API_URL = `${window.API_ORIGIN}/api/matches`;

let allLoadedJobs = [];

const renderJobsGrid = (jobs) => {
  const container = document.getElementById('jobsContainer');
  const countBadge = document.getElementById('jobsCountBadge');
  if (countBadge) countBadge.textContent = `${jobs.length} role${jobs.length === 1 ? '' : 's'}`;
  if (!container) return;

  if (jobs.length === 0) {
    container.innerHTML = '<div class="card" style="grid-column:1/-1; text-align:center; padding:2.5rem 1rem;"><p>No matching job postings found.</p></div>';
    return;
  }

  container.innerHTML = jobs.map((job) => `
    <div class="job-card">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;">
        <a href="job-details.html?id=${job._id}" class="job-title">${job.title}</a>
      </div>
      <div class="job-meta">
        <span>${job.company}</span>
        <span>${job.location}</span>
        <span style="background:var(--success-soft); color:var(--success); border:1px solid var(--success-border);">${job.salaryRange || 'Competitive'}</span>
      </div>
      ${job.experienceLevel ? `<div style="font-size:0.78rem; color:var(--text-muted); margin-bottom:0.85rem;">${job.experienceLevel}</div>` : ''}
      <div style="margin-top: auto; padding-top: 0.75rem; border-top: 1px solid var(--border-hairline); display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
        <div style="display: flex; flex-wrap: wrap; gap: 0.15rem;">
          ${(job.requiredSkills || []).slice(0, 3).map((skill) => `<span class="skill-badge">${skill}</span>`).join('')}
          ${(job.requiredSkills || []).length > 3 ? `<span class="skill-badge">+${job.requiredSkills.length - 3}</span>` : ''}
        </div>
        <a href="job-details.html?id=${job._id}" style="font-size:0.8125rem; font-weight:600; white-space:nowrap;">Details →</a>
      </div>
    </div>
  `).join('');
};

const applyJobFilters = () => {
  const searchVal = (document.getElementById('jobSearchInput')?.value || '').trim().toLowerCase();
  const locVal = document.getElementById('jobLocationFilter')?.value || '';

  const filtered = allLoadedJobs.filter((job) => {
    const matchesLoc = !locVal || job.location === locVal;
    const matchesText = !searchVal ||
      job.title.toLowerCase().includes(searchVal) ||
      job.company.toLowerCase().includes(searchVal) ||
      (job.requiredSkills || []).some((s) => s.toLowerCase().includes(searchVal));
    return matchesLoc && matchesText;
  });

  renderJobsGrid(filtered);
};

// Load All Jobs (Browse)
const loadAllJobs = async () => {
  try {
    const res = await fetch(JOBS_API_URL);
    const jobs = await res.json();
    allLoadedJobs = Array.isArray(jobs) ? jobs : [];

    // Populate real location options
    const locSelect = document.getElementById('jobLocationFilter');
    if (locSelect) {
      const locations = Array.from(new Set(allLoadedJobs.map((j) => j.location).filter(Boolean))).sort();
      locSelect.innerHTML = `<option value="">All locations</option>` +
        locations.map((loc) => `<option value="${loc}">${loc}</option>`).join('');
      locSelect.addEventListener('change', applyJobFilters);
    }

    const searchInput = document.getElementById('jobSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', applyJobFilters);
    }

    renderJobsGrid(allLoadedJobs);
  } catch (error) {
    const container = document.getElementById('jobsContainer');
    if (container) container.innerHTML = '<p class="message error">Failed to load jobs from server.</p>';
  }
};

// Load Single Job Details
const loadJobDetails = async (id) => {
  const token = localStorage.getItem('token');
  const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

  try {
    const res = await fetch(`${JOBS_API_URL}/${id}`);
    const job = await res.json();

    if (!res.ok) {
      document.getElementById('jobDetailContainer').innerHTML = `<p class="message error">${job.message || 'Job not found'}</p>`;
      return;
    }

    let matchSection = '';
    let isEligible = true;
    let eligibilityMessage = '';

    if (token) {
      try {
        let matchData = null;
        const matchRes = await fetch(`${MATCHES_API_URL}/${id}`, { headers });
        if (matchRes.ok) {
          matchData = await matchRes.json();
        } else if (matchRes.status === 404) {
          // Compute & upsert match records via existing recommendations endpoint if missing for this job
          const recRes = await fetch(`${MATCHES_API_URL}/recommendations`, { headers });
          if (recRes.ok) {
            const recs = await recRes.json();
            matchData = recs.find((r) => r.job && r.job._id === id) || null;
          }
        }

        if (matchData) {
          const matchClass = matchData.matchPercentage >= 80 ? 'match-high' : (matchData.matchPercentage >= 50 ? 'match-med' : 'match-low');

          if (matchData.matchPercentage < 20) {
            isEligible = false;
            eligibilityMessage = '<p style="color: var(--danger); font-size: 0.875rem; margin-bottom: 1rem; font-weight: 600;">Minimum 20% skill match is required to apply for this position.</p>';
          }

          matchSection = `
            <div class="card" style="margin-bottom: 1.5rem; background: var(--bg-hover);">
              <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1rem;">
                <div>
                  <h3 style="font-size: 0.95rem;">Role Compatibility</h3>
                  <p style="font-size: 0.8rem; color: var(--text-muted);">Calculated against your uploaded resume</p>
                </div>
                <div class="match-indicator ${matchClass}">${matchData.matchPercentage}% match</div>
              </div>

              <div style="margin-bottom: 0.85rem;">
                <div class="kv-label" style="margin-bottom: 0.35rem;">Matched Skills</div>
                <div>
                  ${(matchData.matchedSkills || []).length > 0
              ? matchData.matchedSkills.map((s) => `<span class="skill-badge skill-matched">✓ ${s}</span>`).join('')
              : '<span style="font-size:0.85rem; color: var(--danger);">None detected in your resume</span>'}
                </div>
              </div>

              <div>
                <div class="kv-label" style="margin-bottom: 0.35rem;">Missing Required Skills</div>
                <div>
                  ${(matchData.missingSkills || []).length > 0
              ? matchData.missingSkills.map((s) => `<span class="skill-badge skill-missing">✕ ${s}</span>`).join('')
              : '<span style="font-size:0.85rem; color: var(--success); font-weight:500;">You possess all required skills for this role.</span>'}
                </div>
              </div>
            </div>
          `;
        }
      } catch (err) {
        console.error('Failed to get match data', err);
      }
    } else {
      matchSection = `
        <div class="card" style="margin-bottom: 1.5rem; background: var(--bg-hover);">
          <h3 style="font-size: 0.95rem; margin-bottom: 0.3rem;">Check your compatibility</h3>
          <p style="font-size: 0.875rem;">
            <a href="login.html" style="font-weight: 600;">Sign in</a> and upload your PDF resume to view your match score and apply.
          </p>
        </div>
      `;
    }

    const html = `
      <div class="card" style="max-width: 860px; margin: 0 auto; padding: 2rem;">
        <h1 style="font-size: 1.75rem; margin-bottom: 0.75rem;">${job.title}</h1>

        <div class="job-meta" style="font-size: 0.875rem; border-bottom: 1px solid var(--border-hairline); padding-bottom: 1.15rem; margin-bottom: 1.5rem;">
          <span><strong>${job.company}</strong></span>
          <span>${job.location}</span>
          <span style="background:var(--success-soft); color:var(--success); border:1px solid var(--success-border);">${job.salaryRange || 'Not specified'}</span>
          <span>${job.experienceLevel || 'All Levels'}</span>
        </div>

        ${matchSection}

        <div style="margin-bottom: 1.5rem;">
          <div class="kv-label" style="margin-bottom: 0.5rem;">Job Description</div>
          <p style="line-height: 1.7; color: var(--text-secondary); white-space: pre-wrap; font-size: 0.9375rem;">${job.description}</p>
        </div>

        <div style="margin-bottom: 1.75rem;">
          <div class="kv-label" style="margin-bottom: 0.5rem;">Required Skills</div>
          <div style="display: flex; flex-wrap: wrap; gap: 0.25rem;">
            ${(job.requiredSkills || []).map((skill) => `<span class="skill-badge">${skill}</span>`).join('')}
          </div>
        </div>

        <div style="padding-top: 1.25rem; border-top: 1px solid var(--border-hairline); display:flex; flex-direction:column; align-items:flex-start;">
          ${eligibilityMessage}
          <button class="btn btn-lg"
                  ${!isEligible ? 'disabled' : ''}
                  onclick="applyForJob(this, '${job._id}')">
            ${isEligible ? 'Apply for this position' : 'Match under 20% (Ineligible)'}
          </button>
        </div>
      </div>
    `;

    document.getElementById('jobDetailContainer').innerHTML = html;
  } catch (error) {
    document.getElementById('jobDetailContainer').innerHTML = '<p class="message error">Failed to load job details.</p>';
  }
};

// Handle Job Application
window.applyForJob = async (btn, jobId) => {
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = 'login.html';
    return;
  }

  btn.textContent = 'Submitting application...';
  btn.disabled = true;

  try {
    const res = await fetch(`${window.API_ORIGIN}/api/applications/${jobId}`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    const data = await res.json();

    if (res.ok) {
      btn.textContent = 'Application submitted';
      btn.className = 'btn btn-lg btn-success';
    } else {
      btn.textContent = data.message || 'Already applied';
      btn.className = 'btn btn-lg btn-danger';
    }
  } catch (error) {
    btn.textContent = 'Error submitting';
    btn.className = 'btn btn-lg btn-danger';
  }
};
