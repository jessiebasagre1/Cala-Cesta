// public/js/auth.js

const authModal = document.getElementById('authModal');
const loginBtn = document.querySelector('.btn-login');
const closeAuthBtn = document.getElementById('closeAuth');
const tabBtns = document.querySelectorAll('.tab-btn');
const authForms = document.querySelectorAll('.auth-form');

const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');

// ---------------------- OPEN / CLOSE MODAL ----------------------
loginBtn.addEventListener('click', e => {
    e.preventDefault();
    authModal.classList.add('active');
});

closeAuthBtn.addEventListener('click', () => {
    closeAuthModal();
});

function closeAuthModal() {
    authModal.classList.remove('active');
    loginForm.reset();
    registerForm.reset();
    clearErrors();
}

// ---------------------- TAB SWITCHING ----------------------
tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        document.querySelector('.tab-btn.active')?.classList.remove('active');
        btn.classList.add('active');

        authForms.forEach(form => form.classList.add('hidden'));
        document.getElementById(tab + 'Form').classList.remove('hidden');

        clearErrors();
    });
});

// ---------------------- LOGIN ----------------------
loginForm.addEventListener('submit', async e => {
    e.preventDefault();
    clearErrors();

    const email = loginForm.querySelector('input[type="email"]').value.trim();
    const password = loginForm.querySelector('input[type="password"]').value;

    try {
        const res = await window.api.request('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });

        if (res.success) {
            localStorage.setItem('token', res.token);
            localStorage.setItem('user', JSON.stringify(res.user));
            showNotification('✅ Login successful!', 'success');
            closeAuthModal();

            // Redirect admin
            if (res.user.role === 'admin') window.location.href = '/admin';
        } else {
            showFormError('loginError', res.error || 'Login failed');
        }
    } catch (error) {
        showFormError('loginError', error.message || 'Network error');
    }
});

// ---------------------- REGISTER ----------------------
registerForm.addEventListener('submit', async e => {
    e.preventDefault();
    clearErrors();

    const name = registerForm.querySelector('input[type="text"]').value.trim();
    const email = registerForm.querySelector('input[type="email"]').value.trim();
    const password = registerForm.querySelector('input[type="password"]').value;

    try {
        const res = await window.api.request('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify({ name, email, password })
        });

        if (res.success) {
            localStorage.setItem('token', res.token);
            localStorage.setItem('user', JSON.stringify(res.user));
            showNotification('✅ Registration successful!', 'success');
            closeAuthModal();
        } else {
            showFormError('registerError', res.error || 'Registration failed');
        }
    } catch (error) {
        showFormError('registerError', error.message || 'Network error');
    }
});

// ---------------------- ERROR HANDLING ----------------------
function showFormError(elementId, message) {
    let errorEl = document.getElementById(elementId);
    if (!errorEl) {
        errorEl = document.createElement('p');
        errorEl.id = elementId;
        errorEl.className = 'auth-error';
        errorEl.style.color = 'red';
        const form = elementId.includes('login') ? loginForm : registerForm;
        form.prepend(errorEl);
    }
    errorEl.textContent = message;
    errorEl.classList.remove('hidden');

    setTimeout(() => {
        errorEl.classList.add('hidden');
    }, 5000);
}

function clearErrors() {
    document.querySelectorAll('.auth-error').forEach(el => {
        el.classList.add('hidden');
        el.textContent = '';
    });
}

// ---------------------- NOTIFICATION ----------------------
function showNotification(message, type = 'success') {
    const colors = { success: '🟢', error: '🔴', info: '🔵' };
    console.log(`${colors[type] || '⚪'} ${message}`);
    // Optional: you can integrate a DOM toast notification here
}