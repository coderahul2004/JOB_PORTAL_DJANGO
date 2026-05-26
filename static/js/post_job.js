document.addEventListener('DOMContentLoaded', async () => {
  if (!Auth.isLoggedIn()) { window.location.href = '/login'; return; }
  const user = Auth.getUser();
  if (user.user_type !== 'employer') {
    document.getElementById('post-job-form').closest('.card').innerHTML = `
      <div class="card-body p-4 text-center">
        <i class="bi bi-exclamation-triangle text-warning fs-1 mb-3 d-block"></i>
        <h5>Employers Only</h5>
        <p class="text-muted">Only employer accounts can post jobs.</p>
        <a href="/register" class="btn btn-primary">Create an employer account</a>
      </div>`;
    return;
  }

  // Load categories
  try {
    const r = await fetch('/api/categories');
    const cats = await r.json();
    const sel = document.getElementById('category');
    cats.forEach(c => {
      const o = document.createElement('option');
      o.value = c.id; o.textContent = c.name;
      sel.appendChild(o);
    });
  } catch {}

  document.getElementById('post-job-form').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = document.getElementById('post-btn');
    const spinner = document.getElementById('post-spinner');
    const errEl = document.getElementById('post-error');

    btn.disabled = true;
    spinner.classList.remove('d-none');
    errEl.classList.add('d-none');

    const payload = {
      title: document.getElementById('title').value.trim(),
      category: document.getElementById('category').value,
      job_type: document.getElementById('job_type').value,
      location: document.getElementById('location').value.trim(),
      description: document.getElementById('description').value.trim(),
      requirements: document.getElementById('requirements').value.trim(),
      is_active: document.getElementById('is_active').checked,
    };
    const smin = document.getElementById('salary_min').value;
    const smax = document.getElementById('salary_max').value;
    if (smin) payload.salary_min = parseInt(smin);
    if (smax) payload.salary_max = parseInt(smax);

    try {
      const r = await apiFetch('/api/jobs', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      const d = await r.json();
      if (r.ok) {
        window.location.href = `/jobs/${d.id}`;
      } else {
        const msgs = [];
        for (const [k, v] of Object.entries(d)) {
          msgs.push(`${k}: ${Array.isArray(v) ? v.join(', ') : v}`);
        }
        errEl.innerHTML = msgs.join('<br>');
        errEl.classList.remove('d-none');
      }
    } catch {
      errEl.textContent = 'Network error. Please try again.';
      errEl.classList.remove('d-none');
    } finally {
      btn.disabled = false;
      spinner.classList.add('d-none');
    }
  });
});
