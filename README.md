# Student Management System – DevOps Portfolio

Developed by **Bommena Suryateja** — an end-to-end **DevOps Portfolio Project** showcasing a full-stack **Spring Boot** REST API, **MySQL 8.4** persistence, **React + Vite** dashboard, **Docker** containerization, **Jenkins** CI/CD automation, **SonarQube** static code analysis, and **Prometheus + Grafana** observability running locally.

## Developer & Project Profile

- **Developer:** Bommena Suryateja
- **Project:** Student Management System
- **Category:** DevOps Portfolio Project
- **Backend:** Spring Boot 4.0.10 (Java 21)
- **Database:** MySQL 8.4
- **API:** REST API (`/api/students`, `/api/devops/overview`, `/actuator/*`)
- **CI/CD:** Jenkins (`StudentManagement-CI-CD`)
- **Code Quality:** SonarQube (`Student-Management-DevOps`)
- **Containerization:** Docker & Docker Compose
- **Source Control:** GitHub (`https://github.com/suryatejayadav8/springboot-devops-cicd-automation`)

## Features

- Full Student Management CRUD (`GET`, `POST`, `PUT`, `DELETE`), search by ID and name, client + server Jakarta validation, duplicate email protection (`409 Conflict`), and global exception handling.
- CORS-enabled `/api/**` and `/actuator/**` endpoints supporting Vite dev (`5173`), Docker Compose Nginx (`3001`), and Jenkins CI Nginx (`3002`) without `403` errors.
- Live DevOps Telemetry Dashboard with real-time JVM memory, CPU, HTTP latency charts (Recharts), verified MySQL connection status, and authenticated Jenkins & SonarQube integration status.
- 25 JUnit 5, Mockito, WebMvc, and H2 integration tests.

## Architecture

```
[ Developer: Bommena Suryateja ] ──git push──► [ GitHub: springboot-devops-cicd-automation ]
                                                         │ (Webhook / Poll SCM)
                                                         ▼
                                            [ Jenkins: StudentManagement-CI-CD ]
                                              1. Checkout ──► 2. Maven Build ──► 3. Unit & Integration Tests
                                              4. SonarQube Scan (Student-Management-DevOps) ──► 5. Quality Gate
                                              6. Docker Build ──► 7. CI Deploy (8087 / 3002) ──► 8. Health Check
                                                         │
        ┌────────────────────────────────────────────────┼────────────────────────────────────────────────┐
        ▼                                                ▼                                                ▼
[ React + Nginx UI ] ────────────────────────► [ Spring Boot API ] ────────────────────────► [ MySQL 8.4 ]
  (Port 3001 / 5173)                               (Port 8086)                           (student-management-mysql)
                                                         │
                                                         ▼ (/actuator/prometheus)
                                                [ Prometheus (9090) ] ─────────────────────► [ Grafana (3000) ]
```

See [docs/architecture.md](docs/architecture.md) for full details.

## Project Folder Structure

```text
student-management-devops/
├── src/                        # Spring Boot backend + unit & integration tests
├── frontend/                   # React + Vite portfolio & Student CRUD UI
│   ├── src/
│   ├── Dockerfile
│   ├── Dockerfile.ci
│   ├── nginx.conf
│   └── nginx.ci.conf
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
├── screenshots/
│   └── live-devops-dashboard.png
├── Dockerfile                  # Multi-stage Java 21 backend container
├── docker-compose.yml          # Full stack orchestration
├── Jenkinsfile                 # 8-stage declarative CI/CD pipeline
├── .env.example                # Safe environment variable template
├── pom.xml
└── README.md
```

## Database Configuration (MySQL 8.4)

1. Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Set `DB_USERNAME`, `DB_PASSWORD`, and `GRAFANA_ADMIN_PASSWORD` in `.env` (never commit `.env`).
3. Ensure `student-management-mysql` (`mysql:8.4`) is running on `student-management-network` and mapped to host port `3307`.

## Backend Setup & Testing

```powershell
# Compile and run all 25 unit & integration tests (H2 in-memory DB)
.\mvnw.cmd clean verify

# Run Spring Boot locally on port 8086
.\mvnw.cmd spring-boot:run
```

## Frontend Setup

```powershell
cd frontend
npm install
npm run dev       # Development server on http://localhost:5173
npm run build     # Production build in frontend/dist/
```

## Docker Compose Setup

```powershell
# Build and start backend (8086), frontend (3001), Prometheus (9090), and Grafana (3000)
docker compose up -d --build

# Check service status
docker compose ps

# Stop services without deleting MySQL data
docker compose down
```

## Jenkins CI/CD & SonarQube Integration

- **Jenkins Job:** `StudentManagement-CI-CD` (isolated from `PeopleDesk-CI-CD`)
- **SonarQube Project Key:** `Student-Management-DevOps`
- **Pipeline Stages:** Checkout -> Maven Build -> Unit & Integration Tests -> SonarQube Analysis -> Quality Gate -> Docker Image Build -> Deployment (`8087` / `3002`) -> Health Verification.
- See [docs/pipeline-guide.md](docs/pipeline-guide.md) for complete setup instructions.

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/students` | List all students (optional `?name=` filter) |
| `GET` | `/api/students/search?name=...` | Search students by name |
| `GET` | `/api/students/{id}` | Get student by ID |
| `POST` | `/api/students` | Create a new student |
| `PUT` | `/api/students/{id}` | Update existing student |
| `DELETE` | `/api/students/{id}` | Delete student |
| `GET` | `/api/devops/overview` | Live DB, Micrometer, and DevOps tool status |
| `GET` | `/actuator/health` | Spring Boot Actuator health check |
| `GET` | `/actuator/prometheus` | Prometheus metrics endpoint |

See [docs/api-documentation.md](docs/api-documentation.md) for request/response examples.

## Screenshots

![Live DevOps Telemetry & Service Dashboard](screenshots/live-devops-dashboard.png)

## Contact & Source Control

- **Developer:** Bommena Suryateja
- **Email:** [suryatejayadav8888@gmail.com](mailto:suryatejayadav8888@gmail.com)
- **LinkedIn:** https://www.linkedin.com/in/surya-teja-yadav/
- **GitHub:** https://github.com/suryatejayadav8
- **Project Repository:** https://github.com/suryatejayadav8/springboot-devops-cicd-automation
