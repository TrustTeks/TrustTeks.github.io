const SESSION_KEY = 'trustteks_staff_token';
const STAFF_BASE = '/staff';

function getToken() {
    return sessionStorage.getItem(SESSION_KEY);
}

function setToken(token) {
    sessionStorage.setItem(SESSION_KEY, token);
}

function clearToken() {
    sessionStorage.removeItem(SESSION_KEY);
}

function requireAuth() {
    if (!getToken()) {
        window.location.href = `${STAFF_BASE}/`;
        return false;
    }
    return true;
}

function redirectIfAuthed(target = `${STAFF_BASE}/portal.html`) {
    if (getToken()) {
        window.location.href = target;
        return true;
    }
    return false;
}

async function verifyPassword(password) {
    const response = await fetch('/api/verify-staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        const error = new Error(data.error || '驗證失敗');
        error.failedAttempts = data.failedAttempts;
        error.remainingAttempts = data.remainingAttempts;
        error.maxAttempts = data.maxAttempts;
        throw error;
    }

    return data.token;
}

function logout() {
    clearToken();
    window.location.href = `${STAFF_BASE}/`;
}
