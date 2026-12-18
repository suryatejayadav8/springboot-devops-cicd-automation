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
            <h3 style={{ margin: '0 0 0.25rem', fontSize: '1.05rem' }}>
              Developed by Bommena Suryateja
            </h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              DevOps Portfolio Project | Spring Boot | MySQL | Docker | Jenkins
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
            <a
              href="https://github.com/suryatejayadav8/springboot-devops-cicd-automation"
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <Github size={14} />
              suryatejayadav8/springboot-devops-cicd-automation
            </a>
            <span className="btn btn-secondary btn-sm" title="Replace with verified email">
              <Mail size={14} />
              [YOUR_VERIFIED_EMAIL]
            </span>
            <span className="btn btn-secondary btn-sm" title="Replace with verified LinkedIn URL">
              <Linkedin size={14} />
              [YOUR_VERIFIED_LINKEDIN_URL]
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
