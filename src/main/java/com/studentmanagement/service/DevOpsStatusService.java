package com.studentmanagement.service;

import com.studentmanagement.dto.DevOpsOverviewResponse;
import com.studentmanagement.dto.DevOpsOverviewResponse.ApplicationStatus;
import com.studentmanagement.dto.DevOpsOverviewResponse.DatabaseStatus;
import com.studentmanagement.dto.DevOpsOverviewResponse.RuntimeMetrics;
import com.studentmanagement.dto.DevOpsOverviewResponse.ServiceStatus;
import com.studentmanagement.repository.StudentRepository;
import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import javax.sql.DataSource;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Service
public class DevOpsStatusService {

    private static final double BYTES_PER_MB = 1024.0 * 1024.0;
    private static final Duration HTTP_TIMEOUT = Duration.ofSeconds(2);

    private final DataSource dataSource;
    private final StudentRepository studentRepository;
    private final MeterRegistry meterRegistry;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    private final boolean externalChecksEnabled;
    private final String appName;
    private final String appVersion;
    private final String jenkinsUrl;
    private final String jenkinsJob;
    private final String jenkinsUser;
    private final String jenkinsToken;
    private final String sonarUrl;
    private final String sonarProjectKey;
    private final String sonarToken;
    private final String prometheusUrl;
    private final String grafanaUrl;

    public DevOpsStatusService(
            DataSource dataSource,
            StudentRepository studentRepository,
            MeterRegistry meterRegistry,
            ObjectMapper objectMapper,
            @Value("${devops.external-checks.enabled:true}") boolean externalChecksEnabled,
            @Value("${info.app.name:Student Management System}") String appName,
            @Value("${info.app.version:1.0.0}") String appVersion,
            @Value("${devops.jenkins.url:http://localhost:8084}") String jenkinsUrl,
            @Value("${devops.jenkins.job:StudentManagement-CI-CD}") String jenkinsJob,
            @Value("${devops.jenkins.user:}") String jenkinsUser,
            @Value("${devops.jenkins.token:}") String jenkinsToken,
            @Value("${devops.sonar.url:http://localhost:9000}") String sonarUrl,
            @Value("${devops.sonar.project-key:student-management-devops}") String sonarProjectKey,
            @Value("${devops.sonar.token:}") String sonarToken,
            @Value("${devops.prometheus.url:http://localhost:9090}") String prometheusUrl,
            @Value("${devops.grafana.url:http://localhost:3000}") String grafanaUrl) {
        this.dataSource = dataSource;
        this.studentRepository = studentRepository;
        this.meterRegistry = meterRegistry;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder().connectTimeout(HTTP_TIMEOUT).build();
        this.externalChecksEnabled = externalChecksEnabled;
        this.appName = appName;
        this.appVersion = appVersion;
        this.jenkinsUrl = trimTrailingSlash(jenkinsUrl);
        this.jenkinsJob = jenkinsJob;
        this.jenkinsUser = jenkinsUser;
        this.jenkinsToken = jenkinsToken;
        this.sonarUrl = trimTrailingSlash(sonarUrl);
        this.sonarProjectKey = sonarProjectKey;
        this.sonarToken = sonarToken;
        this.prometheusUrl = trimTrailingSlash(prometheusUrl);
        this.grafanaUrl = trimTrailingSlash(grafanaUrl);
    }

    public DevOpsOverviewResponse getOverview() {
        DatabaseStatus databaseStatus = checkDatabase();
        long totalStudents = "UP".equals(databaseStatus.status()) ? safeStudentCount() : 0L;
        ApplicationStatus appStatus = new ApplicationStatus("UP", appName, appVersion, totalStudents);
        RuntimeMetrics runtimeMetrics = collectRuntimeMetrics();

        Map<String, ServiceStatus> services = new LinkedHashMap<>();
        services.put("jenkins", checkJenkins());
        services.put("sonarqube", checkSonarQube());
        services.put("prometheus", checkPrometheus());
        services.put("grafana", checkGrafana());

        return new DevOpsOverviewResponse(
                Instant.now(),
                appStatus,
                databaseStatus,
                runtimeMetrics,
                services
        );
    }

    private DatabaseStatus checkDatabase() {
        try (Connection connection = dataSource.getConnection()) {
            boolean valid = connection.isValid(2);
            DatabaseMetaData meta = connection.getMetaData();
            if (valid) {
                return new DatabaseStatus(
                        "UP",
                        meta.getDatabaseProductName(),
                        meta.getDatabaseProductVersion(),
                        "Verified live JDBC connection"
                );
            }
            return new DatabaseStatus("DOWN", meta.getDatabaseProductName(), "", "Connection validation failed");
        } catch (Exception ex) {
            return new DatabaseStatus("DOWN", "Unknown", "", "Database connection unavailable: " + ex.getMessage());
        }
    }

    private long safeStudentCount() {
        try {
            return studentRepository.count();
        } catch (Exception ex) {
            return 0L;
        }
    }

    private RuntimeMetrics collectRuntimeMetrics() {
        double uptime = readGauge("process.uptime");
        double cpuFraction = readGauge("process.cpu.usage");
        double cpuPercent = cpuFraction >= 0 ? round2(cpuFraction * 100.0) : 0.0;
        double memUsedBytes = sumGauges("jvm.memory.used");
        double memMaxBytes = sumGauges("jvm.memory.max");

        long totalRequests = 0L;
        double totalDurationMs = 0.0;
        Collection<Timer> timers = meterRegistry.find("http.server.requests").timers();
        for (Timer timer : timers) {
            totalRequests += timer.count();
            totalDurationMs += timer.totalTime(TimeUnit.MILLISECONDS);
        }
        double avgResponseMs = totalRequests > 0 ? round2(totalDurationMs / totalRequests) : 0.0;

        return new RuntimeMetrics(
                round2(uptime),
                cpuPercent,
                round2(memUsedBytes / BYTES_PER_MB),
                round2(memMaxBytes / BYTES_PER_MB),
                totalRequests,
                avgResponseMs
        );
    }

    private double readGauge(String name) {
        Gauge gauge = meterRegistry.find(name).gauge();
        if (gauge == null) {
            return 0.0;
        }
        double value = gauge.value();
        return Double.isNaN(value) || Double.isInfinite(value) || value < 0 ? 0.0 : value;
    }

    private double sumGauges(String name) {
        double total = 0.0;
        for (Gauge gauge : meterRegistry.find(name).gauges()) {
            double value = gauge.value();
            if (!Double.isNaN(value) && !Double.isInfinite(value) && value > 0) {
                total += value;
            }
        }
        return total;
    }

    private ServiceStatus checkJenkins() {
        if (!externalChecksEnabled || jenkinsUrl.isBlank()) {
            return notConfigured("Jenkins", jenkinsUrl, "External integration checks disabled or URL not set");
        }
        try {
            String jobPath = "/job/" + URLEncoder.encode(jenkinsJob, StandardCharsets.UTF_8).replace("+", "%20")
                    + "/api/json?tree=name,color,lastBuild[number,result,timestamp,url],lastSuccessfulBuild[number,timestamp],lastFailedBuild[number,timestamp]";
            HttpRequest.Builder reqBuilder = HttpRequest.newBuilder()
                    .uri(URI.create(jenkinsUrl + jobPath))
                    .timeout(HTTP_TIMEOUT)
                    .GET();
            if (!jenkinsUser.isBlank() && !jenkinsToken.isBlank()) {
                String auth = Base64.getEncoder().encodeToString(
                        (jenkinsUser + ":" + jenkinsToken).getBytes(StandardCharsets.UTF_8));
                reqBuilder.header("Authorization", "Basic " + auth);
            }

            HttpResponse<String> response = httpClient.send(reqBuilder.build(), HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 200) {
                JsonNode root = objectMapper.readTree(response.body());
                Map<String, Object> details = new LinkedHashMap<>();
                details.put("jobName", root.path("name").asString(jenkinsJob));
                details.put("color", root.path("color").asString("unknown"));
                details.put("lastBuildNumber", root.path("lastBuild").path("number").asInt(0));
                details.put("lastBuildResult", root.path("lastBuild").path("result").asString("IN_PROGRESS"));
                details.put("lastSuccessfulBuild", root.path("lastSuccessfulBuild").path("number").asInt(0));
                details.put("lastFailedBuild", root.path("lastFailedBuild").path("number").asInt(0));
                return new ServiceStatus("Jenkins", "CONNECTED", true, jenkinsUrl,
                        "Connected to job " + jenkinsJob, details);
            }
            if (response.statusCode() == 401 || response.statusCode() == 403) {
                return new ServiceStatus("Jenkins", "AUTH_REQUIRED", true, jenkinsUrl,
                        "Jenkins reachable; set DEVOPS_JENKINS_USER and DEVOPS_JENKINS_TOKEN to read job builds",
                        Map.of("jobName", jenkinsJob, "httpStatus", response.statusCode()));
            }
            if (response.statusCode() == 404) {
                return new ServiceStatus("Jenkins", "JOB_NOT_FOUND", true, jenkinsUrl,
                        "Jenkins reachable, but job '" + jenkinsJob + "' is not created yet",
                        Map.of("jobName", jenkinsJob, "httpStatus", 404));
            }
            return new ServiceStatus("Jenkins", "UNAVAILABLE", true, jenkinsUrl,
                    "Unexpected HTTP status " + response.statusCode(),
                    Map.of("httpStatus", response.statusCode()));
        } catch (Exception ex) {
            return new ServiceStatus("Jenkins", "NOT_CONNECTED", true, jenkinsUrl,
                    "Jenkins service not reachable at " + jenkinsUrl, Map.of());
        }
    }

    private ServiceStatus checkSonarQube() {
        if (!externalChecksEnabled || sonarUrl.isBlank()) {
            return notConfigured("SonarQube", sonarUrl, "External integration checks disabled or URL not set");
        }
        try {
            String encodedKey = URLEncoder.encode(sonarProjectKey, StandardCharsets.UTF_8);
            HttpResponse<String> qgResponse = sendSonarGet(
                    sonarUrl + "/api/qualitygates/project_status?projectKey=" + encodedKey);

            if (qgResponse.statusCode() == 200) {
                JsonNode qgRoot = objectMapper.readTree(qgResponse.body());
                String gateStatus = qgRoot.path("projectStatus").path("status").asString("NONE");

                Map<String, Object> details = new LinkedHashMap<>();
                details.put("projectKey", sonarProjectKey);
                details.put("qualityGate", gateStatus);

                HttpResponse<String> measuresResp = sendSonarGet(
                        sonarUrl + "/api/measures/component?component=" + encodedKey
                                + "&metricKeys=bugs,vulnerabilities,code_smells,coverage");
                if (measuresResp.statusCode() == 200) {
                    JsonNode measures = objectMapper.readTree(measuresResp.body())
                            .path("component").path("measures");
                    for (JsonNode m : measures) {
                        details.put(m.path("metric").asString(), m.path("value").asString());
                    }
                }
                return new ServiceStatus("SonarQube", "CONNECTED", true, sonarUrl,
                        "Quality Gate: " + gateStatus, details);
            }
            if (qgResponse.statusCode() == 401 || qgResponse.statusCode() == 403) {
                return new ServiceStatus("SonarQube", "AUTH_REQUIRED", true, sonarUrl,
                        "SonarQube reachable; set DEVOPS_SONAR_TOKEN to read project quality gate",
                        Map.of("projectKey", sonarProjectKey, "httpStatus", qgResponse.statusCode()));
            }
            if (qgResponse.statusCode() == 404) {
                return new ServiceStatus("SonarQube", "NOT_ANALYZED", true, sonarUrl,
                        "SonarQube reachable, project '" + sonarProjectKey + "' has not been analyzed yet",
                        Map.of("projectKey", sonarProjectKey, "httpStatus", 404));
            }
            return new ServiceStatus("SonarQube", "UNAVAILABLE", true, sonarUrl,
                    "Unexpected HTTP status " + qgResponse.statusCode(),
                    Map.of("httpStatus", qgResponse.statusCode()));
        } catch (Exception ex) {
            return new ServiceStatus("SonarQube", "NOT_CONNECTED", true, sonarUrl,
                    "SonarQube service not reachable at " + sonarUrl, Map.of());
        }
    }

    private HttpResponse<String> sendSonarGet(String uri) throws Exception {
        HttpRequest.Builder reqBuilder = HttpRequest.newBuilder()
                .uri(URI.create(uri))
                .timeout(HTTP_TIMEOUT)
                .GET();
        if (!sonarToken.isBlank()) {
            String auth = Base64.getEncoder().encodeToString(
                    (sonarToken + ":").getBytes(StandardCharsets.UTF_8));
            reqBuilder.header("Authorization", "Basic " + auth);
        }
        return httpClient.send(reqBuilder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private ServiceStatus checkPrometheus() {
        if (!externalChecksEnabled || prometheusUrl.isBlank()) {
            return notConfigured("Prometheus", prometheusUrl, "External integration checks disabled or URL not set");
        }
        try {
            HttpRequest readyReq = HttpRequest.newBuilder()
                    .uri(URI.create(prometheusUrl + "/-/ready"))
                    .timeout(HTTP_TIMEOUT)
                    .GET()
                    .build();
            HttpResponse<String> readyResp = httpClient.send(readyReq, HttpResponse.BodyHandlers.ofString());
            if (readyResp.statusCode() == 200) {
                Map<String, Object> details = new LinkedHashMap<>();
                String targetUp = queryPrometheusScalar("up{job=\"student-management-app\"}");
                if (targetUp != null) {
                    details.put("scrapeTargetUp", "1".equals(targetUp));
                }
                return new ServiceStatus("Prometheus", "CONNECTED", true, prometheusUrl,
                        "Prometheus server is ready", details);
            }
            return new ServiceStatus("Prometheus", "UNAVAILABLE", true, prometheusUrl,
                    "Prometheus returned HTTP " + readyResp.statusCode(), Map.of());
        } catch (Exception ex) {
            return new ServiceStatus("Prometheus", "NOT_CONNECTED", true, prometheusUrl,
                    "Prometheus server not reachable at " + prometheusUrl, Map.of());
        }
    }

    private String queryPrometheusScalar(String promQl) {
        try {
            String encoded = URLEncoder.encode(promQl, StandardCharsets.UTF_8);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(prometheusUrl + "/api/v1/query?query=" + encoded))
                    .timeout(HTTP_TIMEOUT)
                    .GET()
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() != 200) {
                return null;
            }
            JsonNode result = objectMapper.readTree(resp.body()).path("data").path("result");
            if (result.isArray() && !result.isEmpty()) {
                return result.get(0).path("value").get(1).asString();
            }
            return null;
        } catch (Exception ex) {
            return null;
        }
    }

    private ServiceStatus checkGrafana() {
        if (!externalChecksEnabled || grafanaUrl.isBlank()) {
            return notConfigured("Grafana", grafanaUrl, "External integration checks disabled or URL not set");
        }
        try {
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(grafanaUrl + "/api/health"))
                    .timeout(HTTP_TIMEOUT)
                    .GET()
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() == 200) {
                JsonNode root = objectMapper.readTree(resp.body());
                Map<String, Object> details = new LinkedHashMap<>();
                details.put("database", root.path("database").asString("ok"));
                details.put("version", root.path("version").asString("unknown"));
                return new ServiceStatus("Grafana", "CONNECTED", true, grafanaUrl,
                        "Grafana health OK", details);
            }
            return new ServiceStatus("Grafana", "UNAVAILABLE", true, grafanaUrl,
                    "Grafana returned HTTP " + resp.statusCode(), Map.of());
        } catch (Exception ex) {
            return new ServiceStatus("Grafana", "NOT_CONNECTED", true, grafanaUrl,
                    "Grafana server not reachable at " + grafanaUrl, Map.of());
        }
    }

    private ServiceStatus notConfigured(String name, String url, String message) {
        return new ServiceStatus(name, "NOT_CONFIGURED", false, url, message, Map.of());
    }

    private static String trimTrailingSlash(String value) {
        if (value == null) {
            return "";
        }
        String trimmed = value.trim();
        while (trimmed.endsWith("/")) {
            trimmed = trimmed.substring(0, trimmed.length() - 1);
        }
        return trimmed;
    }

    private static double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
