import { initAuth, login, logout, getCurrentUser } from './auth.js';
import { apiRequest, showToast } from './api.js';

const STATUS_META = {
    NEW: { label: 'Nowe', badgeClass: 'text-bg-primary' },
    IN_PROGRESS: { label: 'W realizacji', badgeClass: 'text-bg-warning' },
    RESOLVED: { label: 'Rozwiązane', badgeClass: 'text-bg-success' },
    CLOSED: { label: 'Zamknięte', badgeClass: 'text-bg-secondary' }
};

const PRIORITY_META = {
    LOW: { label: 'Niski', badgeClass: 'text-bg-secondary' },
    MEDIUM: { label: 'Średni', badgeClass: 'text-bg-info' },
    HIGH: { label: 'Wysoki', badgeClass: 'text-bg-warning' },
    CRITICAL: { label: 'Krytyczny', badgeClass: 'text-bg-danger' }
};

const CATEGORY_LABELS = {
    HARDWARE: 'Sprzęt',
    ACCESS: 'Dostępy',
    FAILURE: 'Awarie',
    SOFTWARE: 'Oprogramowanie',
    OTHER: 'Inne'
};

const ROLE_META = {
    ADMIN: { label: 'ADMIN', badgeClass: 'bg-danger' },
    IT_SPECIALIST: { label: 'IT_SPECIALIST', badgeClass: 'bg-primary' },
    EMPLOYEE: { label: 'EMPLOYEE', badgeClass: 'bg-success' }
};

const els = {
    authLoadingView: document.getElementById('authLoadingView'),
    loginView: document.getElementById('loginView'),
    dashboardView: document.getElementById('dashboardView'),
    btnLogin: document.getElementById('btnLogin'),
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
    createTicketModal: document.getElementById('createTicketModal'),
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

    const roleInfo = ROLE_META[user.role] || { label: user.role || 'USER', badgeClass: 'bg-secondary' };
    els.navUserRoleBadge.textContent = roleInfo.label;
    els.navUserRoleBadge.className = `badge rounded-pill ${roleInfo.badgeClass}`;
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
        els.ticketsTableWrapper.classList.add('d-none');
        els.ticketsEmpty.classList.remove('d-none');
        els.ticketsTableBody.innerHTML = '';
        return;
    }

    els.ticketsEmpty.classList.add('d-none');
    els.ticketsTableWrapper.classList.remove('d-none');

    els.ticketsTableBody.innerHTML = tickets.map((ticket) => {
        const statusInfo = STATUS_META[ticket.status] || { label: ticket.status, badgeClass: 'text-bg-secondary' };
        const priorityInfo = PRIORITY_META[ticket.priority] || { label: ticket.priority, badgeClass: 'text-bg-secondary' };
        const categoryLabel = CATEGORY_LABELS[ticket.category] || ticket.category;

        const assigneeHtml = ticket.assigneeFullName
            ? `<i class="bi bi-person-check text-primary me-1"></i>${escapeHtml(ticket.assigneeFullName)}`
            : `<span class="text-muted fst-italic">Nieprzypisany</span>`;

        return `
            <tr>
                <td class="ps-3 fw-semibold text-muted">#${ticket.id}</td>
                <td class="ticket-title-cell">
                    <div class="fw-semibold text-dark">${escapeHtml(ticket.title)}</div>
                    <div class="text-muted small text-truncate" style="max-width: 280px;">${escapeHtml(ticket.description)}</div>
                </td>
                <td><span class="badge badge-soft text-bg-light border">${escapeHtml(categoryLabel)}</span></td>
                <td><span class="badge badge-soft ${priorityInfo.badgeClass}">${priorityInfo.label}</span></td>
                <td><span class="badge badge-soft ${statusInfo.badgeClass}">${statusInfo.label}</span></td>
                <td>${escapeHtml(ticket.reporterFullName || '-')}</td>
                <td>${assigneeHtml}</td>
                <td class="pe-3 text-muted small">${formatDateTime(ticket.createdAt)}</td>
            </tr>
        `;
    }).join('');
}

async function loadAssigneeFilter() {
    try {
        // Pobieramy listę użytkowników (dla EMPLOYEE endpoint może zwrócić 403 -> ukrywamy filtr)
        const users = await apiRequest('/api/users', {}, { silentError: true });
        const specialists = users.filter((u) => u.role === 'IT_SPECIALIST' || u.role === 'ADMIN');

        els.filterAssignee.innerHTML = '<option value="">Wszyscy</option>' +
            specialists.map((u) =>
                `<option value="${u.id}">${escapeHtml(u.firstName)} ${escapeHtml(u.lastName)}</option>`
            ).join('');
    } catch (err) {
        els.filterAssigneeWrapper.classList.add('d-none');
    }
}

async function loadTickets() {
    els.ticketsLoading.classList.remove('d-none');
    els.ticketsEmpty.classList.add('d-none');
    els.ticketsTableWrapper.classList.add('d-none');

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
        els.ticketsEmpty.classList.remove('d-none');
    } finally {
        els.ticketsLoading.classList.add('d-none');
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

        const modalInstance = bootstrap.Modal.getInstance(els.createTicketModal);
        if (modalInstance) modalInstance.hide();

        els.createTicketForm.reset();
        showToast('Zgłoszenie zostało utworzone.', 'success');
        await loadTickets();
    } catch (err) {
        // Błąd już wyświetlony przez apiRequest w toaście
    } finally {
        els.btnSubmitTicket.disabled = false;
    }
}

function bindEvents() {
    els.btnLogin.addEventListener('click', login);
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
        els.authLoadingView.classList.add('d-none');

        if (!authenticated) {
            els.loginView.classList.remove('d-none');
            els.loginView.classList.add('d-flex');
            return;
        }

        els.dashboardView.classList.remove('d-none');
        renderUserNavbar(getCurrentUser());
        await Promise.all([loadAssigneeFilter(), loadTickets()]);
    } catch (err) {
        console.error('Błąd inicjalizacji aplikacji:', err);
        els.authLoadingView.classList.add('d-none');
        els.loginView.classList.remove('d-none');
        els.loginView.classList.add('d-flex');
        showToast('Nie udało się połączyć z serwerem Keycloaka (http://localhost:8081).', 'danger');
    }
}

bootstrapApp();