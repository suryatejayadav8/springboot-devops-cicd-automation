import React from 'react';
import { Menu, RefreshCw } from 'lucide-react';

const VIEW_META = {
  overview: {
    title: 'System Overview',
    subtitle: 'Full-stack Spring Boot, MySQL 8.4 & DevOps CI/CD Command Center',
  },
  students: {
    title: 'Student Directory & CRUD',
    subtitle: 'Create, search, inspect, update, and remove persisted student records',
  },
  dashboard: {
    title: 'Live DevOps Telemetry',
    subtitle: 'Spring Boot Actuator, Micrometer, Jenkins, SonarQube, Prometheus & Grafana',
  },
  details: {
    title: 'Architecture & CI/CD Pipeline',
    subtitle: '8-stage Jenkins workflow, container topology & resource isolation',
  },
};

export default function Navbar({
  activeView = 'overview',
  apiStatus = 'CHECKING',
  loading = false,
  onRefresh,
  onOpenMobileMenu,
}) {
  const meta = VIEW_META[activeView] || VIEW_META.overview;
  const statusPillClass =
    apiStatus === 'UP' ? 'status-up' : apiStatus === 'OFFLINE' ? 'status-down' : 'status-warn';

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="topbar-left">
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Toggle sidebar navigation"
            onClick={onOpenMobileMenu}
          >
            <Menu size={18} />
          </button>
          <div>
            <h1 className="topbar-title">{meta.title}</h1>
            <p className="topbar-subtitle">{meta.subtitle}</p>
          </div>
        </div>

        <div className="topbar-right">
          <span className="tag mono topbar-dev-badge" style={{ color: 'var(--text-secondary)' }}>
            Bommena Suryateja
          </span>
          <span className={`status-pill ${statusPillClass}`}>{`API: ${apiStatus}`}</span>
          {onRefresh && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Refresh telemetry"
            >
              <RefreshCw size={14} />
              <span>{loading ? 'Syncing...' : 'Sync'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
