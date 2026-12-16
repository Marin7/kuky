package com.kuky.backend;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.extension.ConditionEvaluationResult;
import org.junit.jupiter.api.extension.ExecutionCondition;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.extension.ExtensionContext;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

/**
 * Full-stack tests against PostgreSQL. They never use the local {@code kuky_dev} database.
 *
 * <p>They run against {@code localhost:5432/kuky_test} (user/password {@code kuky}, see
 * {@code application-test.yaml}): on GitHub Actions that database is a throwaway service
 * started by {@code ci.yml}; locally it is a database you create once, owned by {@code kuky}.
 * When it cannot be reached (and we are not on GitHub Actions) these tests are skipped and
 * the unit tests still run.
 *
 * <p>Before the first integration test of a JVM, the {@code kuky_test} schema is wiped with
 * Flyway {@code clean}, so every run starts from an empty database exactly like CI; the
 * migrations are then applied by the application's own {@code FlywayConfig} when the Spring
 * context starts.
 *
 * <p>The gate uses {@code @ExtendWith} rather than {@code @EnabledIf…} because those
 * annotations are not {@code @Inherited} and would not apply to subclasses.
 */
@SpringBootTest
@ActiveProfiles("test")
@ExtendWith(AbstractIntegrationTest.TestDatabaseAvailable.class)
public abstract class AbstractIntegrationTest {

    // Keep in sync with application-test.yaml.
    static final String URL = "jdbc:postgresql://localhost:5432/kuky_test";
    static final String USER = "kuky";
    static final String PASSWORD = "kuky";

    static final class TestDatabaseAvailable implements ExecutionCondition {

        /** null = not decided yet; decided once per JVM. */
        private static volatile ConditionEvaluationResult decision;

        @Override
        public ConditionEvaluationResult evaluateExecutionCondition(ExtensionContext context) {
            ConditionEvaluationResult result = decision;
            if (result == null) {
                synchronized (TestDatabaseAvailable.class) {
                    if (decision == null) {
                        decision = decide();
                    }
                    result = decision;
                }
            }
            return result;
        }

        private static ConditionEvaluationResult decide() {
            boolean onCi = "true".equalsIgnoreCase(System.getenv("GITHUB_ACTIONS"));
            if (!onCi && !reachable()) {
                return ConditionEvaluationResult.disabled(
                        "Test database " + URL + " is not reachable; integration tests skipped");
            }
            Flyway.configure()
                    .dataSource(URL, USER, PASSWORD)
                    .cleanDisabled(false)
                    .load()
                    .clean();
            return ConditionEvaluationResult.enabled("Test database " + URL + " reset");
        }

        private static boolean reachable() {
            DriverManager.setLoginTimeout(3);
            try (Connection ignored = DriverManager.getConnection(URL, USER, PASSWORD)) {
                return true;
            } catch (SQLException e) {
                return false;
            }
        }
    }
}
