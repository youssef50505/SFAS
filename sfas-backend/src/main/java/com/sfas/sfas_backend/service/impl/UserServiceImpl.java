package com.sfas.sfas_backend.service.impl;

import com.sfas.sfas_backend.domain.entity.User;
import com.sfas.sfas_backend.dto.request.UserProfileUpdateRequest;
import com.sfas.sfas_backend.dto.response.UserResponse;
import com.sfas.sfas_backend.exception.ResourceNotFoundException;
import com.sfas.sfas_backend.repository.UserRepository;
import com.sfas.sfas_backend.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;

    @Override
    @Transactional
    public UserResponse updateProfile(UserProfileUpdateRequest request, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + userEmail));

        user.setName(request.name());
        
        if (request.avatar() != null) {
            user.setAvatar(request.avatar());
        }

        user = userRepository.save(user);

        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getAvatar()
        );
    }
}
