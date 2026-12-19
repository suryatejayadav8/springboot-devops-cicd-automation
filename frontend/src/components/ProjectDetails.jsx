import React from 'react';
import { Boxes, CheckSquare, GitBranch, Layers, Server, Terminal } from 'lucide-react';

const STAGES = [
  { step: '01', name: 'Git Checkout', desc: 'Pull latest source from GitHub repository.' },
  { step: '02', name: 'Backend Build', desc: 'Compile Java 21 Spring Boot app with Maven Wrapper.' },
  { step: '03', name: 'Unit & Integration Tests', desc: 'Run JUnit 5, Mockito & H2 tests; fail build on errors.' },
  { step: '04', name: 'SonarQube Analysis', desc: 'Scan code quality, bugs, vulnerabilities & code smells.' },
  { step: '05', name: 'Quality Gate', desc: 'Wait for SonarQube Quality Gate status before packaging.' },
  { step: '06', name: 'Docker Image Build', desc: 'Build backend and frontend production container images.' },
  { step: '07', name: 'Container Deploy', desc: 'Deploy containers onto student-management-network.' },
  { step: '08', name: 'Health Verification', desc: 'Verify /actuator/health returns HTTP 200 UP.' },
];

export default function ProjectDetails() {
  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-eyebrow">
              <Layers size={14} />
              <span>Bommena Suryateja · System Design</span>
            </div>
            <h2 className="section-title">Architecture, CI/CD Pipeline &amp; Setup</h2>
            <p className="section-subtitle">
              Complete local DevOps architecture designed to keep your existing <span className="mono">PeopleDesk-CI-CD</span> pipeline and data isolated and untouched.
            </p>
          </div>
        </div>

        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Boxes size={18} color="#38bdf8" />
            System Architecture Diagram
          </h3>
          <pre className="code-block">{`[ Bommena Suryateja ] ──git push──► [ GitHub: springboot-devops-cicd-automation ]
                                               │ (Webhook / Poll SCM)
                                               ▼
                                  [ Jenkins: StudentManagement-CI-CD ]
                                    ├── 1. Maven Build + JUnit/Mockito Tests
                                    ├── 2. SonarQube Scan (key: student-management-devops)
                                    └── 3. Docker Build & Deploy (CI: 8087 / 3002)
                                               │
                 ┌─────────────────────────────┼─────────────────────────────┐
                 ▼                             ▼                             ▼
      [ React + Nginx UI ] ──────► [ Spring Boot API ] ──────► [ MySQL 8.4 (3307) ]
         (Port 3001)                   (Port 8086)          (student-management-mysql)
                                               │
                                               ▼ (/actuator/prometheus)
                                      [ Prometheus (9090) ] ──► [ Grafana (3000) ]`}</pre>
        </div>

        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <GitBranch size={18} color="#34d399" />
            8-Stage Jenkins CI/CD Pipeline (<span className="mono">StudentManagement-CI-CD</span>)
          </h3>
          <div className="pipeline-steps">
            {STAGES.map((stage) => (
              <div
                key={stage.step}
                style={{
                  padding: '0.9rem',
                  borderRadius: '12px',
                  background: 'rgba(2, 6, 23, 0.72)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)', fontWeight: 700 }}>
                  STAGE {stage.step}
                </div>
                <div style={{ fontWeight: 600, margin: '0.25rem 0 0.35rem', fontSize: '0.95rem' }}>
                  {stage.name}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{stage.desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid-2">
          <div className="card">
            <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Terminal size={18} color="#818cf8" />
              Local Installation &amp; Run Commands
            </h3>
            <pre className="code-block">{`# 1. Verify Backend Tests
.\\mvnw.cmd clean verify

# 2. Run Frontend Locally
cd frontend
npm install
npm run dev

# 3. Start Full Stack via Docker Compose
docker compose up -d --build`}</pre>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Server size={18} color="#f59e0b" />
              Deployment &amp; Resource Isolation
            </h3>
            <ul style={{ margin: 0, paddingLeft: '1.15rem', color: 'var(--text-secondary)', display: 'grid', gap: '0.5rem', fontSize: '0.9rem' }}>
              <li><CheckSquare size={14} style={{ verticalAlign: 'middle' }} /> Dedicated Docker network: <span className="mono">student-management-network</span></li>
              <li><CheckSquare size={14} style={{ verticalAlign: 'middle' }} /> Persistent MySQL volume: <span className="mono">student-management-mysql-data</span></li>
              <li><CheckSquare size={14} style={{ verticalAlign: 'middle' }} /> Separate SonarQube key: <span className="mono">student-management-devops</span></li>
              <li><CheckSquare size={14} style={{ verticalAlign: 'middle' }} /> Separate Jenkins job: <span className="mono">StudentManagement-CI-CD</span></li>
              <li><CheckSquare size={14} style={{ verticalAlign: 'middle' }} /> GitHub: <span className="mono">suryatejayadav8/springboot-devops-cicd-automation</span></li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
