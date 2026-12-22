const authTabs = document.querySelectorAll('.auth-tab');
const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const authMsg = document.getElementById('authMsg');

function showMsg(text, type = 'error') {
  authMsg.textContent = text;
  authMsg.className = `auth-msg ${type}`;
}

function clearMsg() {
  authMsg.className = 'auth-msg';
  authMsg.textContent = '';
}

authTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    clearMsg();
    authTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const isLogin = tab.dataset.tab === 'login';
    loginForm.style.display = isLogin ? 'block' : 'none';
    signupForm.style.display = isLogin ? 'none' : 'block';
  });
});

loginForm.addEventListener('submit', async e => {
  e.preventDefault();
  clearMsg();
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  try {
    const res = await apiFetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');

    localStorage.setItem('se_token', data.token);
    showMsg(`Welcome back, ${data.user.name}! Redirecting...`, 'success');
    setTimeout(() => (window.location.href = 'index.html'), 700);
  } catch (err) {
    showMsg(err.message, 'error');
  }
});

signupForm.addEventListener('submit', async e => {
  e.preventDefault();
  clearMsg();
  const name = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const phone = document.getElementById('signupPhone').value.trim();
  const password = document.getElementById('signupPassword').value;

  try {
    const res = await apiFetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Signup failed');

    localStorage.setItem('se_token', data.token);
    showMsg(`Account created! Welcome, ${data.user.name}. Redirecting...`, 'success');
    setTimeout(() => (window.location.href = 'index.html'), 800);
  } catch (err) {
    showMsg(err.message, 'error');
  }
});
