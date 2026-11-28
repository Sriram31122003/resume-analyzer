window.API_ORIGIN = window.API_ORIGIN || (window.location.protocol === 'file:' ? 'http://localhost:5000' : '');
const REC_API_URL = `${window.API_ORIGIN}/api/matches/recommendations`;

const loadRecommendations = async () => {
  const token = localStorage.getItem('token');
  const container = document.getElementById('recommendationsContainer');

  if (!token) {
    if (container) container.innerHTML = '<p class="message error">You must be logged in to view recommendations.</p>';
    return;
  }

  try {
    const res = await fetch(REC_API_URL, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const data = await res.json();

    if (!res.ok) {
      if (container) container.innerHTML = `<p class="message error">${data.message || 'Error loading recommendations'}</p>`;
      return;
    }

    if (data.length === 0) {
      if (container) {
        container.innerHTML = `
          <div class="card" style="text-align: center; padding: 3rem 1.5rem;">
            <p style="color: var(--text-secondary); margin-bottom: 1rem;">No jobs available to match against, or you haven't uploaded a resume yet.</p>
            <a href="upload-resume.html" class="btn">Upload Resume Now →</a>
          </div>
        `;
      }
      return;
    }

    // Render matches
    container.innerHTML = data.map(item => {
      const matchClass = item.matchPercentage >= 80 ? 'high-match' : (item.matchPercentage >= 50 ? 'med-match' : 'low-match');
      const isEligible = item.matchPercentage >= 20;

      return `
        <div class="rec-card" style="border-left: 4px solid ${isEligible ? 'var(--pastel-mint)' : 'var(--pastel-rose)'};">
          <div class="rec-info">
            <a href="job-details.html?id=${item.job._id}" class="job-title" style="font-size: 1.25rem;">${item.job.title}</a>
            <div class="job-meta">
              <span>🏢 ${item.job.company}</span>
              <span>📍 ${item.job.location}</span>
              <span style="color: var(--pastel-butter);">💰 ${item.job.salaryRange || 'Competitive'}</span>
              <span>🎓 ${item.job.experienceLevel || 'All Levels'}</span>
            </div>
            
            <div style="margin-top: 0.85rem;">
              <p style="font-size: 0.82rem; font-weight: 600; color: var(--text-secondary); margin-bottom: 0.35rem; text-transform: uppercase; letter-spacing: 0.05em;">
                Skills Matched in Resume:
              </p>
              <div style="display: flex; flex-wrap: wrap; gap: 0.3rem;">
                ${item.matchedSkills.length > 0 
                  ? item.matchedSkills.map(skill => `<span class="skill-badge skill-matched">✓ ${skill}</span>`).join('')
                  : '<span style="font-size:0.85rem; color: var(--pastel-rose);">None detected</span>'
                }
              </div>
            </div>
            
            <div style="margin-top: 1rem;">
              <a href="job-details.html?id=${item.job._id}" class="btn ${isEligible ? '' : 'btn-outline'}" style="font-size: 0.82rem; padding: 0.38rem 1rem;">
                ${isEligible ? 'View & Apply →' : 'View Role Details'}
              </a>
            </div>
          </div>

          <div class="rec-score">
            <div class="match-score">
              <div class="circle ${matchClass}">
                ${item.matchPercentage}%
              </div>
              <p style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 0.5rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em;">
                ${isEligible ? 'Eligible' : 'Under 20%'}
              </p>
            </div>
          </div>
        </div>
      `;
    }).join('');

  } catch (error) {
    if (container) container.innerHTML = '<p class="message error">Failed to load recommendations. Please ensure you have uploaded a resume first.</p>';
  }
};
