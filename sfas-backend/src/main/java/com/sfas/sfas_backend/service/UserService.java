package com.sfas.sfas_backend.service;

import com.sfas.sfas_backend.dto.request.UserProfileUpdateRequest;
import com.sfas.sfas_backend.dto.response.UserResponse;

public interface UserService {
    UserResponse updateProfile(UserProfileUpdateRequest request, String userEmail);
}
