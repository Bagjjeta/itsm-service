package com.itsm.service.controller;

import com.itsm.service.dto.CreateUserRequest;
import com.itsm.service.dto.UserResponse;
import com.itsm.service.model.Role;
import com.itsm.service.security.CurrentUserService;
import com.itsm.service.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "Users", description = "Zarządzanie użytkownikami systemu ITSM")
public class UserController {

    private final UserService userService;
    private final CurrentUserService currentUserService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Utwórz nowego użytkownika")
    public UserResponse createUser(@RequestBody CreateUserRequest request) {
        return userService.createUser(request);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('IT_SPECIALIST', 'ADMIN')")
    @Operation(summary = "Pobierz listę użytkowników (opcjonalne filtrowanie po roli)")
    public List<UserResponse> getUsers(@RequestParam(required = false) Role role) {
        return userService.getUsers(role);
    }

    @GetMapping("/me")
    @Operation(summary = "Pobierz szczegóły aktualnie zalogowanego użytkownika")
    public UserResponse getMe() {
        return UserResponse.fromEntity(currentUserService.getCurrentUser());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('IT_SPECIALIST', 'ADMIN')")
    @Operation(summary = "Pobierz szczegóły użytkownika po ID")
    public UserResponse getUserById(@PathVariable Long id) {
        return userService.getUserById(id);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Usuń użytkownika po ID")
    public void deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
    }
}
