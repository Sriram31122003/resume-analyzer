window.API_ORIGIN = window.API_ORIGIN || (window.location.protocol === 'file:' ? 'http://localhost:5000' : '');
const REC_API_URL = `${window.API_ORIGIN}/api/matches/recommendations`;

let allRecommendations = [];

const renderRecommendations = (items) => {
  const container = document.getElementById('recommendationsContainer');
  const summaryEl = document.getElementById('matchesSummary');
  if (summaryEl) {
    const eligible = items.filter((i) => i.matchPercentage >= 20).length;
    summaryEl.textContent = `${items.length} role${items.length === 1 ? '' : 's'} · ${eligible} eligible (20%+)`;
  }
  if (!container) return;

  if (items.length === 0) {
    container.innerHTML = `
      <div class="card" style="text-align:center; padding:2.5rem 1rem;">
        <p>No roles match your current filter criteria.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = items.map((item) => {
    const matchClass = item.matchPercentage >= 80 ? 'high-match' : (item.matchPercentage >= 50 ? 'med-match' : 'low-match');
    const isEligible = item.matchPercentage >= 20;

    return `
      <div class="rec-card">
        <div class="rec-info">
          <a href="job-details.html?id=${item.job._id}" class="job-title" style="font-size: 1.1rem;">${item.job.title}</a>
          <div class="job-meta">
            <span>${item.job.company}</span>
            <span>${item.job.location}</span>
            <span style="background:var(--success-soft); color:var(--success); border:1px solid var(--success-border);">${item.job.salaryRange || 'Competitive'}</span>
            <span>${item.job.experienceLevel || 'All Levels'}</span>
          </div>

          <div style="margin-top: 0.75rem;">
            <div class="kv-label" style="margin-bottom: 0.25rem;">Matched &amp; Missing Skills</div>
            <div style="display: flex; flex-wrap: wrap; gap: 0.2rem;">
              ${(item.matchedSkills || []).map((skill) => `<span class="skill-badge skill-matched">✓ ${skill}</span>`).join('')}
              ${(item.missingSkills || []).slice(0, 4).map((skill) => `<span class="skill-badge skill-missing">✕ ${skill}</span>`).join('')}
              ${(item.missingSkills || []).length > 4 ? `<span class="skill-badge">+${item.missingSkills.length - 4} missing</span>` : ''}
            </div>
          </div>
        </div>

        <div class="rec-score">
          <div class="match-score">
            <div class="circle ${matchClass}">${item.matchPercentage}%</div>
          </div>
          <span style="font-size: 0.75rem; font-weight: 600; color: ${isEligible ? 'var(--success)' : 'var(--danger)'};">
            ${isEligible ? 'Eligible' : 'Under 20%'}
          </span>
          <a href="job-details.html?id=${item.job._id}" class="btn ${isEligible ? '' : 'btn-outline'} btn-sm" style="width:100%;">
            ${isEligible ? 'View & apply' : 'Details'}
          </a>
        </div>
      </div>
    `;
  }).join('');
};

const applyMatchFilters = () => {
  const searchVal = (document.getElementById('matchSearchInput')?.value || '').trim().toLowerCase();
  const threshold = Number(document.getElementById('matchFilterSelect')?.value || 0);

  const filtered = allRecommendations.filter((item) => {
    const passesThreshold = item.matchPercentage >= threshold;
    const passesSearch = !searchVal ||
      item.job.title.toLowerCase().includes(searchVal) ||
      item.job.company.toLowerCase().includes(searchVal) ||
      item.job.location.toLowerCase().includes(searchVal) ||
      (item.matchedSkills || []).some((s) => s.toLowerCase().includes(searchVal));
    return passesThreshold && passesSearch;
  });

  renderRecommendations(filtered);
};

const loadRecommendations = async () => {
  const token = localStorage.getItem('token');
  const container = document.getElementById('recommendationsContainer');

  if (!token) {
    if (container) container.innerHTML = '<p class="message error">You must be signed in to view recommendations.</p>';
    return;
  }

  try {
    const res = await fetch(REC_API_URL, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    const data = await res.json();

    if (!res.ok) {
      if (container) {
        container.innerHTML = `
          <div class="card" style="text-align: center; padding: 2.5rem 1.5rem;">
            <p style="margin-bottom: 1rem;">${data.message || 'Please upload your resume first to view job matches.'}</p>
            <a href="upload-resume.html" class="btn">Upload PDF Resume</a>
          </div>
        `;
      }
      return;
    }

    allRecommendations = Array.isArray(data) ? data : [];

    if (allRecommendations.length === 0) {
      if (container) {
        container.innerHTML = `
          <div class="card" style="text-align: center; padding: 2.5rem 1.5rem;">
            <p style="margin-bottom: 1rem;">No jobs available to match against yet.</p>
            <a href="upload-resume.html" class="btn">Upload Resume</a>
          </div>
        `;
      }
      return;
    }

    const searchInput = document.getElementById('matchSearchInput');
    const filterSelect = document.getElementById('matchFilterSelect');
    if (searchInput) searchInput.addEventListener('input', applyMatchFilters);
    if (filterSelect) filterSelect.addEventListener('change', applyMatchFilters);

    renderRecommendations(allRecommendations);
  } catch (error) {
    if (container) container.innerHTML = '<p class="message error">Failed to load recommendations. Ensure you have uploaded a resume first.</p>';
  }
};
