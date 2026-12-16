package com.kuky.backend.auth;

import com.kuky.backend.AbstractIntegrationTest;
import com.kuky.backend.config.JwtConfig;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Account lifecycle through the real HTTP endpoints: register → (pending) → activate → login →
 * {@code /me} → logout, plus the security properties around it — no account enumeration on
 * login or resend-activation, the auth cookie's flags and role claim, single-use activation
 * tokens, and the per-IP login rate limit.
 */
class AuthFlowIntegrationTest extends AbstractIntegrationTest {

    private static final String PASSWORD = "Password1234";
    private static final String BAD_CREDENTIALS = "Correo electrónico o contraseña incorrectos.";
    /** Distinct client IPs per login so the in-memory, JVM-wide rate limiter stays out of the way. */
    private static final AtomicInteger IP_COUNTER = new AtomicInteger();

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private BCryptPasswordEncoder passwordEncoder;

    @Autowired
    private JwtConfig jwtConfig;

    private MockMvc mvc;
    private final List<String> emails = new ArrayList<>();

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    @AfterEach
    void tearDown() {
        for (String e : emails) {
            jdbc.update("DELETE FROM users WHERE email = ?", e); // cascades to the token tables
        }
    }

    private String newEmail() {
        String e = "auth-" + UUID.randomUUID() + "@example.com";
        emails.add(e);
        return e;
    }

    private String activeUser(String role) {
        String e = newEmail();
        jdbc.update("INSERT INTO users (id, email, password_hash, status, role, gdpr_consent) "
                + "VALUES (gen_random_uuid(), ?, ?, 'ACTIVE', ?, true)", e, passwordEncoder.encode(PASSWORD), role);
        return e;
    }

    private static RequestPostProcessor ip(String address) {
        return request -> {
            request.setRemoteAddr(address);
            return request;
        };
    }

    private static RequestPostProcessor freshIp() {
        int n = IP_COUNTER.incrementAndGet();
        return ip("10.2." + (n / 250) + "." + (n % 250 + 1));
    }

    private static String credentials(String email, String password) {
        return "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}";
    }

    private ResultActions login(String email, String password, RequestPostProcessor from) throws Exception {
        return mvc.perform(post("/api/v1/auth/login").with(from).contentType(MediaType.APPLICATION_JSON)
                .content(credentials(email, password)));
    }

    private ResultActions login(String email, String password) throws Exception {
        return login(email, password, freshIp());
    }

    private ResultActions register(String email, String password, Boolean consent) throws Exception {
        return mvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\",\"gdprConsent\":"
                        + consent + "}"));
    }

    private ResultActions activate(String token) throws Exception {
        return mvc.perform(post("/api/v1/auth/activate").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"" + token + "\"}"));
    }

    private List<String> unusedActivationTokens(String email) {
        return jdbc.queryForList("SELECT t.token FROM email_activation_tokens t JOIN users u ON u.id = t.user_id "
                + "WHERE u.email = ? AND t.used = false", String.class, email);
    }

    private String accountStatus(String email) {
        return jdbc.queryForObject("SELECT status FROM users WHERE email = ?", String.class, email);
    }

    // --- registration and activation ---

    @Test
    void register_createsAPendingAccount_thatCannotLogInUntilActivated() throws Exception {
        String email = newEmail();
        register(email.toUpperCase(), PASSWORD, true)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value(email));
        assertThat(accountStatus(email)).isEqualTo("PENDING");

        login(email, PASSWORD)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("ACCOUNT_NOT_ACTIVATED"));

        List<String> tokens = unusedActivationTokens(email);
        assertThat(tokens).hasSize(1);
        Cookie cookie = activate(tokens.get(0))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie("auth-token");
        assertThat(cookie).isNotNull();
        assertThat(jwtConfig.extractEmail(cookie.getValue())).isEqualTo(email);
        assertThat(accountStatus(email)).isEqualTo("ACTIVE");

        login(email, PASSWORD).andExpect(status().isOk());
    }

    @Test
    void register_wrongPasswordOnAPendingAccount_saysBadCredentials_notPending() throws Exception {
        String email = newEmail();
        register(email, PASSWORD, true).andExpect(status().isCreated());

        login(email, "WrongPassword1")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("INVALID_CREDENTIALS"));
    }

    @Test
    void register_duplicateEmail_isRejectedCaseInsensitively() throws Exception {
        String email = activeUser("USER");
        register(email.toUpperCase(), PASSWORD, true)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("EMAIL_ALREADY_EXISTS"));
    }

    @Test
    void register_validatesPasswordLengthConsentAndEmail() throws Exception {
        register(newEmail(), "short", true)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        register(newEmail(), PASSWORD, false)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        register("not-an-email", PASSWORD, true)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        for (String e : emails) {
            Integer n = jdbc.queryForObject("SELECT COUNT(*) FROM users WHERE email = ?", Integer.class, e);
            assertThat(n).isZero();
        }
    }

    @Test
    void activate_tokenIsSingleUse() throws Exception {
        String email = newEmail();
        register(email, PASSWORD, true).andExpect(status().isCreated());
        String token = unusedActivationTokens(email).get(0);

        activate(token).andExpect(status().isOk());
        activate(token)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("INVALID_OR_EXPIRED_TOKEN"));
    }

    @Test
    void activate_expiredOrUnknownToken_isRefused_andTheAccountStaysPending() throws Exception {
        String email = newEmail();
        register(email, PASSWORD, true).andExpect(status().isCreated());
        String token = unusedActivationTokens(email).get(0);
        jdbc.update("UPDATE email_activation_tokens SET expires_at = NOW() - INTERVAL '1 minute' WHERE token = ?",
                token);

        activate(token)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("INVALID_OR_EXPIRED_TOKEN"));
        activate(UUID.randomUUID().toString())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("INVALID_OR_EXPIRED_TOKEN"));
        assertThat(accountStatus(email)).isEqualTo("PENDING");
    }

    @Test
    void resendActivation_replacesTheToken_andAnswersTheSameForUnknownOrActiveAccounts() throws Exception {
        String pending = newEmail();
        register(pending, PASSWORD, true).andExpect(status().isCreated());
        String first = unusedActivationTokens(pending).get(0);
        String active = activeUser("USER");
        String message = "Si tu cuenta está pendiente de activación, recibirás un nuevo enlace.";

        for (String e : List.of(pending, active, "nobody-" + UUID.randomUUID() + "@example.com")) {
            mvc.perform(post("/api/v1/auth/resend-activation").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + e + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.message").value(message));
        }

        List<String> tokens = unusedActivationTokens(pending);
        assertThat(tokens).hasSize(1).doesNotContain(first);
        assertThat(unusedActivationTokens(active)).isEmpty();
        activate(first).andExpect(status().isBadRequest());
        activate(tokens.get(0)).andExpect(status().isOk());
    }

    // --- login ---

    @Test
    void login_unknownEmailAndWrongPassword_lookTheSame() throws Exception {
        String email = activeUser("STUDENT");
        login(email, "WrongPassword1")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("INVALID_CREDENTIALS"))
                .andExpect(jsonPath("$.message").value(BAD_CREDENTIALS));
        login("nobody-" + UUID.randomUUID() + "@example.com", PASSWORD)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("INVALID_CREDENTIALS"))
                .andExpect(jsonPath("$.message").value(BAD_CREDENTIALS));
    }

    @Test
    void login_setsAnHttpOnlyLaxCookieCarryingTheAccountsRole() throws Exception {
        String email = activeUser("ADMIN");
        MvcResult result = login(email.toUpperCase(), PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andReturn();

        Cookie cookie = result.getResponse().getCookie("auth-token");
        assertThat(cookie).isNotNull();
        assertThat(cookie.isHttpOnly()).isTrue();
        assertThat(cookie.getPath()).isEqualTo("/");
        assertThat(cookie.getMaxAge()).isEqualTo((int) jwtConfig.getExpirySeconds());
        assertThat(result.getResponse().getHeader("Set-Cookie")).contains("SameSite=Lax");
        assertThat(jwtConfig.extractEmail(cookie.getValue())).isEqualTo(email);
        assertThat(jwtConfig.extractRole(cookie.getValue())).isEqualTo("ADMIN");
    }

    @Test
    void login_isRateLimitedPerIp_evenWithTheRightPassword() throws Exception {
        String email = activeUser("STUDENT");
        RequestPostProcessor attacker = ip("192.0.2.77");
        for (int i = 0; i < 10; i++) {
            login(email, "WrongPassword" + i, attacker).andExpect(status().isUnauthorized());
        }
        login(email, PASSWORD, attacker)
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error").value("RATE_LIMIT_EXCEEDED"));

        login(email, PASSWORD, ip("192.0.2.78")).andExpect(status().isOk());
    }

    @Test
    void login_missingFields_isAValidationError() throws Exception {
        mvc.perform(post("/api/v1/auth/login").with(freshIp()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"\",\"password\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
    }

    // --- session ---

    @Test
    void me_withTheLoginCookie_returnsTheAccount_andWithoutItIsUnauthorized() throws Exception {
        String email = activeUser("STUDENT");
        Cookie cookie = login(email, PASSWORD).andReturn().getResponse().getCookie("auth-token");

        mvc.perform(get("/api/v1/auth/me").cookie(cookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.role").value("STUDENT"))
                .andExpect(result -> assertThat(result.getResponse().getHeader("Set-Cookie"))
                        .as("rolling session refreshes the cookie").contains("auth-token="));

        mvc.perform(get("/api/v1/auth/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/auth/me").cookie(new Cookie("auth-token", "not-a-jwt")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void me_forADeletedAccount_isUnauthorized() throws Exception {
        String email = activeUser("STUDENT");
        Cookie cookie = login(email, PASSWORD).andReturn().getResponse().getCookie("auth-token");
        jdbc.update("DELETE FROM users WHERE email = ?", email);

        mvc.perform(get("/api/v1/auth/me").cookie(cookie)).andExpect(status().isUnauthorized());
    }

    @Test
    void logout_expiresTheCookie() throws Exception {
        MvcResult result = mvc.perform(post("/api/v1/auth/logout"))
                .andExpect(status().isNoContent())
                .andReturn();
        Cookie cookie = result.getResponse().getCookie("auth-token");
        assertThat(cookie).isNotNull();
        assertThat(cookie.getValue()).isEmpty();
        assertThat(cookie.getMaxAge()).isZero();
        assertThat(cookie.isHttpOnly()).isTrue();
    }
}
