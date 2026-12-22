package com.studentmanagement.controller;

import com.studentmanagement.dto.DevOpsOverviewResponse.ApplicationStatus;
import com.studentmanagement.dto.DevOpsOverviewResponse.DatabaseStatus;
import com.studentmanagement.dto.DevOpsOverviewResponse.RuntimeMetrics;
import com.studentmanagement.dto.DevOpsOverviewResponse.ServiceStatus;
import com.studentmanagement.service.DevOpsStatusService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/monitoring")
public class MonitoringController {

    private final DevOpsStatusService devOpsStatusService;

    public MonitoringController(DevOpsStatusService devOpsStatusService) {
        this.devOpsStatusService = devOpsStatusService;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> getHealth() {
        ApplicationStatus app = devOpsStatusService.getApplicationStatus();
        DatabaseStatus db = devOpsStatusService.getDatabaseStatus();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", Instant.now());
        body.put("status", app.status());
        body.put("application", app);
        body.put("database", db);
        return ResponseEntity.ok(body);
    }

    @GetMapping("/metrics")
    public ResponseEntity<RuntimeMetrics> getMetrics() {
        return ResponseEntity.ok(devOpsStatusService.getRuntimeMetrics());
    }

    @GetMapping("/database")
    public ResponseEntity<DatabaseStatus> getDatabase() {
        return ResponseEntity.ok(devOpsStatusService.getDatabaseStatus());
    }

    @GetMapping("/services")
    public ResponseEntity<Map<String, ServiceStatus>> getServices() {
        return ResponseEntity.ok(devOpsStatusService.getAllServicesStatus());
    }

    @GetMapping("/jenkins")
    public ResponseEntity<ServiceStatus> getJenkins() {
        return ResponseEntity.ok(devOpsStatusService.getJenkinsStatus());
    }

    @GetMapping("/sonarqube")
    public ResponseEntity<ServiceStatus> getSonarQube() {
        return ResponseEntity.ok(devOpsStatusService.getSonarQubeStatus());
    }
}
