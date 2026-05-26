document.addEventListener('DOMContentLoaded', async () => {
  // Hero search
  document.getElementById('hero-search-form').addEventListener('submit', e => {
    e.preventDefault();
    const q = document.getElementById('hero-q').value.trim();
    window.location.href = `/jobs${q ? '?search=' + encodeURIComponent(q) : ''}`;
  });

  // Stats
  try {
    const r = await fetch('/api/jobs/stats');
    const d = await r.json();
    document.getElementById('stat-jobs').textContent = d.total_jobs ?? 0;
    document.getElementById('stat-companies').textContent = d.total_companies ?? 0;
    document.getElementById('stat-apps').textContent = d.total_applications ?? 0;
  } catch {}

  // Categories
  try {
    const r = await fetch('/api/categories');
    const cats = await r.json();
    const icons = ['💻','📊','🎨','🏥','⚙️','📱','🏗️','📚','🔬','💰'];
    const row = document.getElementById('categories-row');
    row.innerHTML = cats.map((c, i) => `
      <div class="col-6 col-md-4 col-lg-3">
        <div class="category-card card text-center p-3 h-100"
             onclick="window.location='/jobs?category=${c.id}'">
          <div class="fs-2 mb-1">${icons[i % icons.length]}</div>
          <div class="fw-semibold small">${c.name}</div>
          <div class="text-muted" style="font-size:.75rem">${c.job_count ?? ''} jobs</div>
        </div>
      </div>`).join('');
  } catch { document.getElementById('categories-row').innerHTML = ''; }

  // Featured jobs
  try {
    const r = await fetch('/api/jobs/featured');
    const d = await r.json();
    const jobs = d.results ?? d;
    const el = document.getElementById('featured-jobs');
    if (!jobs.length) { el.innerHTML = '<div class="col"><p class="text-muted">No featured jobs.</p></div>'; return; }
    el.innerHTML = jobs.slice(0, 6).map(j => `
      <div class="col-md-6 col-lg-4">
        <a href="/jobs/${j.id}" class="text-decoration-none text-dark">
          <div class="card job-card h-100 p-3">
            <div class="d-flex align-items-center gap-3 mb-2">
              <div class="company-logo">${(j.company_name || 'C')[0]}</div>
              <div>
                <div class="fw-semibold">${j.title}</div>
                <div class="text-muted small">${j.company_name || ''}</div>
              </div>
            </div>
            <div class="d-flex flex-wrap gap-1 mt-auto">
              ${jobTypeBadge(j.job_type)}
              <span class="badge bg-light text-dark border"><i class="bi bi-geo-alt me-1"></i>${j.location}</span>
              <span class="text-muted small ms-auto">${timeAgo(j.created_at)}</span>
            </div>
          </div>
        </a>
      </div>`).join('');
  } catch { document.getElementById('featured-jobs').innerHTML = ''; }

  // Featured companies
  try {
    const r = await fetch('/api/companies/featured');
    const d = await r.json();
    const companies = d.results ?? d;
    const el = document.getElementById('featured-companies');
    el.innerHTML = companies.slice(0, 4).map(c => `
      <div class="col-md-6 col-lg-3">
        <a href="/companies/${c.id}" class="text-decoration-none text-dark">
          <div class="card company-card h-100 p-3 text-center">
            <div class="company-logo mx-auto mb-2">${c.name[0]}</div>
            <div class="fw-semibold">${c.name}</div>
            <div class="text-muted small">${c.industry || ''}</div>
            <div class="text-primary small mt-1">${c.job_count ?? 0} open roles</div>
          </div>
        </a>
      </div>`).join('');
  } catch { document.getElementById('featured-companies').innerHTML = ''; }
});
