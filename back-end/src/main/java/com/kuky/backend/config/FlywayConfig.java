package com.kuky.backend.config;

import org.flywaydb.core.Flyway;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;

import javax.sql.DataSource;
import java.util.Arrays;

@Configuration
public class FlywayConfig {

    @Bean
    public Flyway flyway(DataSource dataSource, Environment env) {
        boolean local = Arrays.asList(env.getActiveProfiles()).contains("local");
        Flyway flyway = Flyway.configure()
                .dataSource(dataSource)
                .locations("classpath:db/migration")
                // Local dev databases built on release/v2 (V34+) predate main's V33_1 exam
                // migration; out-of-order lets them pick it up. Never enabled elsewhere.
                .outOfOrder(local)
                .load();
        // Local WIP baseline edits change V1 checksums; repair realigns history without wiping data.
        if (local) {
            flyway.repair();
        }
        flyway.migrate();
        return flyway;
    }
}
