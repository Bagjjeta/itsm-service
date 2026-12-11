package com.itsm.service.security;

import com.itsm.service.model.Role;
import com.itsm.service.model.User;
import com.itsm.service.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Collection;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class CurrentUserService {

    private final UserRepository userRepository;

    @Transactional
    public User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof Jwt jwt)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Brak poprawnego tokena JWT");
        }

        String keycloakId = jwt.getSubject();
        String email = jwt.getClaimAsString("email");
        String firstName = jwt.getClaimAsString("given_name");
        String lastName = jwt.getClaimAsString("family_name");
        Role role = resolveRole(jwt);

        return userRepository.findByKeycloakId(keycloakId)
                .map(user -> syncUserIfNeeded(user, firstName, lastName, role))
                .orElseGet(() -> linkByEmailOrCreate(keycloakId, email, firstName, lastName, role));
    }

    private User linkByEmailOrCreate(String keycloakId, String email, String firstName, String lastName, Role role) {
        if (email != null) {
            return userRepository.findByEmail(email)
                    .map(existing -> {
                        existing.setKeycloakId(keycloakId);
                        existing.setRole(role);
                        return userRepository.save(existing);
                    })
                    .orElseGet(() -> createUser(keycloakId, email, firstName, lastName, role));
        }
        return createUser(keycloakId, keycloakId + "@itsm.local", firstName, lastName, role);
    }

    private User createUser(String keycloakId, String email, String firstName, String lastName, Role role) {
        User user = User.builder()
                .keycloakId(keycloakId)
                .email(email)
                .firstName(firstName != null ? firstName : "Unknown")
                .lastName(lastName != null ? lastName : "User")
                .role(role)
                .build();
        return userRepository.save(user);
    }

    private User syncUserIfNeeded(User user, String firstName, String lastName, Role role) {
        boolean changed = false;
        if (user.getRole() != role) {
            user.setRole(role);
            changed = true;
        }
        if (firstName != null && !firstName.equals(user.getFirstName())) {
            user.setFirstName(firstName);
            changed = true;
        }
        if (lastName != null && !lastName.equals(user.getLastName())) {
            user.setLastName(lastName);
            changed = true;
        }
        return changed ? userRepository.save(user) : user;
    }

    @SuppressWarnings("unchecked")
    private Role resolveRole(Jwt jwt) {
        Map<String, Object> realmAccess = jwt.getClaim("realm_access");
        if (realmAccess != null && realmAccess.get("roles") instanceof Collection<?> roles) {
            if (roles.contains("ADMIN")) return Role.ADMIN;
            if (roles.contains("IT_SPECIALIST")) return Role.IT_SPECIALIST;
        }
        return Role.EMPLOYEE;
    }
}