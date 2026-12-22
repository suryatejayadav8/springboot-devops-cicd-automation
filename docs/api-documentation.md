# REST API Documentation

Base URL: `http://localhost:8086` (Docker Compose) or `http://localhost:8087` (Jenkins CI)

## 1. Student Endpoints

### Create Student
`POST /api/students`

**Request Body (`StudentRequest`):**
```json
{
  "name": "Bommena Suryateja",
  "email": "suryateja@example.com",
  "course": "DevOps & Cloud",
  "age": 22,
  "phone": "9876501234"
}
```

**Responses:**
- `201 Created`: Returns `StudentResponse` with generated `id`.
- `400 Bad Request`: Validation failure (missing fields, invalid email, age < 1, length exceeded).
- `409 Conflict`: Email already exists.

### List or Search Students
`GET /api/students`  
`GET /api/students?name=suryateja`  
`GET /api/students/search?name=suryateja`

**Responses:**
- `200 OK`: Returns JSON array of `StudentResponse`.

### Get Student by ID
`GET /api/students/{id}`

**Responses:**
- `200 OK`: Returns `StudentResponse`.
- `404 Not Found`: Student ID does not exist.

### Update Student
`PUT /api/students/{id}`

**Request Body (`StudentRequest`):** Same schema as Create Student.

**Responses:**
- `200 OK`: Returns updated `StudentResponse`.
- `400 Bad Request`: Validation failure.
- `404 Not Found`: Student ID does not exist.
- `409 Conflict`: Email already belongs to a different student.

### Delete Student
`DELETE /api/students/{id}`

**Responses:**
- `204 No Content`: Student deleted.
- `404 Not Found`: Student ID does not exist.

---

## 2. DevOps & Observability Endpoints

### Live DevOps Overview & Monitoring Endpoints
- `GET /api/devops/overview` — Combined application, MySQL, Micrometer metrics, and DevOps tool status
- `GET /api/monitoring/health` — Application and database health status
- `GET /api/monitoring/metrics` — Live JVM memory, CPU, uptime, HTTP request/error counts, and latency
- `GET /api/monitoring/database` — Verified MySQL JDBC connection and version details
- `GET /api/monitoring/services` — Status of Jenkins, SonarQube, Prometheus, and Grafana
- `GET /api/monitoring/jenkins` — Live Jenkins job status (`StudentManagement-CI-CD`)
- `GET /api/monitoring/sonarqube` — Live SonarQube project quality gate and metrics (`Student-Management-DevOps`)

### Actuator Health & Prometheus Scrape
- `GET /actuator/health` — Returns `{"status":"UP","components":{"db":{"status":"UP",...},...}}`
- `GET /actuator/info` — Application metadata
- `GET /actuator/metrics` — Micrometer metric names
- `GET /actuator/prometheus` — Prometheus exposition format metrics
