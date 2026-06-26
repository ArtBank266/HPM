document.addEventListener('DOMContentLoaded', () => {
  // Check if already logged in
  fetch('/api/auth/check')
    .then(res => res.json())
    .then(data => {
      if (data.isAdmin) window.location.href = '/admin.html';
    });

  const form = document.getElementById('loginForm');
  const errorMsg = document.getElementById('errorMsg');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorMsg.textContent = '';

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();

      if (data.success) {
        window.location.href = '/admin.html';
      } else {
        errorMsg.textContent = data.message || 'ล็อกอินไม่สำเร็จ';
      }
    } catch (err) {
      errorMsg.textContent = 'เกิดข้อผิดพลาด กรุณาลองใหม่';
    }
  });
});
