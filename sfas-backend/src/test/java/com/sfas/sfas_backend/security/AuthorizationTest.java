package com.sfas.sfas_backend.security;

import com.sfas.sfas_backend.domain.entity.User;
import com.sfas.sfas_backend.domain.enums.Role;
import com.sfas.sfas_backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Probes the authorization boundary over real HTTP: who can create what, which
 * token gets rejected, and what the JWT itself carries.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AuthorizationTest {

    @LocalServerPort private int port;

    private final HttpClient http = HttpClient.newHttpClient();

    /** Sends a request to the running app and returns status + body. */
    private HttpResponse<String> send(String method, String path, String token, String json) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json");
        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }
        builder.method(method, json == null
                ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(json));
        return http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtUtil jwtUtil;

    private String adminToken;
    private String financeToken;

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();
        adminToken = jwtUtil.generateToken(createUser("admin@sfas.test", Role.ADMIN));
        financeToken = jwtUtil.generateToken(createUser("finance@sfas.test", Role.FINANCE_OFFICER));
    }

    private SecurityUser createUser(String email, Role role) {
        User user = User.builder()
                .name("Test " + role)
                .email(email)
                .password(passwordEncoder.encode("test-password"))
                .role(role)
                .build();
        return new SecurityUser(userRepository.save(user));
    }

    @Test
    void publicRegistrationEndpointDoesNotExist() throws Exception {
        HttpResponse<String> response = send("POST", "/api/v1/auth/register", null,
                "{\"name\":\"Mallory\",\"email\":\"mallory@sfas.test\",\"password\":\"pw\",\"role\":\"ADMIN\"}");

        assertThat(response.statusCode()).isEqualTo(404);
        assertThat(userRepository.findByEmail("mallory@sfas.test")).isEmpty();
    }

    @Test
    void financeOfficerCannotCreateAFundRequest() throws Exception {
        HttpResponse<String> response = send("POST", "/api/v1/funds", financeToken,
                "{\"title\":\"Probe\",\"amountOfFund\":1000,\"urgencyLevel\":\"LOW\",\"date\":\"2026-12-08T10:00:00\"}");

        assertThat(response.statusCode()).isEqualTo(403);
    }

    @Test
    void adminCannotMoveAFundRequestThroughTheFinanceStep() throws Exception {
        HttpResponse<String> response = send("PATCH", "/api/v1/funds/" + UUID.randomUUID() + "/status",
                adminToken, "{\"status\":\"APPROVED\"}");

        assertThat(response.statusCode()).isEqualTo(403);
    }

    @Test
    void profileUpdateCannotEscalateTheRole() throws Exception {
        HttpResponse<String> response = send("PUT", "/api/v1/users/profile", financeToken,
                "{\"name\":\"Renamed\",\"avatar\":null,\"role\":\"ADMIN\"}");

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.body()).contains("FINANCE_OFFICER").doesNotContain("ADMIN");
        assertThat(userRepository.findByEmail("finance@sfas.test").orElseThrow().getRole())
                .isEqualTo(Role.FINANCE_OFFICER);
    }

    @Test
    void unauthenticatedCallIsRejected() throws Exception {
        HttpResponse<String> response = send("GET", "/api/v1/vendors", null, null);

        assertThat(response.statusCode()).isIn(401, 403);
    }

    @Test
    void jwtCarriesOnlySubjectAndTimestamps() {
        String payload = new String(Base64.getUrlDecoder().decode(financeToken.split("\\.")[1]),
                StandardCharsets.UTF_8);

        assertThat(payload).contains("\"sub\"");
        assertThat(payload).doesNotContain("role");
        assertThat(payload).doesNotContain("authorities");
        assertThat(payload).doesNotContain("ROLE_");
    }
}
