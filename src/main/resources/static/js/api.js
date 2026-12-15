import { getValidToken, login } from './auth.js';

export function showToast(message, type = 'danger') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const styles = {
        success: 'bg-surface-900 border-emerald-500/40 text-emerald-300',
        warning: 'bg-surface-900 border-amber-500/40 text-amber-300',
        danger: 'bg-surface-900 border-red-500/40 text-red-300'
    };

    const dotColors = {
        success: 'bg-emerald-500',
        warning: 'bg-amber-500',
        danger: 'bg-red-500'
    };

    const toastEl = document.createElement('div');
    toastEl.className = `pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm transition-opacity duration-200 ${styles[type] || styles.danger}`;
    toastEl.setAttribute('role', 'alert');

    toastEl.innerHTML = `
        <div class="flex items-center gap-2.5">
            <span class="size-2 shrink-0 rounded-full ${dotColors[type] || dotColors.danger}"></span>
            <span class="toast-message text-zinc-100"></span>
        </div>
        <button type="button" class="toast-close text-zinc-400 hover:text-white transition" aria-label="Zamknij">
            <svg class="size-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
            </svg>
        </button>
    `;

    toastEl.querySelector('.toast-message').textContent = message;

    const removeToast = () => {
        toastEl.classList.add('opacity-0');
        setTimeout(() => toastEl.remove(), 200);
    };

    toastEl.querySelector('.toast-close').addEventListener('click', removeToast);
    container.appendChild(toastEl);
    setTimeout(removeToast, 4000);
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
            showToast('Sesja wygasła lub brak autoryzacji. Przekierowywanie...', 'warning');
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
            // brak JSON w odpowiedzi błędu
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