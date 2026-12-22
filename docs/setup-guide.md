# Setup & Run Guide

## Prerequisites

- **Java:** JDK 21+ (project compiles with `--release 21`)
- **Node.js:** v20+ and npm (verified on Node v26.13.1 / npm 11.20.0)
- **Docker & Docker Compose:** Docker Desktop with Linux containers enabled
- **Git:** Git 2.40+

## 1. Environment Variables

Copy `.env.example` to `.env` in the project root and set your local passwords and optional tokens:

```powershell
Copy-Item .env.example .env
```

Never commit `.env` to Git (`.gitignore` excludes `.env` and `.env.*`).

## 2. Verify Existing MySQL Container

Confirm `student-management-mysql` and `student-management-network` are running:

```powershell
docker ps --filter "name=student-management-mysql"
docker network ls --filter "name=student-management-network"
```

If running on a brand-new machine where `student-management-mysql` does not yet exist:

```powershell
docker network create student-management-network
docker compose --profile standalone-db up -d mysql
```

## 3. Run Backend Locally (Maven)

```powershell
# Run full unit & integration test suite (H2 in-memory DB)
.\mvnw.cmd clean verify

# Start Spring Boot API on port 8086 (connects to MySQL on localhost:3307)
.\mvnw.cmd spring-boot:run
```

Verify health:

```powershell
Invoke-RestMethod http://localhost:8086/actuator/health
```

## 4. Run Frontend Locally (Vite Dev Server)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/actuator` requests to `http://localhost:8086` (both `npm run dev` and `npm run preview`).

## 5. Run Full Stack with Docker Compose

> **Note:** If you already have Spring Boot running directly on port `8086` on Windows, stop that local process first before starting Docker Compose.

Start backend, frontend, Prometheus, and Grafana:

```powershell
docker compose up -d --build
```

Check running containers:

```powershell
docker compose ps
```

Stop Compose services without deleting MySQL data:

```powershell
docker compose down
```
