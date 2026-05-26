document.addEventListener('DOMContentLoaded', async () => {
  if (!Auth.isLoggedIn()) { window.location.href = '/login'; return; }

  const list = document.getElementById('apps-list');
  try {
    const r = await apiFetch('/api/applications');
    if (!r.ok) { list.innerHTML = '<div class="alert alert-danger">Failed to load.</div>'; return; }
    const d = await r.json();
    const apps = d.results ?? d;

    if (!apps.length) {
      list.innerHTML = `<div class="empty-state">
        <i class="bi bi-file-earmark-text"></i>
        <h5>No applications yet</h5>
        <p class="text-muted">Start applying to jobs to see them here.</p>
        <a href="/jobs" class="btn btn-primary">Browse Jobs</a>
      </div>`;
      return;
    }

    list.innerHTML = `<div class="card border-0 shadow-sm">
      <div class="list-group list-group-flush">
        ${apps.map(a => `
          <div class="list-group-item p-3">
            <div class="d-flex justify-content-between align-items-start flex-wrap gap-2">
              <div>
                <a href="/jobs/${a.job}" class="fw-semibold text-decoration-none text-dark fs-6">${a.job_title || 'Position'}</a>
                <div class="text-muted small">${a.company_name || ''}</div>
                ${a.cover_letter ? `
                  <div class="mt-2 small text-muted bg-light rounded p-2" style="max-width:500px">
                    <i class="bi bi-chat-left-quote me-1"></i>${a.cover_letter.slice(0,160)}${a.cover_letter.length > 160 ? '…' : ''}
                  </div>` : ''}
              </div>
              <div class="text-end">
                ${statusBadge(a.status)}
                <div class="text-muted small mt-1">${timeAgo(a.applied_at)}</div>
              </div>
            </div>
          </div>`).join('')}
      </div>
    </div>`;
  } catch {
    list.innerHTML = '<div class="alert alert-danger">Network error. Please try again.</div>';
  }
});
