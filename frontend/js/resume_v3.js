window.API_ORIGIN = window.API_ORIGIN || (window.location.protocol === 'file:' ? 'http://localhost:5000' : '');
const RESUME_API_URL = `${window.API_ORIGIN}/api/resume`;

// Handle Resume Upload
const uploadBtn = document.getElementById('uploadBtn');
if (uploadBtn) {
  uploadBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    
    const fileInput = document.getElementById('resumeFile');
    const file = fileInput ? fileInput.files[0] : null;
    const msgEl = document.getElementById('uploadMsg');
    
    if (!file) {
      if (msgEl) {
        msgEl.className = 'message error';
        msgEl.textContent = 'Please choose a PDF resume file to upload.';
        msgEl.style.display = 'block';
      } else {
        alert('Please choose a PDF resume file first!');
      }
      return;
    }

    const formData = new FormData();
    formData.append('resume', file);

    const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = 'login.html';
      return;
    }
    
    const originalText = uploadBtn.textContent;
    uploadBtn.textContent = 'Analyzing Resume...';
    uploadBtn.disabled = true;

    try {
      const res = await fetch(`${RESUME_API_URL}/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();

      if (res.ok) {
        if (msgEl) {
          msgEl.className = 'message success';
          msgEl.textContent = '✓ Resume parsed successfully! Calculating job matches...';
          msgEl.style.display = 'block';
        }
        setTimeout(() => {
          window.location.href = 'job-recommendations.html';
        }, 1200);
      } else {
        uploadBtn.textContent = originalText;
        uploadBtn.disabled = false;
        if (msgEl) {
          msgEl.className = 'message error';
          msgEl.textContent = data.message || 'Upload failed. Please check the file.';
          msgEl.style.display = 'block';
        }
      }
    } catch (error) {
      uploadBtn.textContent = originalText;
      uploadBtn.disabled = false;
      if (msgEl) {
        msgEl.className = 'message error';
        msgEl.textContent = 'Network or server error while uploading resume.';
        msgEl.style.display = 'block';
      }
    }
  });
}

// Load Resume Data on Dashboard & Profile
const loadResumeData = async () => {
  const token = localStorage.getItem('token');
  if (!token) return;

  try {
    const res = await fetch(`${RESUME_API_URL}/my-resume`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (res.ok) {
      const resume = await res.json();
      
      // Update Resume Status card
      const resumeStatusEl = document.getElementById('resumeStatus');
      const resumeStatusLink = document.getElementById('resumeStatusLink');
      if (resumeStatusEl) {
        resumeStatusEl.textContent = 'Uploaded ✓';
        resumeStatusEl.style.color = 'var(--pastel-mint)';
        if (resumeStatusLink) {
          resumeStatusLink.textContent = 'View Recommendations →';
          resumeStatusLink.href = 'job-recommendations.html';
        }
      }

      // Profile completion
      const profileEl = document.getElementById('profileCompletion');
      if (profileEl) {
        profileEl.textContent = '100%';
        profileEl.style.color = 'var(--pastel-mint)';
        const profileLink = document.getElementById('profileLink');
        if (profileLink) { 
          profileLink.textContent = 'Profile Complete ✓'; 
          profileLink.style.color = 'var(--pastel-mint)'; 
        }
      }
      
      // Total Skills
      const totalSkillsEl = document.getElementById('totalSkills');
      if (totalSkillsEl && resume.extractedSkills) {
        totalSkillsEl.textContent = resume.extractedSkills.length;
      }

      // Display Skills if container exists (e.g. skills.html or resume-analysis.html)
      const skillsContainer = document.getElementById('skillsContainer');
      if (skillsContainer) {
        if (resume.extractedSkills && resume.extractedSkills.length > 0) {
          skillsContainer.innerHTML = resume.extractedSkills.map(skill => 
            `<span class="skill-badge">${skill}</span>`
          ).join('');
        } else {
          skillsContainer.innerHTML = '<p style="color: var(--text-secondary);">No technical skills detected yet. Please re-upload your resume.</p>';
        }
      }
      
      // Fetch Matches to calculate average
      try {
        const matchesRes = await fetch(`${window.API_ORIGIN}/api/matches/my-matches`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (matchesRes.ok) {
          const matches = await matchesRes.json();
          const avgMatchEl = document.getElementById('avgMatch');
          if (avgMatchEl && matches.length > 0) {
            const sum = matches.reduce((acc, m) => acc + m.matchPercentage, 0);
            const avg = Math.round(sum / matches.length);
            avgMatchEl.textContent = `${avg}%`;
          } else if (avgMatchEl) {
            avgMatchEl.textContent = '0%';
          }
        }
      } catch (matchErr) {
        console.error('Failed to fetch matches for average', matchErr);
      }
    }

    // Fetch My Applications
    try {
      const appRes = await fetch(`${window.API_ORIGIN}/api/applications/my-applications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const container = document.getElementById('myApplicationsContainer');
      if (container && appRes.ok) {
        const apps = await appRes.json();
        if (apps.length === 0) {
          container.innerHTML = `
            <div class="card" style="text-align: center; padding: 2.5rem 1.5rem;">
              <p style="color: var(--text-secondary); margin-bottom: 1rem;">You haven't applied to any roles yet.</p>
              <a href="jobs.html" class="btn">Browse Available Jobs →</a>
            </div>
          `;
        } else {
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
              ? `<div style="display:inline-flex; align-items:center; gap:0.4rem; margin-top:0.5rem; padding:0.25rem 0.65rem; border-radius:var(--radius-full); background:rgba(199,179,229,0.12); border:1px solid rgba(199,179,229,0.3); color:var(--pastel-lavender); font-size:0.82rem; font-weight:600;">
                  📅 Interview Scheduled: ${new Date(app.interviewDate).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                </div>`
              : '';

            return `
              <div class="card" style="margin-bottom: 0.85rem; padding: 1.25rem 1.5rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
                <div>
                  <h4 style="margin: 0; font-size: 1.05rem; font-weight: 700; color: var(--text-bright);">${app.job?.title || 'Job Deleted'}</h4>
                  <p style="margin: 0.2rem 0 0; font-size: 0.88rem; color: var(--text-secondary);">${app.job?.company || ''} ${app.job?.location ? `• 📍 ${app.job.location}` : ''}</p>
                  ${interviewLine}
                </div>
                <div style="text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 0.35rem;">
                  <span style="display: inline-block; padding: 0.25rem 0.8rem; border-radius: var(--radius-full); font-size: 0.8rem; font-weight: 700; color: ${statusColor}; background: ${statusBg}; border: 1px solid ${statusBorder};">
                    ${app.status}
                  </span>
                  <span style="font-size: 0.78rem; color: var(--text-muted);">Applied on ${new Date(app.createdAt).toLocaleDateString('en-IN')}</span>
                </div>
              </div>
            `;
          }).join('');
        }
      }
    } catch (err) {
      console.error('Failed to load applications', err);
    }
  } catch (error) {
    console.error('Failed to fetch resume data', error);
  }
};

// Auto load dashboard data
if (window.location.pathname.includes('dashboard.html') || window.location.pathname.includes('skills.html') || window.location.pathname.includes('resume-analysis.html')) {
  document.addEventListener('DOMContentLoaded', loadResumeData);
}
