const jobId = location.pathname.split('/').pop();
let applyModal;

async function loadJob() {
  const root = document.getElementById('job-detail-root');
  try {
    const r = await apiFetch(`/api/jobs/${jobId}`);
    if (!r.ok) { root.innerHTML = '<div class="alert alert-danger">Job not found.</div>'; return; }
    const j = await r.json();

    document.title = `${j.title} — TalentBridge`;
    const user = Auth.getUser();
    const canApply = user && user.user_type === 'jobseeker';
    const alreadyApplied = j.has_applied;

    root.innerHTML = `
      <!-- Breadcrumb -->
      <nav aria-label="breadcrumb" class="mb-3">
        <ol class="breadcrumb">
          <li class="breadcrumb-item"><a href="/">Home</a></li>
          <li class="breadcrumb-item"><a href="/jobs">Jobs</a></li>
          <li class="breadcrumb-item active">${j.title}</li>
        </ol>
      </nav>

      <div class="row g-4">
        <!-- Main -->
        <div class="col-lg-8">
          <div class="card border-0 shadow-sm mb-4 p-4">
            <div class="d-flex align-items-start gap-3 mb-4">
              <div class="company-logo company-logo-lg">${(j.company_name || 'C')[0]}</div>
              <div class="flex-grow-1">
                <h1 class="fs-3 fw-bold mb-1">${j.title}</h1>
                <a href="/companies/${j.company}" class="text-decoration-none text-muted fw-semibold">${j.company_name}</a>
                <div class="d-flex flex-wrap gap-2 mt-2">
                  ${jobTypeBadge(j.job_type)}
                  <span class="badge bg-light text-dark border"><i class="bi bi-geo-alt me-1"></i>${j.location}</span>
                  ${j.category_name ? `<span class="badge bg-light text-dark border"><i class="bi bi-tag me-1"></i>${j.category_name}</span>` : ''}
                </div>
              </div>
              <div class="text-muted small text-end">
                <i class="bi bi-clock me-1"></i>${timeAgo(j.created_at)}
              </div>
            </div>

            ${j.salary_min || j.salary_max ? `
              <div class="alert alert-success border-0 d-inline-flex align-items-center gap-2 py-2 px-3 mb-4">
                <i class="bi bi-cash-coin fs-5"></i>
                <span class="fw-semibold">${formatSalary(j.salary_min, j.salary_max)} / year</span>
              </div>` : ''}

            <h5 class="fw-bold">About the Role</h5>
            <div class="text-body lh-lg mb-4">${(j.description || '').replace(/\n/g, '<br>')}</div>

            ${j.requirements ? `
              <h5 class="fw-bold">Requirements</h5>
              <div class="text-body lh-lg mb-4">${j.requirements.replace(/\n/g, '<br>')}</div>` : ''}

            ${j.skills ? `
              <h5 class="fw-bold">Skills</h5>
              <div class="d-flex flex-wrap gap-2 mb-2">
                ${j.skills.split(',').map(s => `<span class="skill-tag">${s.trim()}</span>`).join('')}
              </div>` : ''}
          </div>
        </div>

        <!-- Sidebar -->
        <div class="col-lg-4">
          <div class="card border-0 shadow-sm p-4 mb-3 sticky-top" style="top:80px">
            <h6 class="fw-bold mb-3">Apply for this role</h6>
            ${alreadyApplied
              ? `<div class="alert alert-success mb-0"><i class="bi bi-check-circle me-2"></i>You've already applied!</div>`
              : canApply
                ? `<button class="btn btn-primary w-100 py-2 fw-semibold" data-bs-toggle="modal" data-bs-target="#applyModal">
                     <i class="bi bi-send me-2"></i>Apply Now
                   </button>`
                : user
                  ? `<div class="alert alert-info mb-0 small">Only job seekers can apply for jobs.</div>`
                  : `<p class="text-muted small">Sign in as a job seeker to apply.</p>
                     <a href="/login" class="btn btn-outline-primary w-100">Sign in</a>
                     <a href="/register" class="btn btn-primary w-100 mt-2">Create account</a>`}
            <hr />
            <div class="small text-muted">
              <div class="mb-2"><i class="bi bi-calendar me-2"></i>Posted ${new Date(j.created_at).toLocaleDateString()}</div>
              ${j.deadline ? `<div class="mb-2"><i class="bi bi-clock me-2"></i>Deadline: ${new Date(j.deadline).toLocaleDateString()}</div>` : ''}
              <div class="mb-2"><i class="bi bi-people me-2"></i>${j.application_count ?? 0} applicants</div>
            </div>
          </div>

          <div class="card border-0 shadow-sm p-4">
            <h6 class="fw-bold mb-3">About ${j.company_name}</h6>
            <a href="/companies/${j.company}" class="btn btn-outline-secondary btn-sm w-100">
              <i class="bi bi-building me-1"></i>View Company
            </a>
          </div>
        </div>
      </div>`;

    // Apply form
    applyModal = new bootstrap.Modal(document.getElementById('applyModal'));
    document.getElementById('apply-form').addEventListener('submit', submitApplication);

  } catch(e) {
    root.innerHTML = '<div class="alert alert-danger">Failed to load job details.</div>';
  }
}

async function submitApplication(e) {
  e.preventDefault();
  const btn = document.getElementById('apply-btn');
  const spinner = document.getElementById('apply-spinner');
  const errEl = document.getElementById('apply-error');

  btn.disabled = true;
  spinner.classList.remove('d-none');
  errEl.classList.add('d-none');

  try {
    const r = await apiFetch('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        job: jobId,
        cover_letter: document.getElementById('cover-letter').value
      })
    });
    if (r.ok) {
      applyModal.hide();
      flash('Application submitted successfully! 🎉');
      loadJob();
    } else {
      const d = await r.json();
      errEl.textContent = d.detail || d.non_field_errors?.[0] || 'Something went wrong.';
      errEl.classList.remove('d-none');
    }
  } catch {
    errEl.textContent = 'Network error. Please try again.';
    errEl.classList.remove('d-none');
  } finally {
    btn.disabled = false;
    spinner.classList.add('d-none');
  }
}

document.addEventListener('DOMContentLoaded', loadJob);
