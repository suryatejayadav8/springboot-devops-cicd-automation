# System Architecture

## Overview

The **Student Management DevOps CI/CD** platform is a locally hosted, multi-container full-stack system designed to automate build, test, static code analysis, container packaging, deployment, and runtime observability.

```
[ Developer ] ──git push──► [ GitHub: springboot-devops-cicd-automation ]
                                      │
                        (Webhook / Poll SCM)
                                      ▼
                     [ Jenkins: StudentManagement-CI-CD ]
                       ├── Stage 1: Checkout
                       ├── Stage 2: Maven Build (Java 21)
                       ├── Stage 3: JUnit 5 & Mockito Tests
                       ├── Stage 4: SonarQube Scan (Student-Management-DevOps)
                       ├── Stage 5: Quality Gate Check
                       ├── Stage 6: Docker Image Build (Backend + Frontend)
                       ├── Stage 7: Deploy CI Containers (8087 / 3002)
                       └── Stage 8: Actuator Health Check (/actuator/health)
                                      │
        ┌─────────────────────────────┼─────────────────────────────┐
        ▼                             ▼                             ▼
[ React + Nginx UI ] ──────► [ Spring Boot 4 API ] ──────► [ MySQL 8.4 ]
  (Port 3001 / 5173)             (Port 8086)          (student-management-mysql:3306)
                                      │                       (Host Port 3307)
                                      ▼ (/actuator/prometheus)
                             [ Prometheus (9090) ] ──────► [ Grafana (3000) ]
```

## Component Responsibilities

| Layer | Component | Port | Responsibility |
| :--- | :--- | :--- | :--- |
| Frontend | React 19 + Vite + Recharts + Nginx | `3001` (Docker) / `3002` (CI) / `5173` (Dev) | Portfolio UI, Student CRUD, Live Telemetry Dashboard, API proxy |
| Backend | Spring Boot 4.0.10 (Java 21) | `8086` (Docker) / `8087` (CI) / `8085` (Local) | DTO-based REST API, Jakarta Validation, Global Exception Handling, Actuator/Micrometer |
| Database | MySQL 8.4 (`student-management-mysql`) | `3307` (Host) / `3306` (Network) | Persistent student records in `student_management_db` |
| CI/CD | Jenkins (`StudentManagement-CI-CD`) | `8084` | Automated 8-stage pipeline |
| Code Quality | SonarQube Community (`Student-Management-DevOps`) | `9000` | Static analysis, bugs, vulnerabilities, code smells, Quality Gate |
| Metrics | Prometheus (`prom/prometheus:v3.2.1`) | `9090` | Scrapes `/actuator/prometheus` every 15s |
| Dashboards | Grafana (`grafana/grafana:11.5.2`) | `3000` | Provisioned Spring Boot JVM, CPU, HTTP latency, and health panels |

## Isolation & Resource Boundaries

- **Dedicated Docker Network:** `student-management-network`
- **Dedicated MySQL Volume:** `student-management-mysql-data`
- **Separate CI/CD Job:** `StudentManagement-CI-CD` (isolated from `PeopleDesk-CI-CD`)
- **Separate SonarQube Project Key:** `Student-Management-DevOps`
