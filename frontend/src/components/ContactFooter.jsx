import React from 'react';
import { Github, Linkedin, Mail } from 'lucide-react';

export default function ContactFooter() {
  return (
    <footer
      id="contact"
      style={{
        borderTop: '1px solid var(--border-subtle)',
        background: 'rgba(15, 23, 42, 0.94)',
        padding: '2rem 0',
        marginTop: '1.5rem',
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
              href="mailto:suryatejayadav8888@gmail.com"
              className="btn btn-secondary btn-sm"
            >
              <Mail size={14} />
              suryatejayadav8888@gmail.com
            </a>
            <a
              href="https://www.linkedin.com/in/surya-teja-yadav/"
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <Linkedin size={14} />
              LinkedIn · surya-teja-yadav
            </a>
            <a
              href="https://github.com/suryatejayadav8"
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <Github size={14} />
              github.com/suryatejayadav8
            </a>
            <a
              href="https://github.com/suryatejayadav8/springboot-devops-cicd-automation"
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <Github size={14} />
              Project Repository
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
