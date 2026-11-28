window.API_ORIGIN = window.API_ORIGIN || (window.location.protocol === 'file:' ? 'http://localhost:5000' : '');
const JOBS_API_URL = `${window.API_ORIGIN}/api/jobs`;
const MATCHES_API_URL = `${window.API_ORIGIN}/api/matches`;

// Load All Jobs (Browse)
const loadAllJobs = async () => {
  try {
    const res = await fetch(JOBS_API_URL);
    const jobs = await res.json();
    
    const container = document.getElementById('jobsContainer');
    if (!container) return;

    if (jobs.length === 0) {
      container.innerHTML = '<p style="color: var(--text-secondary); padding: 1.5rem 0;">No active job postings right now. Check back soon!</p>';
      return;
    }

    container.innerHTML = jobs.map(job => `
      <div class="job-card">
        <a href="job-details.html?id=${job._id}" class="job-title">${job.title}</a>
        <div class="job-meta">
          <span>🏢 ${job.company}</span>
          <span>📍 ${job.location}</span>
          <span style="color: var(--pastel-butter);">💰 ${job.salaryRange || 'Competitive'}</span>
        </div>
        <div style="margin-top: auto; padding-top: 0.75rem; border-top: 1px solid var(--border-subtle); display: flex; flex-wrap: wrap; gap: 0.25rem;">
          ${job.requiredSkills.slice(0, 4).map(skill => `<span class="skill-badge">${skill}</span>`).join('')}
          ${job.requiredSkills.length > 4 ? `<span class="skill-badge" style="background: rgba(255,255,255,0.06); border-color: var(--border-subtle); color: var(--text-secondary);">+${job.requiredSkills.length - 4} more</span>` : ''}
        </div>
      </div>
    `).join('');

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

    // Check match percentage if logged in
    let matchSection = '';
    let isEligible = true;
    let eligibilityMessage = '';

    if (token) {
      try {
        const matchRes = await fetch(`${MATCHES_API_URL}/${id}`, { headers });
        if (matchRes.ok) {
          const matchData = await matchRes.json();
          const matchClass = matchData.matchPercentage >= 80 ? 'match-high' : (matchData.matchPercentage >= 50 ? 'match-med' : 'match-low');
          
          if (matchData.matchPercentage < 20) {
            isEligible = false;
            eligibilityMessage = '<p style="color: var(--pastel-rose); font-size: 0.9rem; margin-bottom: 1.25rem; font-weight: 600;">⚠️ You are not eligible to apply. A minimum 20% match is required for this role.</p>';
          }
          
          matchSection = `
            <div class="card card-lav" style="margin-bottom: 1.75rem; background: var(--bg-surface-elev);">
              <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1rem;">
                <h3 style="font-size: 1rem; color: var(--text-bright);">Your Role Compatibility</h3>
                <div class="match-indicator ${matchClass}">Match Score: ${matchData.matchPercentage}%</div>
              </div>
              
              <div style="margin-bottom: 0.85rem;">
                <p style="font-size: 0.82rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-secondary); margin-bottom: 0.4rem;">Matched Skills (You Have):</p>
                <div>
                  ${matchData.matchedSkills.length > 0 
                    ? matchData.matchedSkills.map(s => `<span class="skill-badge skill-matched">✓ ${s}</span>`).join('') 
                    : '<span style="font-size:0.85rem; color: var(--pastel-rose);">None detected in your resume</span>'}
                </div>
              </div>

              <div>
                <p style="font-size: 0.82rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-secondary); margin-bottom: 0.4rem;">Missing Required Skills:</p>
                <div>
                  ${matchData.missingSkills.length > 0 
                    ? matchData.missingSkills.map(s => `<span class="skill-badge skill-missing">✕ ${s}</span>`).join('') 
                    : '<span style="font-size:0.85rem; color: var(--status-success);">🎉 You possess all required skills!</span>'}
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
        <div class="card" style="margin-bottom: 1.75rem; background: var(--bg-surface-elev); border-left: 3px solid var(--pastel-sky);">
          <h3 style="font-size: 0.95rem; margin-bottom: 0.35rem;">Skill Compatibility Check</h3>
          <p style="color: var(--text-secondary); font-size: 0.9rem;">
            Please <a href="login.html" style="color: var(--pastel-mint); font-weight: 600;">Sign in</a> and upload your resume to see your compatibility percentage for this role.
          </p>
        </div>
      `;
    }

    const html = `
      <div class="card" style="max-width: 860px; margin: 0 auto; padding: 2.5rem;">
        <h1 style="font-size: 2.1rem; margin-bottom: 0.75rem; color: var(--text-bright);">${job.title}</h1>
        
        <div class="job-meta" style="font-size: 0.95rem; border-bottom: 1px solid var(--border-subtle); padding-bottom: 1.25rem; margin-bottom: 1.75rem;">
          <span>🏢 <strong>${job.company}</strong></span>
          <span>📍 ${job.location}</span>
          <span style="color: var(--pastel-butter);">💰 ${job.salaryRange || 'Not specified'}</span>
          <span>🎓 ${job.experienceLevel || 'All Levels'}</span>
        </div>

        ${matchSection}

        <div style="margin-bottom: 1.75rem;">
          <h3 style="font-size: 0.82rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-secondary); margin-bottom: 0.75rem;">Job Description</h3>
          <p style="line-height: 1.75; color: var(--text-primary); white-space: pre-wrap; font-size: 0.95rem;">${job.description}</p>
        </div>

        <div style="margin-bottom: 2.25rem;">
          <h3 style="font-size: 0.82rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-secondary); margin-bottom: 0.75rem;">Required Skills</h3>
          <div style="display: flex; flex-wrap: wrap; gap: 0.35rem;">
            ${job.requiredSkills.map(skill => `<span class="skill-badge">${skill}</span>`).join('')}
          </div>
        </div>
        
        <div style="text-align: center; padding-top: 1.5rem; border-top: 1px solid var(--border-subtle);">
          ${eligibilityMessage}
          <button class="btn btn-lg" 
                  style="width: 100%; max-width: 320px; ${!isEligible ? 'opacity: 0.45; cursor: not-allowed; background: #283142; color: #64748b; box-shadow: none; transform: none;' : ''}" 
                  ${!isEligible ? 'disabled' : ''} 
                  onclick="applyForJob(this, '${job._id}')">
            ${isEligible ? 'Apply For This Position →' : 'Match Under 20% (Ineligible)'}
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
    alert('Please log in to apply for this job.');
    window.location.href = 'login.html';
    return;
  }
  
  btn.textContent = 'Submitting Application...';
  btn.disabled = true;
  
  try {
    const res = await fetch(`${window.API_ORIGIN}/api/applications/${jobId}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const data = await res.json();

    if (res.ok) {
      btn.textContent = '✓ Application Submitted Successfully';
      btn.style.backgroundColor = 'var(--status-success)';
      btn.style.color = '#0b0e14';
    } else {
      btn.textContent = data.message || 'Already Applied';
      btn.style.backgroundColor = 'rgba(229, 115, 115, 0.2)';
      btn.style.color = 'var(--pastel-rose)';
      btn.style.borderColor = 'var(--pastel-rose)';
    }
  } catch (error) {
    btn.textContent = 'Error Submitting';
    btn.style.backgroundColor = 'rgba(229, 115, 115, 0.2)';
    btn.style.color = 'var(--pastel-rose)';
  }
};
