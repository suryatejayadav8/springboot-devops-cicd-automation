package com.studentmanagement.dto;

import java.time.Instant;
import java.util.Map;

public record DevOpsOverviewResponse(
        Instant timestamp,
        ApplicationStatus application,
        DatabaseStatus database,
        RuntimeMetrics metrics,
        Map<String, ServiceStatus> services
) {
    public record ApplicationStatus(
            String status,
            String name,
            String version,
            long totalStudents
    ) {
    }

    public record DatabaseStatus(
            String status,
            String engine,
            String version,
            String message
    ) {
    }

    public record RuntimeMetrics(
            double uptimeSeconds,
            double cpuUsagePercent,
            double jvmMemoryUsedMb,
            double jvmMemoryMaxMb,
            long httpRequestCount,
            long httpErrorCount,
            double httpAvgResponseMs
    ) {
    }

    public record ServiceStatus(
            String name,
            String status,
            boolean configured,
            String url,
            String message,
            Map<String, Object> details
    ) {
    }
}
