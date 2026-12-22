import React, { useEffect } from 'react';
import {
  Activity,
  ExternalLink,
  FileCode2,
  Github,
  Layers,
  LayoutDashboard,
  Users,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'students', label: 'Student Directory', icon: Users },
  { id: 'dashboard', label: 'Live DevOps', icon: Activity },
  { id: 'details', label: 'Architecture & CI/CD', icon: Layers },
];

function compactStatusColor(status) {
  if (status === 'UP' || status === 'CONNECTED') return 'var(--accent-success)';
  if (status === 'LOCAL_ONLY' || status === 'NOT_PUBLICLY_AVAILABLE') return '#C7D2FE';
  if (status === 'AUTH_REQUIRED' || status === 'CONFIGURATION_REQUIRED' || status === 'NO_ANALYSIS') {
    return 'var(--accent-warning)';
  }
  return 'var(--text-secondary)';
}

function apiPillClass(apiStatus) {
  if (apiStatus === 'UP') return 'status-up';
  if (apiStatus === 'CHECKING' || apiStatus === 'CONFIGURATION_REQUIRED') return 'status-warn';
  return 'status-down';
}

export default function Sidebar({
  activeView,
  onSelectView,
  apiStatus = 'CHECKING',
  overview,
  mobileOpen,
  onCloseMobile,
}) {
  const fallbackServiceStatus =
    apiStatus === 'CONFIGURATION_REQUIRED' ? 'CONFIGURATION_REQUIRED' : 'NOT_CONNECTED';
  const dbStatus = overview?.database?.status || fallbackServiceStatus;
  const studentCount = overview?.application?.totalStudents;
  const jenkinsStatus = overview?.services?.jenkins?.status || fallbackServiceStatus;
  const sonarStatus = overview?.services?.sonarqube?.status || fallbackServiceStatus;

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && onCloseMobile) {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleSelect = (id) => {
    onSelectView(id);
    if (onCloseMobile) onCloseMobile();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <div
        className={`sidebar-overlay ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside
        id="workspace-sidebar"
        className={`sidebar ${mobileOpen ? 'open' : ''}`}
        aria-label="Sidebar Navigation"
      >
        <div>
          <div className="sidebar-brand">
            <button type="button" className="brand-btn" onClick={() => handleSelect('overview')}>
              <span className="brand-icon">
                <FileCode2 size={18} />
              </span>
              <span>
                <div className="brand-title">Student Management</div>
                <div className="brand-subtitle">DevOps CI/CD Suite</div>
              </span>
            </button>
            <button
              type="button"
              className="sidebar-close-btn"
              aria-label="Close sidebar"
              onClick={onCloseMobile}
            >
              <X size={16} />
            </button>
          </div>

          <div className="sidebar-section-label">Workspace</div>
          <nav className="sidebar-nav">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`sidebar-link ${activeView === id ? 'active' : ''}`}
                aria-current={activeView === id ? 'page' : undefined}
                onClick={() => handleSelect(id)}
              >
                <span className="sidebar-link-main">
                  <Icon size={16} />
                  <span>{label}</span>
                </span>
                {id === 'students' && typeof studentCount === 'number' && (
                  <span className="sidebar-count">{studentCount}</span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-status-box">
            <div className="sidebar-status-row">
              <span style={{ color: 'var(--text-secondary)' }}>Backend API</span>
              <span className={`status-pill ${apiPillClass(apiStatus)}`}>
                {apiStatus === 'CONFIGURATION_REQUIRED' ? 'NOT_CONFIGURED' : apiStatus}
              </span>
            </div>
            <div className="sidebar-status-row">
              <span style={{ color: 'var(--text-secondary)' }}>MySQL 8.4</span>
              <span className="mono" style={{ color: compactStatusColor(dbStatus) }}>
                {dbStatus}
              </span>
            </div>
            <div className="sidebar-status-row">
              <span style={{ color: 'var(--text-secondary)' }}>Jenkins</span>
              <span className="mono" style={{ color: compactStatusColor(jenkinsStatus) }}>
                {jenkinsStatus}
              </span>
            </div>
            <div className="sidebar-status-row">
              <span style={{ color: 'var(--text-secondary)' }}>SonarQube</span>
              <span className="mono" style={{ color: compactStatusColor(sonarStatus) }}>
                {sonarStatus}
              </span>
            </div>
          </div>

          <a
            href="https://github.com/suryatejayadav8/springboot-devops-cicd-automation"
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary btn-sm"
            style={{ width: '100%', justifyContent: 'space-between' }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <Github size={14} />
              <span>GitHub Source</span>
            </span>
            <ExternalLink size={13} />
          </a>
        </div>
      </aside>
    </>
  );
}
