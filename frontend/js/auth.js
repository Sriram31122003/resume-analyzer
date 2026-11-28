window.API_ORIGIN = window.API_ORIGIN || (window.location.protocol === 'file:' ? 'http://localhost:5000' : '');
const API_URL = `${window.API_ORIGIN}/api/auth`;

// Utility to show messages
const showMessage = (msgId, text, type) => {
  const msgEl = document.getElementById(msgId);
  if (msgEl) {
    msgEl.textContent = text;
    msgEl.className = `message ${type}`;
    msgEl.style.display = 'block';
    setTimeout(() => {
      msgEl.style.display = 'none';
    }, 3000);
  }
};

// Handle Registration
const registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (password !== confirmPassword) {
      showMessage('registerMsg', 'Passwords do not match', 'error');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data));
        if (data.role === 'admin') {
          window.location.href = 'admin-dashboard.html';
        } else {
          window.location.href = 'dashboard.html';
        }
      } else {
        showMessage('registerMsg', data.message || 'Registration failed', 'error');
      }
    } catch (error) {
      showMessage('registerMsg', 'Server error. Try again.', 'error');
    }
  });
}

// Handle Login
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
      const res = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data));
        if (data.role === 'admin') {
          window.location.href = 'admin-dashboard.html';
        } else {
          window.location.href = 'dashboard.html';
        }
      } else {
        showMessage('loginMsg', data.message || 'Login failed', 'error');
      }
    } catch (error) {
      showMessage('loginMsg', 'Server error. Try again.', 'error');
    }
  });
}

// Check Auth & Load Dashboard Profile
const checkAuth = async () => {
  const token = localStorage.getItem('token');
  if (!token) {
    const path = window.location.pathname;
    if (path.includes('dashboard.html') || path.includes('upload-resume.html') || path.includes('job-recommendations.html') || path.includes('resume-analysis.html')) {
      window.location.href = 'login.html';
    }
    return;
  }

  // Update UI for logged in user
  const user = JSON.parse(localStorage.getItem('user'));
  
  const userNameEl = document.getElementById('userNameDisplay');
  if (userNameEl && user) {
    userNameEl.textContent = user.name;
  }

  const authLinks = document.getElementById('authLinks');
  if (authLinks) {
    if (user && user.role === 'admin') {
      authLinks.innerHTML = `
        <a href="admin-dashboard.html">Admin Panel</a>
        <a href="#" id="logoutBtn" class="btn btn-outline">Logout</a>
      `;
    } else {
      authLinks.innerHTML = `
        <a href="dashboard.html">Dashboard</a>
        <a href="jobs.html">Find Jobs</a>
        <a href="#" id="logoutBtn" class="btn btn-outline">Logout</a>
      `;
    }

    document.getElementById('logoutBtn').addEventListener('click', (e) => {
      e.preventDefault();
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = 'login.html';
    });
  }
};

// Run check on load
document.addEventListener('DOMContentLoaded', checkAuth);
