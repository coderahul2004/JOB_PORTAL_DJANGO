// ── Auth helpers ──────────────────────────────────────────────
const Auth = {
  getToken()   { return localStorage.getItem('access_token'); },
  getRefresh() { return localStorage.getItem('refresh_token'); },
  getUser()    { try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } },
  isLoggedIn() { return !!this.getToken(); },

  save(data) {
    localStorage.setItem('access_token', data.access);
    localStorage.setItem('refresh_token', data.refresh);
    localStorage.setItem('user', JSON.stringify(data.user));
  },

  clear() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
  },

  logout() {
    this.clear();
    window.location.href = '/login';
  }
};

// ── API fetch wrapper ──────────────────────────────────────────
async function apiFetch(url, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const token = Auth.getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(url, { ...options, headers });

  // Try token refresh on 401
  if (res.status === 401 && Auth.getRefresh()) {
    const refreshRes = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: Auth.getRefresh() })
    });
    if (refreshRes.ok) {
      const data = await refreshRes.json();
      localStorage.setItem('access_token', data.access);
      localStorage.setItem('refresh_token', data.refresh);
      headers['Authorization'] = `Bearer ${data.access}`;
      return fetch(url, { ...options, headers });
    } else {
      Auth.clear();
      window.location.href = '/login';
    }
  }
  return res;
}

// ── Navbar ─────────────────────────────────────────────────────
function renderNavAuth() {
  const area = document.getElementById('nav-auth-area');
  if (!area) return;
  const user = Auth.getUser();
  if (user) {
    area.innerHTML = `
      <a href="/dashboard" class="btn btn-outline-primary btn-sm">
        <i class="bi bi-person-circle me-1"></i>${user.full_name.split(' ')[0]}
      </a>
      ${user.user_type === 'employer'
        ? `<a href="/post-job" class="btn btn-primary btn-sm">Post a Job</a>`
        : `<a href="/applications" class="btn btn-outline-secondary btn-sm">My Applications</a>`}
      <button class="btn btn-link btn-sm text-danger" onclick="Auth.logout()">
        <i class="bi bi-box-arrow-right"></i> Logout
      </button>`;
  } else {
    area.innerHTML = `
      <a href="/login" class="btn btn-outline-primary btn-sm">Log in</a>
      <a href="/register" class="btn btn-primary btn-sm">Sign up</a>`;
  }
}

// ── Flash message ──────────────────────────────────────────────
function flash(msg, type = 'success') {
  const c = document.getElementById('flash-container');
  if (!c) return;
  c.innerHTML = `
    <div class="alert alert-${type} alert-dismissible fade show" role="alert">
      ${msg}
      <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    </div>`;
  setTimeout(() => c.innerHTML = '', 5000);
}

// ── Helpers ────────────────────────────────────────────────────
function formatSalary(min, max) {
  if (!min && !max) return 'Salary not disclosed';
  const fmt = n => '$' + (n / 1000).toFixed(0) + 'k';
  if (min && max) return `${fmt(min)} – ${fmt(max)}`;
  return min ? `From ${fmt(min)}` : `Up to ${fmt(max)}`;
}

function timeAgo(dt) {
  const d = new Date(dt);
  const diff = Math.floor((Date.now() - d) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
  if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
  return Math.floor(diff / 86400) + 'd ago';
}

function jobTypeBadge(t) {
  const map = {
    full_time: ['bg-success', 'Full Time'],
    part_time: ['bg-info text-dark', 'Part Time'],
    contract:  ['bg-warning text-dark', 'Contract'],
    remote:    ['bg-primary', 'Remote'],
    internship:['bg-secondary', 'Internship'],
  };
  const [cls, label] = map[t] || ['bg-secondary', t];
  return `<span class="badge ${cls}">${label}</span>`;
}

function statusBadge(s) {
  const map = {
    pending:    'bg-warning text-dark',
    reviewed:   'bg-info text-dark',
    shortlisted:'bg-primary',
    rejected:   'bg-danger',
    hired:      'bg-success',
  };
  return `<span class="badge ${map[s] || 'bg-secondary'}">${s.charAt(0).toUpperCase() + s.slice(1)}</span>`;
}

// Run on every page
document.addEventListener('DOMContentLoaded', renderNavAuth);
