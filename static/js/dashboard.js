document.addEventListener('DOMContentLoaded', async () => {
  if (!Auth.isLoggedIn()) { window.location.href = '/login'; return; }

  const root = document.getElementById('dashboard-root');
  try {
    const r = await apiFetch('/api/auth/dashboard');
    if (!r.ok) { Auth.logout(); return; }
    const d = await r.json();
    const user = Auth.getUser();

    if (user.user_type === 'employer') {
      renderEmployerDashboard(root, d, user);
    } else {
      renderSeekerDashboard(root, d, user);
    }
  } catch {
    root.innerHTML = '<div class="alert alert-danger">Failed to load dashboard.</div>';
  }
});

function renderSeekerDashboard(root, d, user) {
  const apps = d.applications ?? [];
  root.innerHTML = `
    <div class="row g-4 mb-4">
      <div class="col-12">
        <h2 class="fw-bold">Welcome back, ${user.full_name.split(' ')[0]}! 👋</h2>
        <p class="text-muted">Here's your job search overview.</p>
      </div>
    </div>

    <!-- Stats -->
    <div class="row g-3 mb-5">
      ${statCard('bi-file-earmark-text', 'Applications', apps.length, 'bg-primary bg-opacity-10 text-primary')}
      ${statCard('bi-hourglass-split', 'Pending', apps.filter(a=>a.status==='pending').length, 'bg-warning bg-opacity-10 text-warning')}
      ${statCard('bi-star', 'Shortlisted', apps.filter(a=>a.status==='shortlisted').length, 'bg-success bg-opacity-10 text-success')}
      ${statCard('bi-check-circle', 'Hired', apps.filter(a=>a.status==='hired').length, 'bg-info bg-opacity-10 text-info')}
    </div>

    <!-- Recent applications -->
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h5 class="fw-bold mb-0">Recent Applications</h5>
      <a href="/applications" class="btn btn-outline-primary btn-sm">View all</a>
    </div>
    ${apps.length ? `
      <div class="card border-0 shadow-sm">
        <div class="list-group list-group-flush">
          ${apps.slice(0,5).map(a => `
            <a href="/jobs/${a.job}" class="list-group-item list-group-item-action">
              <div class="d-flex justify-content-between align-items-center">
                <div>
                  <div class="fw-semibold">${a.job_title || 'Job'}</div>
                  <div class="text-muted small">${a.company_name || ''} &bull; ${timeAgo(a.applied_at)}</div>
                </div>
                ${statusBadge(a.status)}
              </div>
            </a>`).join('')}
        </div>
      </div>`
    : `<div class="empty-state"><i class="bi bi-briefcase"></i><h6>No applications yet</h6>
        <a href="/jobs" class="btn btn-primary mt-2">Browse Jobs</a></div>`}

    <div class="mt-4">
      <a href="/jobs" class="btn btn-primary btn-lg">
        <i class="bi bi-search me-2"></i>Browse Jobs
      </a>
    </div>`;
}

function renderEmployerDashboard(root, d, user) {
  const jobs = d.jobs ?? [];
  const apps = d.applications ?? [];

  root.innerHTML = `
    <div class="d-flex justify-content-between align-items-start mb-4 flex-wrap gap-2">
      <div>
        <h2 class="fw-bold">Welcome back, ${user.full_name.split(' ')[0]}! 👋</h2>
        <p class="text-muted mb-0">Manage your job listings and applications.</p>
      </div>
      <a href="/post-job" class="btn btn-primary">
        <i class="bi bi-plus-circle me-1"></i>Post a Job
      </a>
    </div>

    <!-- Stats -->
    <div class="row g-3 mb-5">
      ${statCard('bi-briefcase', 'Active Jobs', jobs.filter(j=>j.is_active).length, 'bg-primary bg-opacity-10 text-primary')}
      ${statCard('bi-file-earmark-text', 'Total Applications', apps.length, 'bg-success bg-opacity-10 text-success')}
      ${statCard('bi-hourglass-split', 'Pending Review', apps.filter(a=>a.status==='pending').length, 'bg-warning bg-opacity-10 text-warning')}
      ${statCard('bi-star', 'Shortlisted', apps.filter(a=>a.status==='shortlisted').length, 'bg-info bg-opacity-10 text-info')}
    </div>

    <!-- Posted jobs -->
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h5 class="fw-bold mb-0">Your Job Listings</h5>
    </div>
    ${jobs.length ? `
      <div class="card border-0 shadow-sm mb-5">
        <div class="table-responsive">
          <table class="table table-hover mb-0">
            <thead class="table-light"><tr>
              <th>Title</th><th>Type</th><th>Applications</th><th>Status</th><th>Posted</th>
            </tr></thead>
            <tbody>
              ${jobs.map(j => `
                <tr>
                  <td><a href="/jobs/${j.id}" class="fw-semibold text-decoration-none">${j.title}</a></td>
                  <td>${jobTypeBadge(j.job_type)}</td>
                  <td><span class="badge bg-secondary">${j.application_count ?? 0}</span></td>
                  <td>${j.is_active
                    ? '<span class="badge bg-success">Active</span>'
                    : '<span class="badge bg-secondary">Inactive</span>'}</td>
                  <td class="text-muted small">${timeAgo(j.created_at)}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>` : `<div class="empty-state"><i class="bi bi-briefcase"></i><h6>No jobs posted yet</h6>
          <a href="/post-job" class="btn btn-primary mt-2">Post Your First Job</a></div>`}

    <!-- Recent applications -->
    <h5 class="fw-bold mb-3">Recent Applications</h5>
    ${apps.length ? `
      <div class="card border-0 shadow-sm">
        <div class="table-responsive">
          <table class="table table-hover mb-0">
            <thead class="table-light"><tr>
              <th>Applicant</th><th>Role</th><th>Status</th><th>Applied</th><th>Action</th>
            </tr></thead>
            <tbody id="apps-table">
              ${apps.slice(0,10).map(a => `
                <tr id="app-row-${a.id}">
                  <td class="fw-semibold">${a.applicant_name || 'Applicant'}</td>
                  <td class="text-muted small">${a.job_title || ''}</td>
                  <td>${statusBadge(a.status)}</td>
                  <td class="text-muted small">${timeAgo(a.applied_at)}</td>
                  <td>
                    <select class="form-select form-select-sm w-auto d-inline-block" onchange="updateStatus(${a.id}, this.value)" ${a.status==='hired'||a.status==='rejected'?'disabled':''}>
                      <option value="pending" ${a.status==='pending'?'selected':''}>Pending</option>
                      <option value="reviewed" ${a.status==='reviewed'?'selected':''}>Reviewed</option>
                      <option value="shortlisted" ${a.status==='shortlisted'?'selected':''}>Shortlist</option>
                      <option value="rejected" ${a.status==='rejected'?'selected':''}>Reject</option>
                      <option value="hired" ${a.status==='hired'?'selected':''}>Hire</option>
                    </select>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>` : `<div class="empty-state"><i class="bi bi-inbox"></i><h6>No applications yet</h6></div>`}`;
}

function statCard(icon, label, value, iconClass) {
  return `<div class="col-6 col-md-3">
    <div class="card border-0 shadow-sm stat-card p-3">
      <div class="d-flex align-items-center gap-3">
        <div class="stat-icon ${iconClass}"><i class="bi ${icon}"></i></div>
        <div>
          <div class="fw-bold fs-4">${value}</div>
          <div class="text-muted small">${label}</div>
        </div>
      </div>
    </div>
  </div>`;
}

async function updateStatus(appId, status) {
  try {
    const r = await apiFetch(`/api/applications/${appId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    if (r.ok) { flash(`Status updated to <strong>${status}</strong>`); }
    else flash('Failed to update status', 'danger');
  } catch { flash('Network error', 'danger'); }
}
