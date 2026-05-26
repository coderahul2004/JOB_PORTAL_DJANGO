if (Auth.isLoggedIn()) window.location.href = '/dashboard';

document.getElementById('register-form').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = document.getElementById('register-btn');
  const spinner = document.getElementById('register-spinner');
  const errEl = document.getElementById('register-error');

  const password = document.getElementById('password').value;
  const confirm = document.getElementById('confirm_password').value;
  if (password !== confirm) {
    errEl.textContent = 'Passwords do not match.';
    errEl.classList.remove('d-none');
    return;
  }

  btn.disabled = true;
  spinner.classList.remove('d-none');
  errEl.classList.add('d-none');

  const user_type = document.querySelector('input[name="user_type"]:checked').value;

  try {
    const r = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: document.getElementById('full_name').value.trim(),
        email: document.getElementById('email').value.trim(),
        password,
        user_type
      })
    });

    const d = await r.json();
    if (r.ok) {
      Auth.save(d);
      window.location.href = '/dashboard';
    } else {
      const msgs = [];
      for (const [k, v] of Object.entries(d)) {
        msgs.push(Array.isArray(v) ? `${k}: ${v.join(', ')}` : `${k}: ${v}`);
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
