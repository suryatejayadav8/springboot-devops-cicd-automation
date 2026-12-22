import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  GitBranch,
  Layers,
  Server,
  ShieldCheck,
  Terminal,
  Wrench,
} from 'lucide-react';
import { isRemoteWithoutApiBase } from '../api/client';

const SKILLS = {
  backend: ['Java 21', 'Spring Boot', 'REST API', 'Spring Data JPA', 'Spring Actuator', 'JUnit 5 & Mockito'],
  devops: ['Jenkins (CI/CD)', 'Docker & Compose', 'SonarQube', 'Prometheus', 'Grafana', 'Git & GitHub'],
  frontend: ['React 19', 'Vite', 'JavaScript (ES6+)', 'HTML5 & CSS3', 'Recharts', 'Responsive Dark UI'],
  database: ['MySQL 8.4', 'H2 In-Memory (Tests)', 'Hibernate ORM', 'DTO Validation', 'Global Exception Handling'],
};

const PIPELINE_HIGHLIGHTS = [
  '1. Git Checkout (GitHub SCM)',
  '2. Backend Build (Maven & Java 21)',
  '3. Unit & Integration Tests (JUnit 5 & Mockito)',
  '4. SonarQube Code Analysis (Student-Management-DevOps)',
  '5. Quality Gate Verification',
  '6. Docker Image Build & Container Deployment',
];

function badgeClassFor(status) {
  if (status === 'UP') return 'status-up';
  if (status === 'CONFIGURATION_REQUIRED' || status === 'CHECKING') return 'status-warn';
  return 'status-down';
}

export default function HeroSection({ overview, apiStatus = 'OFFLINE', onNavigate }) {
  const effectiveApiStatus = overview?.application?.status || apiStatus;
  const dbStatus =
    overview?.database?.status ||
    (apiStatus === 'CONFIGURATION_REQUIRED' ? 'CONFIGURATION_REQUIRED' : 'NOT_CONNECTED');
  const studentCount = overview?.application?.totalStudents ?? '—';
  const jenkinsBuild = overview?.services?.jenkins?.details?.lastBuildNumber;
  const sonarGate = overview?.services?.sonarqube?.details?.qualityGate;
  const missingProdBackend = isRemoteWithoutApiBase();

  return (
    <>
      <section className="hero">
        <div className="container">
          {missingProdBackend && (
            <div className="alert alert-warn" style={{ marginBottom: '1.25rem' }}>
              <span>
                <strong>Configuration Required:</strong> This Vercel deployment is running in standalone frontend mode because <span className="mono">VITE_API_BASE_URL</span> is unset. Deploy your Spring Boot + MySQL backend over HTTPS and set <span className="mono">VITE_API_BASE_URL</span> in Vercel environment variables for live student CRUD and monitoring telemetry.
              </span>
            </div>
          )}

          <div className="hero-grid">
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div className="hero-badge">
                  <Terminal size={14} />
                  <span>DevOps Portfolio Project · Bommena Suryateja</span>
                </div>
                <h2 className="hero-title">
                  Student Management System{' '}
                  <span className="gradient-text">DevOps CI/CD</span>
                </h2>
                <p className="hero-desc">
                  Developed by <strong>Bommena Suryateja</strong>. A full-stack{' '}
                  <strong>DevOps Portfolio Project</strong> powered by Spring Boot REST APIs,
                  MySQL 8.4 persistence, React + Vite frontend, Docker containerization, Jenkins
                  CI/CD automation, SonarQube quality checks, and Prometheus + Grafana monitoring.
                </p>
              </div>
              <div className="hero-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onNavigate('students')}
                >
                  Open Student Manager
                  <ArrowRight size={16} />
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => onNavigate('dashboard')}
                >
                  Live DevOps Dashboard
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => onNavigate('details')}
                >
                  Architecture &amp; Pipeline
                </button>
              </div>
            </div>

            <div className="card">
              <div className="section-eyebrow">
                <Server size={14} />
                <span>Project Profile &amp; Live Status</span>
              </div>
              <h3 style={{ margin: '0 0 1rem', fontSize: '1.08rem' }}>Environment Snapshot</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.72rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Developer</span>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Bommena Suryateja</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Spring Boot REST API</span>
                  <span className={`status-pill ${badgeClassFor(effectiveApiStatus)}`}>
                    {effectiveApiStatus}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>MySQL 8.4 Connection</span>
                  <span className={`status-pill ${badgeClassFor(dbStatus)}`}>
                    {dbStatus}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Persisted Students</span>
                  <span className="mono" style={{ fontWeight: 700, color: 'var(--accent-secondary)' }}>
                    {studentCount}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Jenkins Job</span>
                  <span className="mono" style={{ fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                    {jenkinsBuild ? `StudentManagement-CI-CD (#${jenkinsBuild})` : 'StudentManagement-CI-CD'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>SonarQube Key</span>
                  <span className="mono" style={{ fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                    {sonarGate ? `Student-Management-DevOps (${sonarGate})` : 'Student-Management-DevOps'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="about" style={{ paddingTop: '1rem' }}>
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow">
                <Cpu size={14} />
                <span>Developer &amp; Capabilities</span>
              </div>
              <h2 className="section-title">About Bommena Suryateja &amp; Tech Stack</h2>
              <p className="section-subtitle">
                End-to-end Java Spring Boot development, MySQL 8.4 data persistence,
                containerized deployment with Docker, CI/CD automation with Jenkins, code quality
                with SonarQube, and observability via Prometheus and Grafana.
              </p>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Wrench size={18} color="#06B6D4" />
                Backend &amp; Persistence
              </h3>
              <div className="tag-list">
                {SKILLS.backend.map((item) => (
                  <span key={item} className="tag">{item}</span>
                ))}
                {SKILLS.database.map((item) => (
                  <span key={item} className="tag">{item}</span>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <GitBranch size={18} color="#6366F1" />
                DevOps, CI/CD &amp; Frontend
              </h3>
              <div className="tag-list">
                {SKILLS.devops.map((item) => (
                  <span key={item} className="tag">{item}</span>
                ))}
                {SKILLS.frontend.map((item) => (
                  <span key={item} className="tag">{item}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: '0.5rem' }}>
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow">
                <Layers size={14} />
                <span>Featured Engineering</span>
              </div>
              <h2 className="section-title">Production Engineering Highlights</h2>
            </div>
          </div>

          <div className="card">
            <div className="grid-2">
              <div>
                <h3 style={{ marginTop: 0 }}>Key Engineering Highlights</h3>
                <ul style={{ margin: 0, paddingLeft: '1.15rem', color: 'var(--text-secondary)', display: 'grid', gap: '0.55rem' }}>
                  <li>DTO-layered Spring Boot REST API with Jakarta Validation and Global Exception Handling.</li>
                  <li>Automated JUnit 5, WebMvc, and H2 integration tests executed on every pipeline run.</li>
                  <li>Multi-container Docker networking with persistent MySQL 8.4 storage and Actuator health checks.</li>
                  <li>Real-time Prometheus metric scraping and Grafana dashboard provisioning without mock data.</li>
                </ul>
              </div>
              <div>
                <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <ShieldCheck size={18} color="#22C55E" />
                  CI/CD Automation Flow
                </h3>
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  {PIPELINE_HIGHLIGHTS.map((step) => (
                    <div
                      key={step}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.55rem',
                        fontSize: '0.88rem',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <CheckCircle2 size={15} color="#22C55E" />
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
