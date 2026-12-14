import Keycloak from 'https://cdn.jsdelivr.net/npm/keycloak-js@26.1.0/lib/keycloak.min.js';

const FALLBACK_AUTH_CONFIG = {
    mode: 'JWT',
    keycloakUrl: 'http://localhost:8081',
    realm: 'itsm',
    clientId: 'itsm-client'
};

let keycloak = null;
let currentUser = null;

async function fetchAuthConfig() {
    try {
        const response = await fetch('/api/auth/config');
        if (response.ok) {
            return await response.json();
        }
    } catch (e) {
        console.warn('Nie udało się pobrać /api/auth/config – używam konfiguracji domyślnej.', e);
    }
    return FALLBACK_AUTH_CONFIG;
}

export async function initAuth() {
    const config = await fetchAuthConfig();

    keycloak = new Keycloak({
        url: config.keycloakUrl || FALLBACK_AUTH_CONFIG.keycloakUrl,
        realm: config.realm || FALLBACK_AUTH_CONFIG.realm,
        clientId: config.clientId || FALLBACK_AUTH_CONFIG.clientId
    });

    const authenticated = await keycloak.init({
        onLoad: 'check-sso',
        pkceMethod: 'S256',
        checkLoginIframe: false
    });

    if (authenticated) {
        currentUser = await loadUserProfile();
    }

    return authenticated;
}

export function login() {
    if (keycloak) {
        keycloak.login({ redirectUri: window.location.origin + '/' });
    }
}

export function logout() {
    if (keycloak) {
        keycloak.logout({ redirectUri: window.location.origin + '/' });
    }
}

export async function getValidToken() {
    if (!keycloak || !keycloak.authenticated) {
        return null;
    }
    try {
        await keycloak.updateToken(30);
        return keycloak.token;
    } catch (e) {
        console.error('Sesja wygasła, ponowne logowanie...', e);
        login();
        return null;
    }
}

export function getCurrentUser() {
    return currentUser;
}

async function loadUserProfile() {
    const token = await getValidToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    // 1. Docelowy kontrakt API: GET /api/auth/me
    try {
        const res = await fetch('/api/auth/me', { headers });
        if (res.ok) {
            return await res.json();
        }
    } catch (e) {
        console.warn('Brak /api/auth/me, próbuję /api/users/me...');
    }

    // 2. Obecny endpoint w repozytorium: GET /api/users/me
    try {
        const res = await fetch('/api/users/me', { headers });
        if (res.ok) {
            return await res.json();
        }
    } catch (e) {
        console.warn('Brak /api/users/me, odczytuję profil bezpośrednio z tokena JWT...');
    }

    // 3. Fallback z tokena Keycloaka
    const parsed = keycloak.tokenParsed || {};
    const roles = parsed.realm_access?.roles || [];
    let role = 'EMPLOYEE';
    if (roles.includes('ADMIN')) role = 'ADMIN';
    else if (roles.includes('IT_SPECIALIST')) role = 'IT_SPECIALIST';

    return {
        id: null,
        firstName: parsed.given_name || parsed.preferred_username || 'Użytkownik',
        lastName: parsed.family_name || '',
        email: parsed.email || '',
        role
    };
}