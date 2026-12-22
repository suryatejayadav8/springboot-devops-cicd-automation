package com.studentmanagement.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.Arrays;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final String[] allowedOrigins;
    private final String[] allowedOriginPatterns;

    public WebConfig(
            @Value("${app.cors.allowed-origins:https://student-management-system-nine-lac.vercel.app}")
            String[] allowedOrigins,
            @Value("${app.cors.allowed-origin-patterns:http://localhost:*,http://127.0.0.1:*}")
            String[] allowedOriginPatterns) {
        this.allowedOrigins = cleanEntries(allowedOrigins);
        this.allowedOriginPatterns = cleanEntries(allowedOriginPatterns);
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        var apiMapping = registry.addMapping("/api/**")
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .maxAge(3600);

        var actuatorMapping = registry.addMapping("/actuator/**")
                .allowedMethods("GET", "OPTIONS")
                .allowedHeaders("*")
                .maxAge(3600);

        if (allowedOrigins.length > 0) {
            apiMapping.allowedOrigins(allowedOrigins);
            actuatorMapping.allowedOrigins(allowedOrigins);
        }
        if (allowedOriginPatterns.length > 0) {
            apiMapping.allowedOriginPatterns(allowedOriginPatterns);
            actuatorMapping.allowedOriginPatterns(allowedOriginPatterns);
        }
    }

    private static String[] cleanEntries(String[] values) {
        if (values == null) {
            return new String[0];
        }
        return Arrays.stream(values)
                .map(String::trim)
                .filter(s -> !s.isEmpty() && !"*".equals(s))
                .toArray(String[]::new);
    }
}
