package com.sfas.sfas_backend.security;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
class JwtUtilTest {

    @Autowired
    private JwtUtil jwtUtil;

    private final UserDetails user = User.withUsername("principal@sfas.test").password("x").roles("USER").build();

    @Test
    void generatedTokenIsValidForTheSameUser() {
        String token = jwtUtil.generateToken(user);
        assertThat(jwtUtil.extractUsername(token)).isEqualTo("principal@sfas.test");
        assertThat(jwtUtil.isTokenValid(token, user)).isTrue();
    }

    @Test
    void tokenIsNotValidForAnotherUser() {
        String token = jwtUtil.generateToken(user);
        UserDetails other = User.withUsername("someone-else@sfas.test").password("x").roles("USER").build();
        assertThat(jwtUtil.isTokenValid(token, other)).isFalse();
    }

    @Test
    void tamperedTokenIsRejectedInsteadOfThrowing() {
        String token = jwtUtil.generateToken(user);
        String tampered = token.substring(0, token.length() - 3) + "abc";
        assertThat(jwtUtil.isTokenValid(tampered, user)).isFalse();
        assertThat(jwtUtil.isTokenValid("not-a-jwt-at-all", user)).isFalse();
    }
}
