/**
 * CareerBoost SaaS UI Shell, Role-Separated Sidebars & Status Helpers
 * Renders a completely separate HR Management Console shell for Admins
 * and a Candidate Workspace shell for normal users.
 */
(() => {
  const ICONS = {
    overview: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
    upload: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    analysis: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    matches: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><line x1="12" y1="3" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="21"/></svg>',
    jobs: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>',
    skills: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
    profile: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    candidates: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    pipeline: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
    admin: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    logout: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    menu: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>'
  };

  const HIRING_STAGES = [
    'Applied',
    'Under Review',
    'Shortlisted',
    'Interview Scheduled',
    'Selected',
    'Hired'
  ];

  const PAGE_TITLES = {
    'dashboard.html': 'Dashboard',
    'upload-resume.html': 'Resume Upload',
    'resume-analysis.html': 'ATS & Skill Analysis',
    'job-recommendations.html': 'Job Matches',
    'jobs.html': 'Browse Jobs',
    'job-details.html': 'Job Details',
    'skills.html': 'Skills Matrix',
    'profile.html': 'Account Profile',
    'admin-dashboard.html': 'HR Management Console'
  };

  const getInitials = (name = 'User') => {
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const getStatusBadgeStyle = (status) => {
    switch (status) {
      case 'Hired':
        return 'background: var(--success-soft); color: #047857; border: 1px solid var(--success-border); font-weight: 700;';
      case 'Selected':
        return 'background: #ecfeff; color: #0e7490; border: 1px solid #a5f3fc;';
      case 'Interview Scheduled':
        return 'background: var(--info-soft); color: var(--info); border: 1px solid var(--info-border);';
      case 'Shortlisted':
        return 'background: var(--accent-soft); color: var(--accent); border: 1px solid var(--accent-border);';
      case 'Under Review':
        return 'background: var(--warning-soft); color: var(--warning); border: 1px solid var(--warning-border);';
      case 'Rejected':
      case 'Not Selected':
        return 'background: var(--danger-soft); color: var(--danger); border: 1px solid var(--danger-border);';
      default:
        return 'background: var(--bg-subtle); color: var(--text-secondary); border: 1px solid var(--border-hairline);';
    }
  };

  const renderApplicationProgress = (status) => {
    if (status === 'Rejected' || status === 'Not Selected') {
      return `
        <div style="display:flex; align-items:center; gap:0.5rem; margin-top:0.25rem;">
          <div style="flex:1; height:5px; border-radius:var(--radius-full); background:var(--danger-soft); overflow:hidden;">
            <div style="width:100%; height:100%; background:var(--danger);"></div>
          </div>
          <span style="font-size:0.72rem; font-weight:600; color:var(--danger);">Closed (${status})</span>
        </div>
      `;
    }

    const normalized = status === 'Pending' ? 'Applied' : status;
    const activeIndex = Math.max(0, HIRING_STAGES.indexOf(normalized));

    return `
      <div class="tracker-steps">
        ${HIRING_STAGES.map((stage, idx) => {
          const isDone = idx < activeIndex;
          const isCurrent = idx === activeIndex;
          const isHiredStage = stage === 'Hired';
          const cls = [
            'tracker-step',
            isDone ? 'done' : '',
            isCurrent ? 'current' : '',
            isHiredStage ? 'hired-step' : ''
          ].filter(Boolean).join(' ');

          return `
            <div class="${cls}" title="${stage}">
              <div class="tracker-bar"></div>
              <span class="tracker-step-label">${stage === 'Interview Scheduled' ? 'Interview' : stage}</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
  };

  // Dedicated HR / Admin Sidebar & Topbar (ZERO User Dashboard widgets/links)
  const buildHRSidebar = (sidebarEl, topbarEl, user) => {
    document.body.classList.add('hr-workspace');

    const hrTabBtn = (tabId, label, iconKey, isDefault = false) => `
      <button type="button" class="sidebar-link hr-nav-btn ${isDefault ? 'active' : ''}" data-hr-tab="${tabId}" style="width:100%; border:none; background:transparent; text-align:left; cursor:pointer;">
        ${ICONS[iconKey]}
        <span>${label}</span>
      </button>
    `;

    if (sidebarEl) {
      sidebarEl.innerHTML = `
        <div class="sidebar-brand hr-sidebar-brand">
          <a href="admin-dashboard.html" class="logo" style="color:#ffffff;">
            <span class="logo-mark" style="background:#4f46e5;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            </span>
            CareerBoost
          </a>
          <span class="hr-portal-badge">HR Portal</span>
        </div>
        <nav class="sidebar-nav" aria-label="HR Management Navigation">
          <div>
            <div class="sidebar-group-label" style="color:#64748b;">Recruitment Suite</div>
            <div class="sidebar-menu">
              ${hrTabBtn('overview', 'HR Overview', 'overview', true)}
              ${hrTabBtn('candidates', 'Candidate Management', 'candidates')}
              ${hrTabBtn('applications', 'Applications & Hiring', 'pipeline')}
              ${hrTabBtn('jobs', 'Job Postings', 'jobs')}
            </div>
          </div>
          <div>
            <div class="sidebar-group-label" style="color:#64748b;">Public Portal</div>
            <div class="sidebar-menu">
              <a href="jobs.html" class="sidebar-link">
                ${ICONS.analysis}
                <span>Public Job Board</span>
              </a>
            </div>
          </div>
        </nav>
        <div class="sidebar-footer hr-sidebar-footer">
          <div class="sidebar-user">
            <div class="user-avatar" style="background:rgba(79,70,229,0.25); color:#c7d2fe; border-color:rgba(129,140,248,0.4);">
              ${getInitials(user ? user.name : 'HR')}
            </div>
            <div class="sidebar-user-meta">
              <div class="sidebar-user-name" style="color:#f8fafc;">${user ? user.name : 'HR Manager'}</div>
              <div class="sidebar-user-email" style="color:#94a3b8;">${user ? user.email : 'HR Admin'}</div>
            </div>
          </div>
          <button type="button" id="sidebarLogoutBtn" class="btn btn-sm" style="width:100%; justify-content:center; padding:0.4rem 0.75rem; background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.16); color:#f8fafc;">
            ${ICONS.logout}
            <span>Sign out</span>
          </button>
        </div>
      `;
    }

    if (topbarEl) {
      topbarEl.innerHTML = `
        <div class="topbar-left">
          <button type="button" class="mobile-menu-btn" id="mobileMenuBtn" aria-label="Open navigation">
            ${ICONS.menu}
          </button>
          <div class="topbar-breadcrumb">
            <span class="hr-topbar-tag">HR &amp; Admin Workspace</span>
            <span>/</span>
            <strong id="hrActiveSectionTitle">HR Overview</strong>
          </div>
        </div>
        <div class="topbar-actions">
          <button type="button" class="btn btn-outline btn-sm" onclick="window.switchHRSection ? window.switchHRSection('candidates') : (window.location.href = 'admin-dashboard.html?tab=candidates')">Candidates</button>
          <button type="button" class="btn btn-sm" onclick="window.switchHRSection ? window.switchHRSection('jobs') : (window.location.href = 'admin-dashboard.html?tab=jobs')">+ Post Job</button>
        </div>
      `;
    }
  };

  // Dedicated Candidate User Sidebar & Topbar (ZERO HR/Admin controls)
  const buildUserSidebar = (sidebarEl, topbarEl, user, currentFile) => {
    const linkItem = (href, label, iconKey) => {
      const active = currentFile === href || (href === 'jobs.html' && currentFile === 'job-details.html');
      return `<a href="${href}" class="sidebar-link ${active ? 'active' : ''}">${ICONS[iconKey]}<span>${label}</span></a>`;
    };

    if (sidebarEl) {
      sidebarEl.innerHTML = `
        <div class="sidebar-brand">
          <a href="dashboard.html" class="logo">
            <span class="logo-mark">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            </span>
            CareerBoost
          </a>
          <span class="role-pill">Candidate</span>
        </div>
        <nav class="sidebar-nav" aria-label="Candidate Navigation">
          <div>
            <div class="sidebar-group-label">Resume &amp; ATS</div>
            <div class="sidebar-menu">
              ${linkItem('dashboard.html', 'Overview', 'overview')}
              ${linkItem('upload-resume.html', 'Upload Resume', 'upload')}
              ${linkItem('resume-analysis.html', 'ATS & Skill Analysis', 'analysis')}
            </div>
          </div>
          <div>
            <div class="sidebar-group-label">Opportunities</div>
            <div class="sidebar-menu">
              ${linkItem('job-recommendations.html', 'Job Matches', 'matches')}
              ${linkItem('jobs.html', 'Browse Jobs', 'jobs')}
            </div>
          </div>
          <div>
            <div class="sidebar-group-label">Account</div>
            <div class="sidebar-menu">
              ${linkItem('skills.html', 'Skills Matrix', 'skills')}
              ${linkItem('profile.html', 'Profile', 'profile')}
            </div>
          </div>
        </nav>
        <div class="sidebar-footer">
          <div class="sidebar-user">
            <div class="user-avatar">${getInitials(user ? user.name : 'U')}</div>
            <div class="sidebar-user-meta">
              <div class="sidebar-user-name">${user ? user.name : 'Guest'}</div>
              <div class="sidebar-user-email">${user ? user.email : 'Not signed in'}</div>
            </div>
          </div>
          <button type="button" id="sidebarLogoutBtn" class="btn btn-outline btn-sm" style="width: 100%; justify-content: center; padding: 0.4rem 0.75rem;">
            ${ICONS.logout}
            <span>Sign out</span>
          </button>
        </div>
      `;
    }

    if (topbarEl) {
      const pageTitle = PAGE_TITLES[currentFile] || 'Workspace';
      topbarEl.innerHTML = `
        <div class="topbar-left">
          <button type="button" class="mobile-menu-btn" id="mobileMenuBtn" aria-label="Open navigation">
            ${ICONS.menu}
          </button>
          <div class="topbar-breadcrumb">
            <span>CareerBoost</span>
            <span>/</span>
            <strong>${pageTitle}</strong>
          </div>
        </div>
        <div class="topbar-actions">
          ${currentFile !== 'resume-analysis.html' ? `<a href="resume-analysis.html" class="btn btn-outline btn-sm">ATS Report</a>` : ''}
          ${currentFile !== 'upload-resume.html' ? `<a href="upload-resume.html" class="btn btn-sm">Upload PDF</a>` : ''}
        </div>
      `;
    }
  };

  const buildSidebarAppShell = () => {
    const shell = document.getElementById('appShell');
    if (!shell) return;

    const token = localStorage.getItem('token');
    let user = null;
    try {
      user = JSON.parse(localStorage.getItem('user'));
    } catch {
      user = null;
    }

    const currentFile = window.location.pathname.split('/').pop() || 'dashboard.html';
    const isPublicBrowsePage = currentFile === 'jobs.html' || currentFile === 'job-details.html';

    if (!token && isPublicBrowsePage) {
      document.body.classList.remove('has-sidebar');
      document.getElementById('appSidebar')?.remove();
      document.getElementById('appTopbar')?.remove();

      const header = document.createElement('header');
      header.className = 'site-header';
      header.innerHTML = `
        <div class="site-header-inner">
          <a href="index.html" class="logo">
            <span class="logo-mark">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            </span>
            CareerBoost
          </a>
          <nav class="nav-links">
            <a href="jobs.html">Browse Jobs</a>
            <a href="login.html">Sign in</a>
            <a href="register.html" class="btn">Get started</a>
          </nav>
        </div>
      `;
      document.body.prepend(header);
      return;
    }

    const sidebarEl = document.getElementById('appSidebar');
    const topbarEl = document.getElementById('appTopbar');
    const isAdmin = user && user.role === 'admin';

    if (isAdmin || currentFile === 'admin-dashboard.html') {
      buildHRSidebar(sidebarEl, topbarEl, user);
      if (currentFile !== 'admin-dashboard.html') {
        document.querySelectorAll('.hr-nav-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const tab = btn.getAttribute('data-hr-tab');
            window.location.href = `admin-dashboard.html?tab=${encodeURIComponent(tab)}`;
          });
        });
      }
    } else {
      buildUserSidebar(sidebarEl, topbarEl, user, currentFile);
    }

    const backdrop = document.getElementById('sidebarBackdrop');
    const menuBtn = document.getElementById('mobileMenuBtn');
    const closeDrawer = () => {
      sidebarEl?.classList.remove('open');
      backdrop?.classList.remove('open');
    };
    if (menuBtn && sidebarEl) {
      menuBtn.addEventListener('click', () => {
        sidebarEl.classList.toggle('open');
        backdrop?.classList.toggle('open');
      });
    }
    if (backdrop) {
      backdrop.addEventListener('click', closeDrawer);
    }

    const logoutBtn = document.getElementById('sidebarLogoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'login.html';
      });
    }
  };

  window.CareerBoostUI = {
    ICONS,
    HIRING_STAGES,
    getInitials,
    getStatusBadgeStyle,
    renderApplicationProgress
  };

  document.addEventListener('DOMContentLoaded', buildSidebarAppShell);
})();
