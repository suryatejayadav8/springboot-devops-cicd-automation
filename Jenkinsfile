pipeline {
    agent any

    triggers {
        githubPush()
        pollSCM('H/5 * * * *')
    }

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '15'))
    }

    environment {
        PROJECT_NAME = 'student-management-devops'
        SONAR_PROJECT_KEY = 'Student-Management-DevOps'

        BACKEND_IMAGE = "student-management-ci-backend:${BUILD_NUMBER}"
        FRONTEND_IMAGE = "student-management-ci-frontend:${BUILD_NUMBER}"

        BACKEND_CONTAINER = 'student-management-ci-backend'
        FRONTEND_CONTAINER = 'student-management-ci-frontend'

        DOCKER_NETWORK = 'student-management-network'
    }

    stages {
        stage('1. Checkout') {
            steps {
                checkout scm
            }
        }

        stage('2. Maven Build') {
            steps {
                sh '''
                    chmod +x mvnw
                    ./mvnw clean package -DskipTests -B
                '''
            }
        }

        stage('3. Unit & Integration Tests') {
            steps {
                sh './mvnw test -B'
            }
            post {
                always {
                    junit '**/target/surefire-reports/*.xml'
                }
            }
        }

        stage('4. SonarQube Analysis') {
            steps {
                withSonarQubeEnv('StudentManagementSonarQube') {
                    sh '''
                        ./mvnw org.sonarsource.scanner.maven:sonar-maven-plugin:5.2.0.4988:sonar -B \
                          -Dsonar.projectKey=${SONAR_PROJECT_KEY} \
                          -Dsonar.projectName="${PROJECT_NAME}"
                    '''
                }
            }
        }

        stage('5. Quality Gate') {
            steps {
                timeout(time: 5, unit: 'MINUTES') {
                    waitForQualityGate abortPipeline: true
                }
            }
        }

        stage('6. Docker Image Build') {
            steps {
                sh '''
                    docker build \
                      -t ${BACKEND_IMAGE} \
                      -t student-management-ci-backend:latest .

                    docker build \
                      -f frontend/Dockerfile.ci \
                      -t ${FRONTEND_IMAGE} \
                      -t student-management-ci-frontend:latest \
                      ./frontend
                '''
            }
        }

        stage('7. Deployment') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'student-management-db-creds',
                        usernameVariable: 'DB_USER',
                        passwordVariable: 'DB_PASS'
                    )
                ]) {
                    sh '''
                        set +x

                        # Remove only dedicated CI containers.
                        docker rm -f ${BACKEND_CONTAINER} >/dev/null 2>&1 || true
                        docker rm -f ${FRONTEND_CONTAINER} >/dev/null 2>&1 || true

                        # Deploy CI backend.
                        docker run -d \
                          --name ${BACKEND_CONTAINER} \
                          --network ${DOCKER_NETWORK} \
                          --add-host=host.docker.internal:host-gateway \
                          --restart unless-stopped \
                          -p 8087:8085 \
                          -e SERVER_PORT=8085 \
                          -e "DB_URL=jdbc:mysql://student-management-mysql:3306/student_management_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true" \
                          -e "DB_USERNAME=${DB_USER}" \
                          -e "DB_PASSWORD=${DB_PASS}" \
                          -e "DEVOPS_JENKINS_URL=http://host.docker.internal:8084" \
                          -e "DEVOPS_JENKINS_JOB=StudentManagement-CI-CD" \
                          -e "DEVOPS_SONAR_URL=http://host.docker.internal:9000" \
                          -e "DEVOPS_SONAR_PROJECT_KEY=${SONAR_PROJECT_KEY}" \
                          -e "DEVOPS_PROMETHEUS_URL=http://student-management-prometheus:9090" \
                          -e "DEVOPS_GRAFANA_URL=http://student-management-grafana:3000" \
                          ${BACKEND_IMAGE}

                        # Deploy CI frontend.
                        docker run -d \
                          --name ${FRONTEND_CONTAINER} \
                          --network ${DOCKER_NETWORK} \
                          --restart unless-stopped \
                          -p 3002:80 \
                          ${FRONTEND_IMAGE}
                    '''
                }
            }
        }

        stage('8. Health Verification') {
            steps {
                sh '''
                    echo "Checking CI backend health..."

                    for i in $(seq 1 30); do
                        if curl -fsS \
                          http://host.docker.internal:8087/actuator/health \
                          | grep -q '"status":"UP"'; then
                            echo "CI backend is healthy."
                            break
                        fi

                        if [ "$i" -eq 30 ]; then
                            echo "Backend health verification failed."
                            docker logs --tail 50 ${BACKEND_CONTAINER} || true
                            exit 1
                        fi

                        sleep 5
                    done

                    echo "Checking CI frontend..."

                    for i in $(seq 1 15); do
                        if curl -fsS http://host.docker.internal:3002/ \
                          >/dev/null; then
                            echo "CI frontend is responding."
                            exit 0
                        fi

                        sleep 3
                    done

                    echo "Frontend health verification failed."
                    docker logs --tail 50 ${FRONTEND_CONTAINER} || true
                    exit 1
                '''
            }
        }
    }

    post {
        success {
            echo "Student Management CI/CD pipeline succeeded for build #${BUILD_NUMBER}."
        }
        failure {
            echo "Student Management CI/CD pipeline failed for build #${BUILD_NUMBER}. Check the stage logs."
        }
    }
}