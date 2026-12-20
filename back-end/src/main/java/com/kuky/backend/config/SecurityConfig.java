package com.kuky.backend.config;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import java.io.IOException;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtCookieAuthenticationFilter jwtFilter;

    public SecurityConfig(JwtCookieAuthenticationFilter jwtFilter) {
        this.jwtFilter = jwtFilter;
    }

    @Bean
    public BCryptPasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        return http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint(jsonAuthenticationEntryPoint())
                        .accessDeniedHandler(jsonAccessDeniedHandler()))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/v1/auth/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/schedule").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/testimonials").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/courses", "/api/v1/courses/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/units/*/lessons").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/lessons/*").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/lesson-images/*/content").permitAll()
                        // Spec 081: audio clips of lesson pages, played by anyone who can see the page.
                        .requestMatchers(HttpMethod.GET, "/api/v1/lesson-audio/*/content").permitAll()
                        // Read-only answer check for choice questions (spec 069): never reveals the
                        // correct option on a wrong click; CSRF is disabled app-wide.
                        .requestMatchers(HttpMethod.POST, "/api/v1/lesson-page-blocks/*/check",
                                "/api/v1/lesson-page-blocks/*/reveal").permitAll()
                        // University exam registration: account-less by design (specs/058-exam-registration).
                        .requestMatchers("/api/v1/exams/**").permitAll()
                        .requestMatchers("/api/v1/notifications/**").authenticated()
                        // Own-account settings. Deliberately NOT under /api/v1/auth/**, which is
                        // permitAll() above — mounting these there would expose a signed-in user's
                        // preferences to anonymous callers.
                        .requestMatchers("/api/v1/me/**").authenticated()
                        // Games are open to everyone, signed out too: the endpoints are read-only
                        // referees that store nothing and never send an answer that has not been
                        // played yet. Managing them stays under /api/v1/admin/** below.
                        .requestMatchers("/api/v1/games/**").permitAll()
                        .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/v1/bookings").hasAnyRole("STUDENT", "ADMIN")
                        .requestMatchers("/api/v1/learning/**").hasAnyRole("STUDENT", "ADMIN")
                        .requestMatchers("/api/v1/quizzes/**").hasAnyRole("STUDENT", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/v1/testimonials").hasAnyRole("STUDENT", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/v1/testimonials/me").hasAnyRole("STUDENT", "ADMIN")
                        .anyRequest().authenticated()
                )
                .build();
    }

    /** Unauthenticated request to a protected endpoint → 401 with a JSON error body. */
    private AuthenticationEntryPoint jsonAuthenticationEntryPoint() {
        return (request, response, authException) ->
                writeError(response, HttpServletResponse.SC_UNAUTHORIZED,
                        "UNAUTHENTICATED", "Debes iniciar sesión.");
    }

    /** Authenticated but unauthorized (non-admin hitting /admin/**) → 403 ACCESS_DENIED. */
    private AccessDeniedHandler jsonAccessDeniedHandler() {
        return (request, response, accessDeniedException) ->
                writeError(response, HttpServletResponse.SC_FORBIDDEN,
                        "ACCESS_DENIED", "No tienes permiso para acceder a esta sección.");
    }

    private void writeError(HttpServletResponse response, int status, String code, String message)
            throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write(
                "{\"error\":\"" + code + "\",\"message\":\"" + message + "\"}");
    }
}
