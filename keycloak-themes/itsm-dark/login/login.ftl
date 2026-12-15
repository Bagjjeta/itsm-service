<!DOCTYPE html>
<html lang="pl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Logowanie – ITSM Service Desk</title>
    <link rel="stylesheet" href="${url.resourcesPath}/css/itsm-login.css">
</head>
<body>
<div class="itsm-page">
    <div class="itsm-card">
        <div class="itsm-brand">
            <div class="itsm-logo">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>
                    <path d="m9 12 2 2 4-4"/>
                </svg>
            </div>
            <div>
                <h1 class="itsm-title">ITSM <span>Service Desk</span></h1>
                <p class="itsm-subtitle">Zaloguj się do systemu zarządzania zgłoszeniami</p>
            </div>
        </div>

        <#if message?has_content && (message.type != 'warning' || !isAppInitiatedAction??)>
            <div class="itsm-alert itsm-alert-${message.type}">
                ${kcSanitize(message.summary)?no_esc}
            </div>
        </#if>

        <form id="kc-form-login" onsubmit="login.disabled = true; return true;" action="${url.loginAction}" method="post">
            <#if !usernameHidden??>
                <div class="itsm-field">
                    <label for="username">Nazwa użytkownika lub e-mail</label>
                    <input id="username"
                           name="username"
                           value="${(login.username!'')}"
                           type="text"
                           autofocus
                           autocomplete="username"
                           placeholder="np. anna.nowak"
                           required>
                </div>
            </#if>

            <div class="itsm-field">
                <label for="password">Hasło</label>
                <div class="itsm-password-wrap">
                    <input id="password"
                           name="password"
                           type="password"
                           autocomplete="current-password"
                           placeholder="••••••••"
                           required>
                    <button type="button" class="itsm-eye-btn" onclick="togglePassword()" aria-label="Pokaż hasło">
                        <svg id="eyeIcon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/>
                            <circle cx="12" cy="12" r="3"/>
                        </svg>
                    </button>
                </div>
            </div>

            <input type="hidden" id="id-hidden-input" name="credentialId"
                   <#if auth.selectedCredential?has_content>value="${auth.selectedCredential}"</#if>/>

            <button id="kc-login" name="login" type="submit" class="itsm-submit">
                Zaloguj się
            </button>
        </form>

        <div class="itsm-footer">
            <span>Chronione przez Keycloak SSO</span>
            <span class="itsm-dot"></span>
            <span>Realm: ${realm.name}</span>
        </div>
    </div>
</div>

<script>
    function togglePassword() {
        const input = document.getElementById('password');
        input.type = input.type === 'password' ? 'text' : 'password';
    }
</script>
</body>
</html>