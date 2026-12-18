# Automated CI/CD Pipeline for Java Spring Boot Application

A complete, locally runnable end-to-end DevOps and Full-Stack portfolio project built with **Java 21**, **Spring Boot 4.0.10**, **MySQL 8.4**, **React + Vite**, **Docker**, **Jenkins**, **SonarQube**, **Prometheus**, and **Grafana**.

## Objectives

- Build a clean, DTO-layered RESTful **Student Management System** with validation, global exception handling, and MySQL persistence.
- Automate build, unit/integration testing, static code analysis, container packaging, deployment, and health checks using **Jenkins** and **SonarQube**.
- Provide real-time observability with **Spring Boot Actuator**, **Prometheus**, and **Grafana**.
- Showcase the system through a dark-themed **React DevOps Portfolio & Live Telemetry Dashboard** that displays genuine runtime status without fabricated metrics.

## Architecture Diagram

```
[ GitHub Push / Poll SCM ]
            │
            ▼
[ Jenkins Pipeline: StudentManagement-CI-CD ]
  1. Checkout ──► 2. Maven Build ──► 3. JUnit 5 & Mockito (22 Tests)
  4. SonarQube Scan (student-management-devops) ──► 5. Quality Gate
  6. Docker Build (Backend + Frontend) ──► 7. Deploy ──► 8. Health Check
            │
            ▼
[ React + Nginx (3001) ] ──► [ Spring Boot API (8085) ] ──► [ MySQL 8.4 (3307) ]
                                       │
                                       ▼ (/actuator/prometheus)
                             [ Prometheus (9090) ] ──► [ Grafana (3000) ]
```

See [docs/architecture.md](docs/architecture.md) for full details.

## Technology Stack

- **Backend:** Java 21, Spring Boot 4.0.10, Spring Web MVC, Spring Data JPA, Spring Validation, Spring Boot Actuator, Micrometer Prometheus, MySQL 8.4, H2 (test), Maven, JUnit 5, Mockito
- **Frontend:** React 19, Vite, JavaScript, Recharts, Lucide React, CSS3, Nginx
- **DevOps & Monitoring:** Docker, Docker Compose, Jenkins, SonarQube Community Build, Prometheus, Grafana, Git & GitHub

## Project Structure

```text
student-management-devops/
├── src/                        # Spring Boot backend + unit & integration tests
├── frontend/                   # React + Vite portfolio & Student CRUD UI
│   ├── src/
│   ├── Dockerfile
│   └── nginx.conf
├── docker/
│   ├── prometheus.yml          # Prometheus scrape config
│   └── grafana/                # Provisioned datasource & observability dashboard JSON
├── jenkins/
│   └── plugins.txt             # Required Jenkins plugin list
├── docs/
│   ├── architecture.md
│   ├── setup-guide.md
│   ├── pipeline-guide.md
│   └── api-documentation.md
├── Dockerfile                  # Multi-stage Java 21 backend container
├── docker-compose.yml          # Full stack orchestration
├── Jenkinsfile                 # 8-stage declarative CI/CD pipeline
├── .env.example                # Safe environment variable template
├── pom.xml
└── README.md
```

## Quick Start

### Prerequisites
- Java 21+, Node.js 20+, Docker & Docker Compose, Git.

### 1. Configure Environment
```powershell
Copy-Item .env.example .env
# Edit .env with your local DB_PASSWORD and GRAFANA_ADMIN_PASSWORD
```

### 2. Run Backend Tests & API
```powershell
.\mvnw.cmd clean verify
.\mvnw.cmd spring-boot:run
```

### 3. Run Frontend Dev Server
```powershell
cd frontend
npm install
npm run dev
```

### 4. Run via Docker Compose
```powershell
docker compose up -d --build
```
- **Portfolio & Student UI:** `http://localhost:3001` (or `http://localhost:5173` in Vite dev mode)
- **Spring Boot API & Health:** `http://localhost:8085/actuator/health`
- **Prometheus:** `http://localhost:9090`
- **Grafana:** `http://localhost:3000` (auto-provisioned *Student Management Spring Boot Observability* dashboard)
- **Jenkins:** `http://localhost:8084`
- **SonarQube:** `http://localhost:9000`

To stop Compose services cleanly without removing MySQL data:
```powershell
docker compose down
```

## Documentation

- [Architecture Overview](docs/architecture.md)
- [Local & Docker Setup Guide](docs/setup-guide.md)
- [Jenkins & SonarQube Pipeline Guide](docs/pipeline-guide.md)
- [REST API Documentation](docs/api-documentation.md)

## Screenshots

![Live DevOps Telemetry & Service Dashboard](screenshots/live-devops-dashboard.png)

## Troubleshooting

- **Port `8085` already in use:** Stop the local `mvnw spring-boot:run` process before starting the Dockerized backend, or set `BACKEND_PORT=8086` in `.env`.
- **Dashboard shows `AUTH_REQUIRED` for Jenkins/SonarQube:** Set `DEVOPS_JENKINS_USER` + `DEVOPS_JENKINS_TOKEN` or `DEVOPS_SONAR_TOKEN` locally in your environment / `.env`. Never commit tokens to Git.
- **Prometheus target `DOWN`:** Ensure the backend container or host app is running on port `8085` and `/actuator/prometheus` returns HTTP 200.

## Future Enhancements

- Role-based authentication (Spring Security + JWT)
- Pagination and sorting for large student datasets
- Trivy container vulnerability scanning stage in `Jenkinsfile`

## Author

- **Name:** `[Your Name]`
- **Role:** `[Fresher DevOps & Java Full-Stack Developer]`
- **Email:** `[your.email@example.com]`
- **GitHub:** `[https://github.com/your-username/springboot-devops-cicd-automation]`
