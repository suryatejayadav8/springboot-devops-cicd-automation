package com.studentmanagement.controller;

import com.studentmanagement.dto.DevOpsOverviewResponse;
import com.studentmanagement.service.DevOpsStatusService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/devops")
public class DevOpsStatusController {

    private final DevOpsStatusService devOpsStatusService;

    public DevOpsStatusController(DevOpsStatusService devOpsStatusService) {
        this.devOpsStatusService = devOpsStatusService;
    }

    @GetMapping("/overview")
    public ResponseEntity<DevOpsOverviewResponse> getOverview() {
        return ResponseEntity.ok(devOpsStatusService.getOverview());
    }
}
