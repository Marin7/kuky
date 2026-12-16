package com.kuky.backend.auth;

import com.kuky.backend.AbstractIntegrationTest;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Password reset end to end: {@code POST /auth/forgot-password} issues a one-hour, single-use
 * token (read back from the database, since mail is disabled in tests) and
 * {@code POST /auth/reset-password} consumes it. Covers that the request never reveals whether
 * an account exists, that a new request or a successful reset invalidates older tokens, and that
 * used, expired or unknown tokens are refused without touching the password.
 */
class PasswordResetIntegrationTest extends AbstractIntegrationTest {

    private static final String OLD_PASSWORD = "OldPassword123";
    private static final String NEW_PASSWORD = "NewPassword456";
    private static final String GENERIC_MESSAGE =
            "Si el correo está registrado, recibirás un enlace de recuperación en breve.";

    private static final java.util.concurrent.atomic.AtomicInteger IP_COUNTER =
            new java.util.concurrent.atomic.AtomicInteger();

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private BCryptPasswordEncoder passwordEncoder;

    private MockMvc mvc;
    private String email;
    private UUID userId;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        email = "reset-" + UUID.randomUUID() + "@example.com";
        userId = UUID.randomUUID();
        jdbc.update("INSERT INTO users (id, email, password_hash, status, role, gdpr_consent) "
                        + "VALUES (?, ?, ?, 'ACTIVE', 'STUDENT', true)",
                userId, email, passwordEncoder.encode(OLD_PASSWORD));
    }

    @AfterEach
    void tearDown() {
        jdbc.update("DELETE FROM users WHERE id = ?", userId); // cascades to password_reset_tokens
    }

    /** Each login gets its own client IP so the in-memory login rate limiter never interferes. */
    private static RequestPostProcessor freshIp() {
        int n = IP_COUNTER.incrementAndGet();
        String ip = "10.1." + (n / 250) + "." + (n % 250 + 1);
        return request -> {
            request.setRemoteAddr(ip);
            return request;
        };
    }

    private ResultActions forgot(String address) throws Exception {
        return mvc.perform(post("/api/v1/auth/forgot-password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + address + "\"}"));
    }

    private ResultActions reset(String token, String password) throws Exception {
        return mvc.perform(post("/api/v1/auth/reset-password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"" + token + "\",\"newPassword\":\"" + password + "\"}"));
    }

    private ResultActions login(String password) throws Exception {
        return mvc.perform(post("/api/v1/auth/login").with(freshIp()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"));
    }

    private List<String> unusedTokens() {
        return jdbc.queryForList("SELECT token FROM password_reset_tokens WHERE user_id = ? AND used = false",
                String.class, userId);
    }

    private int tokenCount() {
        Integer n = jdbc.queryForObject("SELECT COUNT(*) FROM password_reset_tokens WHERE user_id = ?",
                Integer.class, userId);
        return n == null ? 0 : n;
    }

    private String requestToken() throws Exception {
        forgot(email).andExpect(status().isOk());
        List<String> tokens = unusedTokens();
        assertThat(tokens).hasSize(1);
        return tokens.get(0);
    }

    private String passwordHash() {
        return jdbc.queryForObject("SELECT password_hash FROM users WHERE id = ?", String.class, userId);
    }

    @Test
    void forgot_unknownEmail_answersLikeAKnownOne_andCreatesNothing() throws Exception {
        forgot("nobody-" + UUID.randomUUID() + "@example.com")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(GENERIC_MESSAGE));
        forgot(email)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(GENERIC_MESSAGE));
        assertThat(tokenCount()).isEqualTo(1);
    }

    @Test
    void forgot_matchesTheEmailCaseInsensitively_andTheTokenLastsOneHour() throws Exception {
        Instant before = Instant.now();
        forgot(email.toUpperCase()).andExpect(status().isOk());

        Timestamp expiresAt = jdbc.queryForObject(
                "SELECT expires_at FROM password_reset_tokens WHERE user_id = ?", Timestamp.class, userId);
        Duration validFor = Duration.between(before, expiresAt.toInstant());
        assertThat(validFor).isBetween(Duration.ofMinutes(59), Duration.ofMinutes(61));
    }

    @Test
    void forgot_aNewRequestInvalidatesTheEarlierToken() throws Exception {
        String first = requestToken();
        String second = requestToken();
        assertThat(second).isNotEqualTo(first);

        reset(first, NEW_PASSWORD)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("INVALID_OR_EXPIRED_TOKEN"));
        reset(second, NEW_PASSWORD).andExpect(status().isOk());
    }

    @Test
    void forgot_invalidEmailFormat_isRejected() throws Exception {
        forgot("not-an-email")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
    }

    @Test
    void reset_changesThePassword_signsTheUserIn_andTheTokenIsSingleUse() throws Exception {
        String token = requestToken();

        Cookie cookie = reset(token, NEW_PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Contraseña actualizada correctamente."))
                .andReturn().getResponse().getCookie("auth-token");
        assertThat(cookie).isNotNull();
        assertThat(cookie.getValue()).isNotBlank();
        assertThat(cookie.isHttpOnly()).isTrue();

        login(OLD_PASSWORD).andExpect(status().isUnauthorized());
        login(NEW_PASSWORD).andExpect(status().isOk()).andExpect(jsonPath("$.email").value(email));

        reset(token, "AnotherPassword789")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("INVALID_OR_EXPIRED_TOKEN"));
        login(NEW_PASSWORD).andExpect(status().isOk());
        assertThat(unusedTokens()).isEmpty();
    }

    @Test
    void reset_expiredToken_isRefused_andThePasswordStays() throws Exception {
        String token = requestToken();
        jdbc.update("UPDATE password_reset_tokens SET expires_at = NOW() - INTERVAL '1 minute' WHERE token = ?",
                token);
        String hashBefore = passwordHash();

        reset(token, NEW_PASSWORD)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("INVALID_OR_EXPIRED_TOKEN"));
        assertThat(passwordHash()).isEqualTo(hashBefore);
        login(OLD_PASSWORD).andExpect(status().isOk());
    }

    @Test
    void reset_unknownToken_isRefused() throws Exception {
        reset(UUID.randomUUID().toString(), NEW_PASSWORD)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("INVALID_OR_EXPIRED_TOKEN"))
                .andExpect(result -> assertThat(result.getResponse().getCookie("auth-token")).isNull());
    }

    @Test
    void reset_tooShortPassword_isRejected_andKeepsTheTokenUsable() throws Exception {
        String token = requestToken();

        reset(token, "short")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        assertThat(unusedTokens()).containsExactly(token);

        reset(token, NEW_PASSWORD).andExpect(status().isOk());
    }
}
