const companyId = location.pathname.split('/').pop();

async function loadCompany() {
  const root = document.getElementById('company-root');
  try {
    const [cRes, jRes] = await Promise.all([
      fetch(`/api/companies/${companyId}`),
      fetch(`/api/jobs?company=${companyId}&page_size=20`)
    ]);
    if (!cRes.ok) { root.innerHTML = '<div class="container py-5"><div class="alert alert-danger">Company not found.</div></div>'; return; }

    const c = await cRes.json();
    const jData = await jRes.json();
    const jobs = jData.results ?? jData;

    document.title = `${c.name} — TalentBridge`;

    root.innerHTML = `
      <!-- Hero -->
      <div style="background:linear-gradient(135deg,#1e3a5f,#2563eb);color:#fff;padding:60px 0 40px">
        <div class="container">
          <div class="d-flex align-items-center gap-4">
            <div class="company-logo company-logo-lg bg-white text-primary">${c.name[0]}</div>
            <div>
              <h1 class="fw-bold mb-1">${c.name}</h1>
              <div class="opacity-75">${c.industry || 'Technology'}</div>
              ${c.location ? `<div class="opacity-75"><i class="bi bi-geo-alt me-1"></i>${c.location}</div>` : ''}
            </div>
          </div>
        </div>
      </div>

      <div class="container py-5">
        <div class="row g-4">
          <!-- Main -->
          <div class="col-lg-8">
            ${c.description ? `
              <div class="card border-0 shadow-sm p-4 mb-4">
                <h5 class="fw-bold mb-3">About ${c.name}</h5>
                <p class="text-body lh-lg">${c.description.replace(/\n/g,'<br>')}</p>
              </div>` : ''}

            <h5 class="fw-bold mb-3">Open Positions <span class="badge bg-primary ms-1">${jobs.length}</span></h5>
            ${jobs.length ? jobs.map(j => `
              <a href="/jobs/${j.id}" class="text-decoration-none text-dark">
                <div class="card job-card mb-3 p-3">
                  <div class="d-flex justify-content-between align-items-start">
                    <div>
                      <div class="fw-semibold">${j.title}</div>
                      <div class="d-flex flex-wrap gap-2 mt-1">
                        ${jobTypeBadge(j.job_type)}
                        <span class="badge bg-light text-dark border"><i class="bi bi-geo-alt me-1"></i>${j.location}</span>
                        ${j.salary_min || j.salary_max ? `<span class="badge bg-light text-success border">${formatSalary(j.salary_min, j.salary_max)}</span>` : ''}
                      </div>
                    </div>
                    <div class="text-muted small">${timeAgo(j.created_at)}</div>
                  </div>
                </div>
              </a>`).join('')
            : `<div class="empty-state"><i class="bi bi-briefcase-slash"></i><h6>No open positions right now</h6></div>`}
          </div>

          <!-- Sidebar -->
          <div class="col-lg-4">
            <div class="card border-0 shadow-sm p-4">
              <h6 class="fw-bold mb-3">Company Info</h6>
              <ul class="list-unstyled small">
                ${c.website ? `<li class="mb-2"><i class="bi bi-globe me-2 text-primary"></i><a href="${c.website}" target="_blank">${c.website}</a></li>` : ''}
                ${c.size ? `<li class="mb-2"><i class="bi bi-people me-2 text-primary"></i>${c.size} employees</li>` : ''}
                ${c.founded ? `<li class="mb-2"><i class="bi bi-calendar me-2 text-primary"></i>Founded ${c.founded}</li>` : ''}
                <li class="mb-2"><i class="bi bi-briefcase me-2 text-primary"></i>${jobs.length} open roles</li>
              </ul>
            </div>
          </div>
        </div>
      </div>`;
  } catch {
    root.innerHTML = '<div class="container py-5"><div class="alert alert-danger">Failed to load company.</div></div>';
  }
}

document.addEventListener('DOMContentLoaded', loadCompany);
