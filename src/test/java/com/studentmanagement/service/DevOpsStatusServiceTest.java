package com.studentmanagement.service;

import com.studentmanagement.dto.DevOpsOverviewResponse;
import com.studentmanagement.dto.DevOpsOverviewResponse.ServiceStatus;
import com.studentmanagement.repository.StudentRepository;
import com.sun.net.httpserver.HttpServer;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import tools.jackson.databind.ObjectMapper;

import javax.sql.DataSource;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DatabaseMetaData;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DevOpsStatusServiceTest {

    @Mock
    private DataSource dataSource;

    @Mock
    private Connection connection;

    @Mock
    private DatabaseMetaData metaData;

    @Mock
    private StudentRepository studentRepository;

    private HttpServer mockServer;
    private String baseUrl;

    @BeforeEach
    void setUp() throws Exception {
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.isValid(2)).thenReturn(true);
        when(connection.getMetaData()).thenReturn(metaData);
        when(metaData.getDatabaseProductName()).thenReturn("MySQL");
        when(metaData.getDatabaseProductVersion()).thenReturn("8.4.13");
        when(studentRepository.count()).thenReturn(1L);

        mockServer = HttpServer.create(new InetSocketAddress(0), 0);
        baseUrl = "http://127.0.0.1:" + mockServer.getAddress().getPort();
    }

    @AfterEach
    void tearDown() {
        if (mockServer != null) {
            mockServer.stop(0);
        }
    }

    @Test
    void jenkinsAndSonar_returnConnectedWithGenuineMetricsWhenAuthenticated() {
        mockServer.createContext("/job/StudentManagement-CI-CD/api/json", exchange -> {
            String auth = exchange.getRequestHeaders().getFirst("Authorization");
            if (auth == null || !auth.startsWith("Basic ")) {
                respond(exchange, 403, "{}");
                return;
            }
            respond(exchange, 200, """
                    {
                      "name": "StudentManagement-CI-CD",
                      "lastBuild": { "number": 4, "result": "SUCCESS", "building": false, "duration": 62000, "timestamp": 1766170000000 },
                      "lastSuccessfulBuild": { "number": 4 },
                      "lastFailedBuild": { "number": 2 },
                      "builds": [
                        { "number": 4, "result": "SUCCESS", "building": false, "duration": 62000, "timestamp": 1766170000000 }
                      ]
                    }
                    """);
        });

        mockServer.createContext("/api/components/show", exchange -> respond(exchange, 200, """
                { "component": { "key": "student-management-devops", "name": "Student Management System", "analysisDate": "2026-12-20T01:30:00+0000" } }
                """));
        mockServer.createContext("/api/qualitygates/project_status", exchange -> respond(exchange, 200, """
                { "projectStatus": { "status": "OK" } }
                """));
        mockServer.createContext("/api/measures/component", exchange -> respond(exchange, 200, """
                {
                  "component": {
                    "measures": [
                      { "metric": "bugs", "value": "0" },
                      { "metric": "vulnerabilities", "value": "0" },
                      { "metric": "code_smells", "value": "2" },
                      { "metric": "coverage", "value": "82.5" },
                      { "metric": "duplicated_lines_density", "value": "0.0" },
                      { "metric": "ncloc", "value": "640" }
                    ]
                  }
                }
                """));
        mockServer.start();

        DevOpsStatusService service = new DevOpsStatusService(
                dataSource, studentRepository, new SimpleMeterRegistry(), new ObjectMapper(),
                true, false, "Student Management System", "1.0.0",
                baseUrl, "StudentManagement-CI-CD", "admin", "secret-token",
                baseUrl, "student-management-devops", "sonar-secret",
                "", ""
        );

        DevOpsOverviewResponse overview = service.getOverview();
        ServiceStatus jenkins = overview.services().get("jenkins");
        assertEquals("CONNECTED", jenkins.status());
        assertEquals(4, jenkins.details().get("lastBuildNumber"));
        assertEquals("SUCCESS", jenkins.details().get("lastBuildResult"));

        ServiceStatus sonar = overview.services().get("sonarqube");
        assertEquals("CONNECTED", sonar.status());
        assertEquals("OK", sonar.details().get("qualityGate"));
        assertEquals("Student Management System", sonar.details().get("projectName"));
        assertEquals("0", sonar.details().get("bugs"));
        assertEquals("2", sonar.details().get("code_smells"));
        assertEquals("0.0", sonar.details().get("duplicated_lines_density"));
    }

    @Test
    void jenkinsAuthRequired_andSonarNoAnalysis_areReportedHonestly() {
        mockServer.createContext("/job/StudentManagement-CI-CD/api/json", exchange -> respond(exchange, 403, "{}"));
        mockServer.createContext("/api/components/show", exchange -> respond(exchange, 200, """
                { "component": { "key": "student-management-devops", "name": "student-management-devops" } }
                """));
        mockServer.createContext("/api/qualitygates/project_status", exchange -> respond(exchange, 200, """
                { "projectStatus": { "status": "NONE" } }
                """));
        mockServer.createContext("/api/measures/component", exchange -> respond(exchange, 200, """
                { "component": { "measures": [] } }
                """));
        mockServer.start();

        DevOpsStatusService service = new DevOpsStatusService(
                dataSource, studentRepository, new SimpleMeterRegistry(), new ObjectMapper(),
                true, false, "Student Management System", "1.0.0",
                baseUrl, "StudentManagement-CI-CD", "", "",
                baseUrl, "student-management-devops", "sonar-secret",
                "http://127.0.0.1:1", ""
        );

        DevOpsOverviewResponse overview = service.getOverview();
        assertEquals("AUTH_REQUIRED", overview.services().get("jenkins").status());
        assertEquals("NO_ANALYSIS", overview.services().get("sonarqube").status());
        assertEquals("NOT_CONNECTED", overview.services().get("prometheus").status());
        assertNotNull(overview.database());
    }

    @Test
    void localOnlyMode_reportsLocalOnlyForPrivateDevOpsServices() {
        DevOpsStatusService service = new DevOpsStatusService(
                dataSource, studentRepository, new SimpleMeterRegistry(), new ObjectMapper(),
                true, true, "Student Management System", "1.0.0",
                "http://localhost:8084", "StudentManagement-CI-CD", "", "",
                "http://localhost:9000", "Student-Management-DevOps", "",
                "http://localhost:9090", "http://localhost:3000"
        );

        DevOpsOverviewResponse overview = service.getOverview();
        assertEquals("LOCAL_ONLY", overview.services().get("jenkins").status());
        assertEquals("LOCAL_ONLY", overview.services().get("sonarqube").status());
        assertEquals("LOCAL_ONLY", overview.services().get("prometheus").status());
        assertEquals("LOCAL_ONLY", overview.services().get("grafana").status());
    }

    private static void respond(com.sun.net.httpserver.HttpExchange exchange, int status, String body)
            throws java.io.IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }
}
