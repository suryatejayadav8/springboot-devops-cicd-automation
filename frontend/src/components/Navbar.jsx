import React, { useState } from 'react';
import { Menu, X, Terminal, Activity, Users, Layers, FileCode2 } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Portfolio', icon: Terminal },
  { id: 'students', label: 'Student CRUD', icon: Users },
  { id: 'dashboard', label: 'Live DevOps', icon: Activity },
  { id: 'details', label: 'Architecture & CI/CD', icon: Layers },
];

export default function Navbar({ activeView, onSelectView, apiUp }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNav = (id) => {
    onSelectView(id);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button
          type="button"
          className="brand"
          style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}
          onClick={() => handleNav('overview')}
        >
          <span className="brand-icon">
            <FileCode2 size={18} />
          </span>
          <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15, textAlign: 'left' }}>
            <span>Student Management System</span>
            <span style={{ fontSize: '0.72rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
              Bommena Suryateja · DevOps Portfolio
            </span>
          </span>
        </button>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-label="Toggle navigation"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`}>
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-link ${activeView === id ? 'active' : ''}`}
              onClick={() => handleNav(id)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <Icon size={15} />
                {label}
              </span>
            </button>
          ))}
          <span
            className={`status-pill ${apiUp ? 'status-up' : 'status-down'}`}
            style={{ marginLeft: '0.35rem' }}
          >
            {apiUp ? 'API: UP' : 'API: CHECKING'}
          </span>
        </nav>
      </div>
    </header>
  );
}
