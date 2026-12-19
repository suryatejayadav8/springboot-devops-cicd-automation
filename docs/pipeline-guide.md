# Jenkins & SonarQube Pipeline Guide

## Isolation Principle

This pipeline runs under its own Jenkins job (`StudentManagement-CI-CD`) and its own SonarQube project (`student-management-devops`). Do **not** modify `PeopleDesk-CI-CD` or reuse its credentials.

## 1. SonarQube Setup (`http://localhost:9000`)

1. Sign in to SonarQube (`http://localhost:9000`).
2. Click **Create Project** -> **Manually**:
   - **Project display name:** `student-management-devops`
   - **Project key:** `student-management-devops`
   - **Main branch name:** `main`
3. Generate a **Project Analysis Token** (or User Token) dedicated to this project and configure `StudentManagementSonarQube` in Jenkins.
4. Configure a SonarQube webhook (Administration -> Configuration -> Webhooks -> Create):
   - **Name:** `Jenkins-StudentManagement`
   - **URL:** `http://jenkins:8080/sonarqube-webhook/` (or `http://host.docker.internal:8084/sonarqube-webhook/`)

## 2. Jenkins Credentials Setup (`http://localhost:8084`)

Create credentials under **Manage Jenkins -> Credentials -> System -> Global credentials**:

1. **SonarQube Token** (`student-management-sonar-token`, configured for `StudentManagementSonarQube` server entry in Manage Jenkins -> System)
2. **MySQL Runtime Credentials**
   - **Kind:** `Username with password`
   - **ID:** `student-management-db-creds`
   - **Username:** `student_user`
   - **Password:** Your local MySQL password for `student_management_db`

## 3. Create Jenkins Pipeline Job

1. Click **New Item** in Jenkins.
2. Name: `StudentManagement-CI-CD`
3. Type: **Pipeline** -> **OK**.
4. Under **Build Triggers**:
   - Enable **GitHub hook trigger for GITScm polling** (for GitHub webhooks)
   - Enable **Poll SCM** with schedule `H/5 * * * *` (local fallback when localhost is not publicly reachable by GitHub)
5. Under **Pipeline**:
   - **Definition:** `Pipeline script from SCM`
   - **SCM:** `Git`
   - **Repository URL:** `https://github.com/suryatejayadav8/springboot-devops-cicd-automation.git`
   - **Branch Specifier:** `*/main`
   - **Script Path:** `Jenkinsfile`
6. Save and click **Build Now**.

## 4. Pipeline Stages Summary

1. **Checkout:** Clones repository from GitHub.
2. **Maven Build:** Runs `./mvnw clean package -DskipTests -B`.
3. **Unit & Integration Tests:** Runs `./mvnw test -B` and archives JUnit XML reports; aborts pipeline if any test fails.
4. **SonarQube Analysis:** Executes `./mvnw sonar:sonar` via `StudentManagementSonarQube`.
5. **Quality Gate:** Calls `waitForQualityGate abortPipeline: true`.
6. **Docker Image Build:** Builds `student-management-ci-backend:${BUILD_NUMBER}` and `student-management-ci-frontend:${BUILD_NUMBER}`.
7. **Deployment:** Deploys both CI containers (`8087` / `3002`) onto `student-management-network` using `student-management-db-creds`.
8. **Health Verification:** Polls `http://host.docker.internal:8087/actuator/health` and `http://host.docker.internal:3002/`.
