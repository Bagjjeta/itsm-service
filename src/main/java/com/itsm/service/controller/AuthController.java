package com.itsm.service.controller;

import com.itsm.service.dto.UserResponse;
import com.itsm.service.security.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Authorization", description = "Uwierzytelnianie, profil zalogowanego użytkownika i konfiguracja Keycloaka")
public class AuthController {

    private final CurrentUserService currentUserService;

    @Value("${keycloak.auth-server-url}")
    private String keycloakUrl;

    @Value("${keycloak.realm}")
    private String realm;

    @Value("${springdoc.swagger-ui.oauth.client-id}")
    private String clientId;

    @GetMapping("/me")
    @Operation(summary = "Pobierz i zsynchronizuj dane aktualnie zalogowanego użytkownika")
    public UserResponse getMe() {
        return UserResponse.fromEntity(currentUserService.getCurrentUser());
    }

    @GetMapping("/config")
    @SecurityRequirements()
    @Operation(summary = "Pobierz publiczną konfigurację uwierzytelniania")
    public Map<String, String> getAuthConfig() {
        return Map.of(
                "mode", "JWT",
                "keycloakUrl", keycloakUrl,
                "realm", realm,
                "clientId", clientId
        );
    }
}
