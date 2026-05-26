// Redirect if already logged in
if (Auth.isLoggedIn()) window.location.href = '/dashboard';

function fillDemo(email) {
  document.getElementById('email').value = email;
  document.getElementById('password').value = 'demo1234';
}

document.getElementById('toggle-pw').addEventListener('click', () => {
  const pw = document.getElementById('password');
  const icon = document.getElementById('eye-icon');
  if (pw.type === 'password') {
    pw.type = 'text';
    icon.className = 'bi bi-eye-slash';
  } else {
    pw.type = 'password';
    icon.className = 'bi bi-eye';
  }
});

document.getElementById('login-form').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = document.getElementById('login-btn');
  const spinner = document.getElementById('login-spinner');
  const errEl = document.getElementById('login-error');

  btn.disabled = true;
  spinner.classList.remove('d-none');
  errEl.classList.add('d-none');

  try {
    const r = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: document.getElementById('email').value.trim(),
        password: document.getElementById('password').value
      })
    });

    const d = await r.json();
    if (r.ok) {
      Auth.save(d);
      window.location.href = '/dashboard';
    } else {
      errEl.textContent = d.detail || d.non_field_errors?.[0] || 'Invalid credentials. Please try again.';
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
