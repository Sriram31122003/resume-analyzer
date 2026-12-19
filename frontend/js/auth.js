window.API_ORIGIN = window.API_ORIGIN || (window.location.protocol === 'file:' ? 'http://localhost:5000' : '');
const API_URL = `${window.API_ORIGIN}/api/auth`;

// Utility to show inline alert messages
const showMessage = (msgId, text, type) => {
  const msgEl = document.getElementById(msgId);
  if (msgEl) {
    msgEl.textContent = text;
    msgEl.className = `message ${type}`;
    msgEl.style.display = 'block';
    setTimeout(() => {
      msgEl.style.display = 'none';
    }, 4000);
  }
};

// Handle Registration (always creates normal candidate account -> User Dashboard)
const registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const preferredRoleEl = document.getElementById('preferredRole');
    const locationEl = document.getElementById('location');

    if (password !== confirmPassword) {
      showMessage('registerMsg', 'Passwords do not match.', 'error');
      return;
    }

    const payload = { name, email, password };
    if (preferredRoleEl && preferredRoleEl.value.trim()) payload.preferredRole = preferredRoleEl.value.trim();
    if (locationEl && locationEl.value.trim()) payload.location = locationEl.value.trim();

    const submitBtn = registerForm.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating account...';
    }

    try {
      const res = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data));
        window.location.href = data.role === 'admin' ? 'admin-dashboard.html' : 'dashboard.html';
      } else {
        showMessage('registerMsg', data.message || 'Registration failed', 'error');
      }
    } catch (error) {
      showMessage('registerMsg', 'Server error. Please try again.', 'error');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    }
  });
}

// Handle Login (routes HR/Admin -> admin-dashboard.html, Normal User -> dashboard.html)
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    const submitBtn = loginForm.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';
    }

    try {
      const res = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data));
        window.location.href = data.role === 'admin' ? 'admin-dashboard.html' : 'dashboard.html';
      } else {
        showMessage('loginMsg', data.message || 'Invalid email or password', 'error');
      }
    } catch (error) {
      showMessage('loginMsg', 'Server error. Please try again.', 'error');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    }
  });
}

// Password visibility toggles on auth forms
const initPasswordToggles = () => {
  document.querySelectorAll('.password-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (!input) return;
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.textContent = isHidden ? 'Hide' : 'Show';
    });
  });
};

// Strict Role-Based Access Control & Navigation Sync
const checkAuth = async () => {
  const token = localStorage.getItem('token');
  const candidateOnlyPages = [
    'dashboard.html',
    'upload-resume.html',
    'job-recommendations.html',
    'resume-analysis.html',
    'skills.html',
    'profile.html'
  ];
  const adminOnlyPages = ['admin-dashboard.html'];

  const currentFile = window.location.pathname.split('/').pop() || 'index.html';

  if (!token) {
    if (candidateOnlyPages.includes(currentFile) || adminOnlyPages.includes(currentFile)) {
      window.location.href = 'login.html';
    }
    return;
  }

  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('user'));
  } catch {
    user = null;
  }

  // Verify live role from backend if token exists so stale localStorage cannot misroute users
  try {
    const profileRes = await fetch(`${API_URL}/profile`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (profileRes.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (candidateOnlyPages.includes(currentFile) || adminOnlyPages.includes(currentFile)) {
        window.location.href = 'login.html';
      }
      return;
    }
    if (profileRes.ok) {
      const freshUser = await profileRes.json();
      user = { ...(user || {}), ...freshUser };
      localStorage.setItem('user', JSON.stringify(user));
    }
  } catch {
    // Keep cached user if offline/transient network error
  }

  const isAdmin = user && user.role === 'admin';

  // Enforce strict role separation on protected routes
  if (isAdmin && candidateOnlyPages.includes(currentFile)) {
    window.location.replace('admin-dashboard.html');
    return;
  }
  if (!isAdmin && adminOnlyPages.includes(currentFile)) {
    window.location.replace('dashboard.html');
    return;
  }

  // Update Landing Page navbar if present
  const loginLink = document.getElementById('loginLink');
  const registerLink = document.getElementById('registerLink');
  const dashboardLink = document.getElementById('dashboardLink');
  const adminLink = document.getElementById('adminLink');
  const logoutLink = document.getElementById('logoutLink');

  if (loginLink && registerLink) {
    loginLink.style.display = 'none';
    registerLink.style.display = 'none';
    if (isAdmin) {
      if (adminLink) adminLink.style.display = 'inline-flex';
      if (dashboardLink) dashboardLink.style.display = 'none';
    } else {
      if (dashboardLink) dashboardLink.style.display = 'inline-flex';
      if (adminLink) adminLink.style.display = 'none';
    }
    if (logoutLink) {
      logoutLink.style.display = 'inline-flex';
      logoutLink.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'login.html';
      });
    }
  }

  const userNameEl = document.getElementById('userNameDisplay');
  if (userNameEl && user) {
    userNameEl.textContent = user.name;
  }
};

document.addEventListener('DOMContentLoaded', () => {
  initPasswordToggles();
  checkAuth();
});
