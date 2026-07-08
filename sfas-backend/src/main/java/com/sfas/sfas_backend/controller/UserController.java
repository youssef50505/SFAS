package com.sfas.sfas_backend.controller;

import com.sfas.sfas_backend.dto.request.UserProfileUpdateRequest;
import com.sfas.sfas_backend.dto.response.UserResponse;
import com.sfas.sfas_backend.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@Tag(name = "User Management", description = "Endpoints for managing user accounts and profiles")
public class UserController {

    private final UserService userService;

    @Operation(summary = "Update User Profile", description = "Updates the authenticated user's profile details such as name and avatar.")
    @PutMapping("/profile")
    public ResponseEntity<UserResponse> updateProfile(
            @Valid @RequestBody UserProfileUpdateRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        UserResponse response = userService.updateProfile(request, userDetails.getUsername());
        return ResponseEntity.ok(response);
    }
}
