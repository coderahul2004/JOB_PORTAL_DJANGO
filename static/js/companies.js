let searchTimer;

async function loadCompanies(search = '') {
  const grid = document.getElementById('companies-grid');
  grid.innerHTML = '<div class="col-12 spinner-overlay"><div class="spinner-border text-primary"></div></div>';

  try {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    params.set('page_size', 20);

    const r = await fetch(`/api/companies?${params}`);
    const d = await r.json();
    const companies = d.results ?? d;

    if (!companies.length) {
      grid.innerHTML = `<div class="col-12 empty-state"><i class="bi bi-building-slash"></i><h5>No companies found</h5></div>`;
      return;
    }

    grid.innerHTML = companies.map(c => `
      <div class="col-sm-6 col-lg-4 col-xl-3">
        <a href="/companies/${c.id}" class="text-decoration-none text-dark">
          <div class="card company-card h-100 p-4 text-center">
            <div class="company-logo mx-auto mb-3" style="width:60px;height:60px;font-size:1.5rem">${c.name[0]}</div>
            <h6 class="fw-bold mb-1">${c.name}</h6>
            <div class="text-muted small mb-2">${c.industry || 'Technology'}</div>
            ${c.location ? `<div class="text-muted small"><i class="bi bi-geo-alt me-1"></i>${c.location}</div>` : ''}
            <div class="mt-2">
              <span class="badge bg-primary bg-opacity-10 text-primary">${c.job_count ?? 0} open roles</span>
            </div>
          </div>
        </a>
      </div>`).join('');
  } catch {
    grid.innerHTML = '<div class="col-12 alert alert-danger">Failed to load companies.</div>';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadCompanies();
  document.getElementById('company-search').addEventListener('input', e => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => loadCompanies(e.target.value.trim()), 300);
  });
});
