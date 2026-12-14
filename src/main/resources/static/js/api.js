import { getValidToken, login } from './auth.js';

export function showToast(message, type = 'danger') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const icon = type === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill';
    const toastEl = document.createElement('div');
    toastEl.className = `toast align-items-center text-bg-${type} border-0`;
    toastEl.setAttribute('role', 'alert');
    toastEl.innerHTML = `
        <div class="d-flex">
            <div class="toast-body d-flex align-items-center gap-2">
                <i class="bi ${icon}"></i>
                <span></span>
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
        </div>
    `;
    toastEl.querySelector('span').textContent = message;
    container.appendChild(toastEl);

    const toast = new bootstrap.Toast(toastEl, { delay: 4000 });
    toast.show();
    toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
}

export async function apiRequest(url, options = {}, { silentError = false } = {}) {
    const token = await getValidToken();

    const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {})
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(url, {
        ...options,
        headers
    });

    if (response.status === 401) {
        if (!silentError) {
            showToast('Sesja wygasła lub brak autoryzacji. Zaloguj się ponownie.', 'warning');
        }
        login();
        throw new Error('Unauthorized');
    }

    if (!response.ok) {
        let errorMessage = `Błąd serwera (${response.status})`;
        try {
            const errorBody = await response.json();
            if (errorBody && errorBody.message) {
                errorMessage = errorBody.message;
            }
        } catch (_) {
            // odpowiedź bez JSON
        }

        if (!silentError) {
            showToast(errorMessage, 'danger');
        }
        const err = new Error(errorMessage);
        err.status = response.status;
        throw err;
    }

    if (response.status === 204) {
        return null;
    }

    return await response.json();
}