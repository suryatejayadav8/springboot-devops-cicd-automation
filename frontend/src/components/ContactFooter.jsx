import React from 'react';
import { Github, Linkedin, Mail } from 'lucide-react';

export default function ContactFooter() {
  return (
    <footer
      id="contact"
      style={{
        borderTop: '1px solid var(--border-subtle)',
        background: 'rgba(6, 9, 19, 0.9)',
        padding: '2.5rem 0',
        marginTop: '2rem',
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1.25rem',
          }}
        >
          <div>
            <h3 style={{ margin: '0 0 0.3rem' }}>Connect &amp; Source Repository</h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              Replace the placeholders below with your verified contact details before publishing.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
            <a href="mailto:your.email@example.com" className="btn btn-secondary btn-sm">
              <Mail size={14} />
              [your.email@example.com]
            </a>
            <a
              href="https://github.com/your-username/springboot-devops-cicd-automation"
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <Github size={14} />
              [github.com/your-username/springboot-devops-cicd-automation]
            </a>
            <a
              href="https://linkedin.com/in/your-profile"
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <Linkedin size={14} />
              [linkedin.com/in/your-profile]
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
