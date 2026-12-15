import { initAuth, logout, getCurrentUser } from './auth.js';
import { apiRequest, showToast } from './api.js';

const STATUS_META = {
    NEW: {
        label: 'Nowe',
        badgeClass: 'bg-sky-500/10 text-sky-400 border border-sky-500/25'
    },
    IN_PROGRESS: {
        label: 'W realizacji',
        badgeClass: 'bg-amber-500/10 text-amber-400 border border-amber-500/25'
    },
    RESOLVED: {
        label: 'Rozwiązane',
        badgeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
    },
    CLOSED: {
        label: 'Zamknięte',
        badgeClass: 'bg-zinc-500/10 text-zinc-400 border border-zinc-600/40'
    }
};

const PRIORITY_META = {
    LOW: {
        label: 'Niski',
        badgeClass: 'bg-zinc-500/10 text-zinc-400 border border-zinc-600/40'
    },
    MEDIUM: {
        label: 'Średni',
        badgeClass: 'bg-teal-500/10 text-teal-400 border border-teal-500/25'
    },
    HIGH: {
        label: 'Wysoki',
        badgeClass: 'bg-amber-500/10 text-amber-400 border border-amber-500/25'
    },
    CRITICAL: {
        label: 'Krytyczny',
        badgeClass: 'bg-red-500/10 text-red-400 border border-red-500/30'
    }
};

const CATEGORY_LABELS = {
    HARDWARE: 'Sprzęt',
    ACCESS: 'Dostępy',
    FAILURE: 'Awarie',
    SOFTWARE: 'Oprogramowanie',
    OTHER: 'Inne'
};

const ROLE_META = {
    ADMIN: {
        label: 'ADMIN',
        badgeClass: 'bg-red-500/15 text-red-400 border-red-500/30'
    },
    IT_SPECIALIST: {
        label: 'IT_SPECIALIST',
        badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
    },
    EMPLOYEE: {
        label: 'EMPLOYEE',
        badgeClass: 'bg-zinc-700/60 text-zinc-300 border-zinc-600'
    }
};

const els = {
    authLoadingView: document.getElementById('authLoadingView'),
    dashboardView: document.getElementById('dashboardView'),
    btnLogout: document.getElementById('btnLogout'),
    navUserName: document.getElementById('navUserName'),
    navUserRoleBadge: document.getElementById('navUserRoleBadge'),
    statTotal: document.getElementById('statTotal'),
    statNew: document.getElementById('statNew'),
    statInProgress: document.getElementById('statInProgress'),
    statDone: document.getElementById('statDone'),
    filterStatus: document.getElementById('filterStatus'),
    filterPriority: document.getElementById('filterPriority'),
    filterCategory: document.getElementById('filterCategory'),
    filterAssigneeWrapper: document.getElementById('filterAssigneeWrapper'),
    filterAssignee: document.getElementById('filterAssignee'),
    btnClearFilters: document.getElementById('btnClearFilters'),
    ticketsLoading: document.getElementById('ticketsLoading'),
    ticketsEmpty: document.getElementById('ticketsEmpty'),
    ticketsTableWrapper: document.getElementById('ticketsTableWrapper'),
    ticketsTableBody: document.getElementById('ticketsTableBody'),
    createTicketForm: document.getElementById('createTicketForm'),
    ticketTitle: document.getElementById('ticketTitle'),
    ticketDescription: document.getElementById('ticketDescription'),
    ticketCategory: document.getElementById('ticketCategory'),
    ticketPriority: document.getElementById('ticketPriority'),
    btnSubmitTicket: document.getElementById('btnSubmitTicket')
};

function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function formatDateTime(isoString) {
    if (!isoString) return '-';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;

    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function renderUserNavbar(user) {
    if (!user) return;
    const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email || 'Użytkownik';
    els.navUserName.textContent = fullName;

    const roleInfo = ROLE_META[user.role] || { label: user.role || 'USER', badgeClass: 'bg-zinc-800 text-zinc-300 border-zinc-700' };
    els.navUserRoleBadge.textContent = roleInfo.label;
    els.navUserRoleBadge.className = `inline-flex items-center py-0.5 px-2 rounded text-[11px] font-semibold border ${roleInfo.badgeClass}`;
}

function updateStats(tickets) {
    const total = tickets.length;
    const newCount = tickets.filter((t) => t.status === 'NEW').length;
    const inProgressCount = tickets.filter((t) => t.status === 'IN_PROGRESS').length;
    const doneCount = tickets.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED').length;

    els.statTotal.textContent = total;
    els.statNew.textContent = newCount;
    els.statInProgress.textContent = inProgressCount;
    els.statDone.textContent = doneCount;
}

function renderTicketsTable(tickets) {
    if (!tickets || tickets.length === 0) {
        els.ticketsTableWrapper.classList.add('hidden');
        els.ticketsEmpty.classList.remove('hidden');
        els.ticketsTableBody.innerHTML = '';
        return;
    }

    els.ticketsEmpty.classList.add('hidden');
    els.ticketsTableWrapper.classList.remove('hidden');

    els.ticketsTableBody.innerHTML = tickets.map((ticket) => {
        const statusInfo = STATUS_META[ticket.status] || { label: ticket.status, badgeClass: 'bg-zinc-800 text-zinc-300 border border-zinc-700' };
        const priorityInfo = PRIORITY_META[ticket.priority] || { label: ticket.priority, badgeClass: 'bg-zinc-800 text-zinc-300 border border-zinc-700' };
        const categoryLabel = CATEGORY_LABELS[ticket.category] || ticket.category;

        const assigneeHtml = ticket.assigneeFullName
            ? `<span class="inline-flex items-center gap-1.5 text-zinc-200"><span class="size-1.5 rounded-full bg-emerald-500"></span>${escapeHtml(ticket.assigneeFullName)}</span>`
            : `<span class="text-zinc-500 italic">Nieprzypisany</span>`;

        return `
            <tr class="hover:bg-surface-800/60 transition">
                <td class="px-5 py-3.5 whitespace-nowrap text-xs font-mono text-zinc-400">#${ticket.id}</td>
                <td class="px-4 py-3.5 max-w-xs">
                    <div class="text-sm font-medium text-zinc-100 truncate">${escapeHtml(ticket.title)}</div>
                    <div class="text-xs text-zinc-400 truncate mt-0.5">${escapeHtml(ticket.description)}</div>
                </td>
                <td class="px-4 py-3.5 whitespace-nowrap">
                    <span class="inline-flex items-center py-0.5 px-2.5 rounded-md text-xs font-medium bg-surface-800 text-zinc-300 border border-surface-700">
                        ${escapeHtml(categoryLabel)}
                    </span>
                </td>
                <td class="px-4 py-3.5 whitespace-nowrap">
                    <span class="inline-flex items-center py-0.5 px-2.5 rounded-md text-xs font-medium ${priorityInfo.badgeClass}">
                        ${priorityInfo.label}
                    </span>
                </td>
                <td class="px-4 py-3.5 whitespace-nowrap">
                    <span class="inline-flex items-center py-0.5 px-2.5 rounded-md text-xs font-medium ${statusInfo.badgeClass}">
                        ${statusInfo.label}
                    </span>
                </td>
                <td class="px-4 py-3.5 whitespace-nowrap text-sm text-zinc-300">${escapeHtml(ticket.reporterFullName || '-')}</td>
                <td class="px-4 py-3.5 whitespace-nowrap text-sm">${assigneeHtml}</td>
                <td class="px-5 py-3.5 whitespace-nowrap text-xs font-mono text-zinc-400">${formatDateTime(ticket.createdAt)}</td>
            </tr>
        `;
    }).join('');
}

async function loadAssigneeFilter() {
    try {
        const users = await apiRequest('/api/users', {}, { silentError: true });
        const specialists = users.filter((u) => u.role === 'IT_SPECIALIST' || u.role === 'ADMIN');

        els.filterAssignee.innerHTML = '<option value="">Wszyscy</option>' +
            specialists.map((u) =>
                `<option value="${u.id}">${escapeHtml(u.firstName)} ${escapeHtml(u.lastName)}</option>`
            ).join('');
    } catch (err) {
        els.filterAssigneeWrapper.classList.add('hidden');
    }
}

async function loadTickets() {
    els.ticketsLoading.classList.remove('hidden');
    els.ticketsEmpty.classList.add('hidden');
    els.ticketsTableWrapper.classList.add('hidden');

    const params = new URLSearchParams();
    if (els.filterStatus.value) params.append('status', els.filterStatus.value);
    if (els.filterPriority.value) params.append('priority', els.filterPriority.value);
    if (els.filterCategory.value) params.append('category', els.filterCategory.value);
    if (els.filterAssignee.value) params.append('assigneeId', els.filterAssignee.value);

    const query = params.toString();
    const url = query ? `/api/tickets?${query}` : '/api/tickets';

    try {
        const tickets = await apiRequest(url);
        updateStats(tickets);
        renderTicketsTable(tickets);
    } catch (err) {
        els.ticketsEmpty.classList.remove('hidden');
    } finally {
        els.ticketsLoading.classList.add('hidden');
    }
}

async function handleCreateTicket(event) {
    event.preventDefault();

    const payload = {
        title: els.ticketTitle.value.trim(),
        description: els.ticketDescription.value.trim(),
        category: els.ticketCategory.value,
        priority: els.ticketPriority.value
    };

    if (!payload.title || !payload.description) {
        showToast('Uzupełnij tytuł oraz opis zgłoszenia.', 'warning');
        return;
    }

    els.btnSubmitTicket.disabled = true;
    try {
        await apiRequest('/api/tickets', {
            method: 'POST',
            body: JSON.stringify(payload)
        });

        if (window.HSOverlay) {
            window.HSOverlay.close('#createTicketModal');
        }

        els.createTicketForm.reset();
        showToast('Zgłoszenie zostało utworzone.', 'success');
        await loadTickets();
    } catch (err) {
        // Błąd już wyświetlony przez apiRequest
    } finally {
        els.btnSubmitTicket.disabled = false;
    }
}

function bindEvents() {
    els.btnLogout.addEventListener('click', logout);

    els.filterStatus.addEventListener('change', loadTickets);
    els.filterPriority.addEventListener('change', loadTickets);
    els.filterCategory.addEventListener('change', loadTickets);
    els.filterAssignee.addEventListener('change', loadTickets);

    els.btnClearFilters.addEventListener('click', () => {
        els.filterStatus.value = '';
        els.filterPriority.value = '';
        els.filterCategory.value = '';
        els.filterAssignee.value = '';
        loadTickets();
    });

    els.createTicketForm.addEventListener('submit', handleCreateTicket);
}

async function bootstrapApp() {
    bindEvents();

    try {
        const authenticated = await initAuth();
        if (!authenticated) {
            return;
        }

        els.authLoadingView.classList.add('hidden');
        els.dashboardView.classList.remove('hidden');

        if (window.HSStaticMethods) {
            window.HSStaticMethods.autoInit();
        }

        renderUserNavbar(getCurrentUser());
        await Promise.all([loadAssigneeFilter(), loadTickets()]);
    } catch (err) {
        console.error('Błąd inicjalizacji aplikacji:', err);
        els.authLoadingView.innerHTML = `
            <div class="max-w-md text-center bg-surface-900 border border-red-500/30 rounded-xl p-6">
                <p class="text-sm font-medium text-red-400">Nie udało się połączyć z serwerem logowania Keycloak.</p>
                <p class="text-xs text-zinc-400 mt-2">Upewnij się, że kontenery Dockera (http://localhost:8081) są uruchomione, a następnie odśwież stronę.</p>
            </div>
        `;
    }
}

bootstrapApp();