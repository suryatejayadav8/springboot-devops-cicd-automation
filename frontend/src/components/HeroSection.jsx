import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  GitBranch,
  Layers,
  Server,
  ShieldCheck,
  Terminal,
  Wrench,
} from 'lucide-react';

const SKILLS = {
  backend: ['Java 21', 'Spring Boot 4', 'Spring Web MVC', 'Spring Data JPA', 'Spring Actuator', 'JUnit 5 & Mockito'],
  devops: ['Jenkins CI/CD', 'Docker & Compose', 'SonarQube Community', 'Prometheus', 'Grafana', 'Git & GitHub'],
  frontend: ['React 19', 'Vite', 'JavaScript (ES6+)', 'HTML5 & CSS3', 'Recharts', 'Responsive Dark UI'],
  database: ['MySQL 8.4', 'H2 In-Memory (Tests)', 'Hibernate ORM', 'RESTful API Design', 'DTO Validation'],
};

const PIPELINE_HIGHLIGHTS = [
  '1. Git Checkout & Workspace Prep',
  '2. Maven Clean Build (Java 21)',
  '3. JUnit 5 & Mockito Test Gate',
  '4. SonarQube Code & Quality Gate',
  '5. Multi-Stage Docker Image Build',
  '6. Container Deployment & Health Check',
];

export default function HeroSection({ overview, onNavigate }) {
  const apiStatus = overview?.application?.status || 'NOT_CONNECTED';
  const dbStatus = overview?.database?.status || 'NOT_CONNECTED';
  const studentCount = overview?.application?.totalStudents ?? '—';

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="hero-badge">
              <Terminal size={15} />
              <span>End-to-End Local DevOps Portfolio Project</span>
            </div>
            <h1 className="hero-title">
              Automated CI/CD Pipeline for{' '}
              <span className="gradient-text">Java Spring Boot</span>
            </h1>
            <p className="hero-desc">
              Built by <strong>[Your Name]</strong> — <em>[Fresher DevOps &amp; Java Full-Stack Developer]</em>.
              A production-style Student Management platform combining Spring Boot 4, MySQL 8.4,
              React + Vite, Docker Compose, Jenkins CI/CD, SonarQube quality gates, and
              Prometheus + Grafana observability — running 100% locally.
            </p>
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
              <span>Verified Runtime Snapshot</span>
            </div>
            <h3 style={{ margin: '0 0 1rem', fontSize: '1.1rem' }}>Live System Telemetry</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Spring Boot API (8085)</span>
                <span className={`status-pill ${apiStatus === 'UP' ? 'status-up' : 'status-down'}`}>
                  {apiStatus}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>MySQL 8.4 Connection</span>
                <span className={`status-pill ${dbStatus === 'UP' ? 'status-up' : 'status-down'}`}>
                  {dbStatus}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Persisted Students</span>
                <span className="mono" style={{ fontWeight: 700, color: 'var(--accent-cyan)' }}>
                  {studentCount}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Jenkins Job</span>
                <span className="mono" style={{ fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                  StudentManagement-CI-CD
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>SonarQube Key</span>
                <span className="mono" style={{ fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                  student-management-devops
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="about">
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow">
                <Cpu size={14} />
                <span>About &amp; Capabilities</span>
              </div>
              <h2 className="section-title">About Me &amp; Technical Stack</h2>
              <p className="section-subtitle">
                [Add your short 2-3 sentence fresher introduction, degree/university, and career objective here.]
              </p>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Wrench size={18} color="#38bdf8" />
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
                <GitBranch size={18} color="#818cf8" />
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

      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow">
                <Layers size={14} />
                <span>Featured Project</span>
              </div>
              <h2 className="section-title">Automated CI/CD Pipeline &amp; Student Platform</h2>
            </div>
          </div>

          <div className="card">
            <div className="grid-2">
              <div>
                <h3 style={{ marginTop: 0 }}>Key Engineering Highlights</h3>
                <ul style={{ margin: 0, paddingLeft: '1.15rem', color: 'var(--text-secondary)', display: 'grid', gap: '0.55rem' }}>
                  <li>DTO-layered Spring Boot 4 REST API with Jakarta Validation and Global Exception Handling.</li>
                  <li>22 automated unit, WebMvc slice, and H2 integration tests executed on every pipeline run.</li>
                  <li>Multi-container Docker networking with persistent MySQL 8.4 storage and Actuator health checks.</li>
                  <li>Real-time Prometheus metric scraping and Grafana dashboard provisioning without mock data.</li>
                </ul>
              </div>
              <div>
                <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <ShieldCheck size={18} color="#10b981" />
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
                      <CheckCircle2 size={15} color="#34d399" />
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
