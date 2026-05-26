let currentPage = 1;
const PAGE_SIZE = 10;

async function loadCategories() {
  try {
    const r = await fetch('/api/categories');
    const cats = await r.json();
    const sel = document.getElementById('f-category');
    cats.forEach(c => {
      const o = document.createElement('option');
      o.value = c.id; o.textContent = c.name;
      sel.appendChild(o);
    });
    // Pre-select from URL
    const p = new URLSearchParams(location.search);
    if (p.get('category')) sel.value = p.get('category');
  } catch {}
}

function buildParams(page = 1) {
  const params = new URLSearchParams();
  const q = document.getElementById('f-search').value.trim();
  const loc = document.getElementById('f-location').value.trim();
  const cat = document.getElementById('f-category').value;
  const types = [...document.querySelectorAll('#f-types input:checked')].map(i => i.value);
  const sort = document.getElementById('sort-select').value;

  if (q) params.set('search', q);
  if (loc) params.set('location', loc);
  if (cat) params.set('category', cat);
  if (types.length === 1) params.set('job_type', types[0]);
  if (sort) params.set('ordering', sort);
  params.set('page', page);
  params.set('page_size', PAGE_SIZE);
  return params;
}

async function loadJobs(page = 1) {
  currentPage = page;
  const list = document.getElementById('jobs-list');
  list.innerHTML = '<div class="spinner-overlay"><div class="spinner-border text-primary"></div></div>';

  try {
    const r = await apiFetch(`/api/jobs?${buildParams(page)}`);
    const d = await r.json();
    const jobs = d.results ?? d;
    const count = d.count ?? jobs.length;

    document.getElementById('job-count').textContent = `(${count})`;

    if (!jobs.length) {
      list.innerHTML = `<div class="empty-state"><i class="bi bi-search"></i><h5>No jobs found</h5><p class="text-muted">Try adjusting your filters.</p></div>`;
      document.getElementById('pagination-nav').classList.add('d-none');
      return;
    }

    list.innerHTML = jobs.map(j => `
      <a href="/jobs/${j.id}" class="text-decoration-none text-dark">
        <div class="card job-card mb-3 p-3">
          <div class="row align-items-center g-3">
            <div class="col-auto">
              <div class="company-logo">${(j.company_name || 'C')[0]}</div>
            </div>
            <div class="col">
              <div class="fw-semibold fs-6">${j.title}</div>
              <div class="text-muted small">${j.company_name || ''}</div>
              <div class="d-flex flex-wrap gap-2 mt-2">
                ${jobTypeBadge(j.job_type)}
                <span class="badge bg-light text-dark border"><i class="bi bi-geo-alt me-1"></i>${j.location}</span>
                ${j.salary_min || j.salary_max
                  ? `<span class="badge bg-light text-success border"><i class="bi bi-cash me-1"></i>${formatSalary(j.salary_min, j.salary_max)}</span>`
                  : ''}
              </div>
            </div>
            <div class="col-auto text-end">
              <div class="text-muted small">${timeAgo(j.created_at)}</div>
              <button class="btn btn-outline-primary btn-sm mt-2">View</button>
            </div>
          </div>
        </div>
      </a>`).join('');

    // Pagination
    const totalPages = Math.ceil(count / PAGE_SIZE);
    renderPagination(totalPages, page);
  } catch(e) {
    list.innerHTML = '<div class="alert alert-danger">Failed to load jobs. Please try again.</div>';
  }
}

function renderPagination(total, current) {
  const nav = document.getElementById('pagination-nav');
  const ul = document.getElementById('pagination');
  if (total <= 1) { nav.classList.add('d-none'); return; }
  nav.classList.remove('d-none');

  let html = `<li class="page-item ${current===1?'disabled':''}">
    <a class="page-link" href="#" onclick="loadJobs(${current-1});return false">«</a></li>`;
  for (let i = 1; i <= total; i++) {
    html += `<li class="page-item ${i===current?'active':''}">
      <a class="page-link" href="#" onclick="loadJobs(${i});return false">${i}</a></li>`;
  }
  html += `<li class="page-item ${current===total?'disabled':''}">
    <a class="page-link" href="#" onclick="loadJobs(${current+1});return false">»</a></li>`;
  ul.innerHTML = html;
}

document.addEventListener('DOMContentLoaded', async () => {
  await loadCategories();

  // Pre-fill search from URL
  const p = new URLSearchParams(location.search);
  if (p.get('search')) document.getElementById('f-search').value = p.get('search');
  if (p.get('location')) document.getElementById('f-location').value = p.get('location');

  loadJobs();

  document.getElementById('btn-filter').addEventListener('click', () => loadJobs(1));
  document.getElementById('sort-select').addEventListener('change', () => loadJobs(1));
  document.getElementById('btn-reset').addEventListener('click', () => {
    document.getElementById('f-search').value = '';
    document.getElementById('f-location').value = '';
    document.getElementById('f-category').value = '';
    document.querySelectorAll('#f-types input').forEach(i => i.checked = false);
    loadJobs(1);
  });
  document.getElementById('f-search').addEventListener('keydown', e => {
    if (e.key === 'Enter') loadJobs(1);
  });
});
