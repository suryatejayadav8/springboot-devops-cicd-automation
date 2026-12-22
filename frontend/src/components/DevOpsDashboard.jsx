import React from 'react';
import {
  Activity,
  Cpu,
  Database,
  ExternalLink,
  HardDrive,
  RefreshCw,
  Server,
  ShieldAlert,
  Timer,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { isLocalRuntime, isRemoteWithoutApiBase } from '../api/client';

function statusClass(status) {
  if (
    status === 'UP' ||
    status === 'HEALTHY' ||
    status === 'CONNECTED' ||
    status === 'OK' ||
    status === 'SUCCESS'
  ) {
    return 'status-up';
  }
  if (status === 'LOCAL_ONLY' || status === 'NOT_PUBLICLY_AVAILABLE') {
    return 'status-local';
  }
  if (
    status === 'AUTH_REQUIRED' ||
    status === 'AUTHENTICATION_FAILED' ||
    status === 'CONFIGURATION_REQUIRED' ||
    status === 'NO_ANALYSIS' ||
    status === 'NOT_ANALYZED' ||
    status === 'JOB_NOT_FOUND' ||
    status === 'BUILDING' ||
    status === 'UNSTABLE' ||
    status === 'NOT_BUILT'
  ) {
    return 'status-warn';
  }
  if (status === 'NOT_CONFIGURED') {
    return 'status-muted';
  }
  return 'status-down';
}

function formatDuration(seconds) {
  if (!seconds && seconds !== 0) return '—';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  return `${hrs}h ${mins}m ${secs}s`;
}

function formatDurationMs(ms) {
  if (ms === null || ms === undefined) return '—';
  if (ms < 1000) return `${ms} ms`;
  const totalSecs = Math.round(ms / 1000);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

function formatTimestamp(isoString) {
  if (!isoString) return '—';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return parsed.toLocaleString();
}

function isLocalOrPrivateUrl(rawUrl) {
  if (!rawUrl) return false;
  return (
    rawUrl.includes('localhost') ||
    rawUrl.includes('127.0.0.1') ||
    rawUrl.includes('host.docker.internal') ||
    rawUrl.includes('student-management-prometheus') ||
    rawUrl.includes('student-management-grafana')
  );
}

function resolvePublicOrLocalUrl(rawUrl, localFallbackUrl) {
  const runningLocally = isLocalRuntime();
  if (!runningLocally) {
    if (!rawUrl || isLocalOrPrivateUrl(rawUrl)) {
      return '';
    }
    return rawUrl;
  }
  const source = rawUrl || localFallbackUrl;
  if (!source) return '';
  return source
    .replace('http://host.docker.internal:8084', 'http://localhost:8084')
    .replace('http://host.docker.internal:9000', 'http://localhost:9000')
    .replace('http://student-management-prometheus:9090', 'http://localhost:9090')
    .replace('http://student-management-grafana:3000', 'http://localhost:3000');
}

function DetailRow({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
      <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
      <span>{value}</span>
    </div>
  );
}

export default function DevOpsDashboard({
  overview,
  history,
  loading,
  error,
  errorCode,
  lastSyncedAt,
  onRefresh,
}) {
  const app = overview?.application;
  const db = overview?.database;
  const metrics = overview?.metrics;
  const services = overview?.services || {};
  const missingProdBackend = isRemoteWithoutApiBase() || errorCode === 'CONFIGURATION_REQUIRED';
  const runningLocally = isLocalRuntime();

  const defaultUnavailableStatus = missingProdBackend ? 'NOT_CONNECTED' : 'OFFLINE';

  const jenkinsSvc = services.jenkins;
  const jenkinsDetails = jenkinsSvc?.details || {};
  const jenkinsStatus = jenkinsSvc?.status || (runningLocally ? 'NOT_CONNECTED' : 'LOCAL_ONLY');
  const jenkinsLocalOnly =
    jenkinsStatus === 'LOCAL_ONLY' ||
    jenkinsStatus === 'NOT_PUBLICLY_AVAILABLE' ||
    (!runningLocally && (!jenkinsSvc?.url || isLocalOrPrivateUrl(jenkinsDetails.jobUrl || jenkinsSvc?.url)));
  const jenkinsBrowserUrl = jenkinsLocalOnly
    ? ''
    : resolvePublicOrLocalUrl(
        jenkinsDetails.jobUrl || jenkinsSvc?.url,
        'http://localhost:8084/job/StudentManagement-CI-CD'
      );
  const recentBuilds = Array.isArray(jenkinsDetails.recentBuilds) ? jenkinsDetails.recentBuilds : [];

  const sonarSvc = services.sonarqube;
  const sonarDetails = sonarSvc?.details || {};
  const sonarStatus = sonarSvc?.status || (runningLocally ? 'NOT_CONNECTED' : 'LOCAL_ONLY');
  const sonarLocalOnly =
    sonarStatus === 'LOCAL_ONLY' ||
    sonarStatus === 'NOT_PUBLICLY_AVAILABLE' ||
    (!runningLocally && (!sonarSvc?.url || isLocalOrPrivateUrl(sonarDetails.projectUrl || sonarSvc?.url)));
  const sonarBrowserUrl = sonarLocalOnly
    ? ''
    : resolvePublicOrLocalUrl(
        sonarDetails.projectUrl || sonarSvc?.url,
        'http://localhost:9000/dashboard?id=Student-Management-DevOps'
      );

  const promSvc = services.prometheus;
  const grafSvc = services.grafana;

  const backendStatus = app?.status || (missingProdBackend ? 'CONFIGURATION_REQUIRED' : 'OFFLINE');
  const databaseStatus = db?.status || defaultUnavailableStatus;

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-eyebrow">
              <Activity size={14} />
              <span>Live Telemetry &amp; Service Health</span>
            </div>
            <h2 className="section-title">Live DevOps Project Dashboard</h2>
            <p className="section-subtitle">
              Real-time telemetry polled every 10s from Spring Boot Actuator, Micrometer, and JDBC health checks. Services honestly report <span className="mono">CONNECTED</span>, <span className="mono">LOCAL_ONLY</span>, <span className="mono">AUTH_REQUIRED</span>, <span className="mono">NO_ANALYSIS</span>, <span className="mono">NOT_CONNECTED</span>, or <span className="mono">OFFLINE</span>.
            </p>
            <div className="mono" style={{ marginTop: '0.45rem', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Last successful sync: {lastSyncedAt ? formatTimestamp(lastSyncedAt) : 'Not synced yet'}
            </div>
          </div>
          <button type="button" className="btn btn-secondary" onClick={onRefresh} disabled={loading}>
            <RefreshCw size={15} />
            {loading ? 'Refreshing...' : 'Poll Now'}
          </button>
        </div>

        {error && (
          <div className={`alert ${missingProdBackend ? 'alert-warn' : 'alert-error'}`}>
            {missingProdBackend
              ? 'CONFIGURATION_REQUIRED: VITE_API_BASE_URL is unset for this Vercel deployment. Set VITE_API_BASE_URL to your public HTTPS Spring Boot backend URL to load live telemetry.'
              : error}
          </div>
        )}

        <div className="grid-4" style={{ marginBottom: '1.25rem' }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>Backend API</span>
              <Server size={16} color="#06B6D4" />
            </div>
            <div style={{ marginTop: '0.65rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.45rem', flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '1.15rem' }}>{app?.name ? 'Spring Boot' : 'Offline'}</strong>
              <span className={`status-pill ${statusClass(backendStatus)}`}>
                {backendStatus === 'CONFIGURATION_REQUIRED' ? 'NOT_CONFIGURED' : backendStatus}
              </span>
            </div>
            <div className="mono" style={{ marginTop: '0.45rem', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Uptime: {formatDuration(metrics?.uptimeSeconds)}
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>Database</span>
              <Database size={16} color="#22C55E" />
            </div>
            <div style={{ marginTop: '0.65rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.45rem', flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '1.15rem' }}>{db?.engine || 'MySQL 8.4'}</strong>
              <span className={`status-pill ${statusClass(databaseStatus)}`}>
                {databaseStatus}
              </span>
            </div>
            <div className="mono" style={{ marginTop: '0.45rem', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              {db?.version ? `v${db.version}` : db?.message || 'Not verified'}
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>JVM Memory &amp; CPU</span>
              <Cpu size={16} color="#6366F1" />
            </div>
            <div style={{ marginTop: '0.65rem', fontSize: '1.15rem', fontWeight: 700 }} className="mono">
              {metrics ? `${metrics.jvmMemoryUsedMb ?? 0} MB` : '—'}
            </div>
            <div className="mono" style={{ marginTop: '0.45rem', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              CPU: {metrics ? `${metrics.cpuUsagePercent ?? 0}%` : '—'} · Max: {metrics ? `${metrics.jvmMemoryMaxMb ?? 0} MB` : '—'}
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>HTTP Requests</span>
              <Timer size={16} color="#F59E0B" />
            </div>
            <div style={{ marginTop: '0.65rem', fontSize: '1.15rem', fontWeight: 700 }} className="mono">
              {metrics ? (metrics.httpRequestCount ?? 0) : '—'}
            </div>
            <div className="mono" style={{ marginTop: '0.45rem', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Avg: {metrics ? `${metrics.httpAvgResponseMs ?? 0} ms` : '—'} · Errors: {metrics ? (metrics.httpErrorCount ?? 0) : '—'}
            </div>
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
          <div className="card">
            <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem' }}>
              <HardDrive size={17} color="#06B6D4" />
              Live JVM Memory Usage (MB)
            </h3>
            {history.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                {missingProdBackend || error
                  ? 'Live JVM memory charts are unavailable until the backend telemetry endpoint is connected.'
                  : 'Waiting for live telemetry samples from backend...'}
              </p>
            ) : (
              <div style={{ width: '100%', height: 230 }}>
                <ResponsiveContainer>
                  <AreaChart data={history}>
                    <defs>
                      <linearGradient id="memFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                    <XAxis dataKey="time" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        border: '1px solid rgba(99,102,241,0.35)',
                        borderRadius: '10px',
                        color: '#F8FAFC',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="memoryMb"
                      name="JVM Used (MB)"
                      stroke="#06B6D4"
                      fill="url(#memFill)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem' }}>
              <Activity size={17} color="#22C55E" />
              Live CPU % &amp; Avg HTTP Latency (ms)
            </h3>
            {history.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                {missingProdBackend || error
                  ? 'Live CPU and HTTP latency charts are unavailable until the backend telemetry endpoint is connected.'
                  : 'Waiting for live telemetry samples from backend...'}
              </p>
            ) : (
              <div style={{ width: '100%', height: 230 }}>
                <ResponsiveContainer>
                  <AreaChart data={history}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                    <XAxis dataKey="time" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        border: '1px solid rgba(99,102,241,0.35)',
                        borderRadius: '10px',
                        color: '#F8FAFC',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="cpuPercent"
                      name="CPU (%)"
                      stroke="#22C55E"
                      fill="rgba(34, 197, 94, 0.18)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="latencyMs"
                      name="Avg Latency (ms)"
                      stroke="#6366F1"
                      fill="rgba(99, 102, 241, 0.18)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        <div className="grid-2">
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Jenkins CI/CD</h3>
              <span className={`status-pill ${statusClass(jenkinsStatus)}`}>
                {jenkinsStatus}
              </span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '0.65rem 0 0.9rem' }}>
              {jenkinsSvc?.message ||
                (jenkinsLocalOnly
                  ? 'Local-only Jenkins CI/CD service runs in private Docker and is not publicly exposed.'
                  : 'Service not connected or backend offline.')}
            </p>

            <div className="card-subtle mono" style={{ display: 'grid', gap: '0.4rem', fontSize: '0.8rem', marginBottom: '0.85rem' }}>
              <DetailRow label="Job Name" value={jenkinsDetails.jobName || 'StudentManagement-CI-CD'} />
              {jenkinsStatus === 'CONNECTED' ? (
                <>
                  <DetailRow
                    label="Latest Build"
                    value={jenkinsDetails.lastBuildNumber ? `#${jenkinsDetails.lastBuildNumber}` : 'Not built'}
                  />
                  <DetailRow
                    label="Build Result"
                    value={
                      <span className={`status-pill ${statusClass(jenkinsDetails.lastBuildResult || 'NOT_BUILT')}`}>
                        {jenkinsDetails.lastBuildResult || 'NOT_BUILT'}
                      </span>
                    }
                  />
                  <DetailRow label="Duration" value={formatDurationMs(jenkinsDetails.lastBuildDurationMs)} />
                  <DetailRow label="Timestamp" value={formatTimestamp(jenkinsDetails.lastBuildTimestamp)} />
                  {jenkinsDetails.lastSuccessfulBuild > 0 && (
                    <DetailRow label="Last Successful" value={`#${jenkinsDetails.lastSuccessfulBuild}`} />
                  )}
                  {recentBuilds.length > 0 && (
                    <div style={{ paddingTop: '0.35rem', borderTop: '1px solid var(--border-subtle)' }}>
                      <div style={{ color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Recent Builds</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                        {recentBuilds.map((b) => (
                          <span key={b.number} className={`status-pill ${statusClass(b.result)}`}>
                            #{b.number} {b.result}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                jenkinsDetails.httpStatus && (
                  <DetailRow label="HTTP Status" value={String(jenkinsDetails.httpStatus)} />
                )
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {jenkinsBrowserUrl || 'Private local Docker service (not publicly accessible)'}
              </span>
              {jenkinsBrowserUrl && (
                <a href={jenkinsBrowserUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                  Open Job
                  <ExternalLink size={13} />
                </a>
              )}
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem' }}>SonarQube Code Quality</h3>
              <span className={`status-pill ${statusClass(sonarStatus)}`}>
                {sonarStatus}
              </span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '0.65rem 0 0.9rem' }}>
              {sonarSvc?.message ||
                (sonarLocalOnly
                  ? 'Local-only SonarQube instance runs in private Docker and is not publicly exposed.'
                  : 'Service not connected or backend offline.')}
            </p>

            <div className="card-subtle mono" style={{ display: 'grid', gap: '0.4rem', fontSize: '0.8rem', marginBottom: '0.85rem' }}>
              <DetailRow label="Project" value={sonarDetails.projectName || sonarDetails.projectKey || 'Student-Management-DevOps'} />
              <DetailRow label="Project Key" value={sonarDetails.projectKey || 'Student-Management-DevOps'} />
              {sonarDetails.qualityGate && (
                <DetailRow
                  label="Quality Gate"
                  value={
                    <span className={`status-pill ${statusClass(sonarDetails.qualityGate === 'OK' ? 'OK' : sonarDetails.qualityGate === 'NONE' ? 'NO_ANALYSIS' : 'ERROR')}`}>
                      {sonarDetails.qualityGate}
                    </span>
                  }
                />
              )}
              {sonarDetails.bugs !== undefined && <DetailRow label="Bugs" value={String(sonarDetails.bugs)} />}
              {sonarDetails.vulnerabilities !== undefined && <DetailRow label="Vulnerabilities" value={String(sonarDetails.vulnerabilities)} />}
              {sonarDetails.code_smells !== undefined && <DetailRow label="Code Smells" value={String(sonarDetails.code_smells)} />}
              {sonarDetails.coverage !== undefined && <DetailRow label="Coverage" value={`${sonarDetails.coverage}%`} />}
              {sonarDetails.duplicated_lines_density !== undefined && (
                <DetailRow label="Duplications" value={`${sonarDetails.duplicated_lines_density}%`} />
              )}
              {sonarDetails.ncloc !== undefined && <DetailRow label="Lines of Code" value={String(sonarDetails.ncloc)} />}
              {sonarDetails.analysisDate && <DetailRow label="Last Analysis" value={formatTimestamp(sonarDetails.analysisDate)} />}
              {sonarDetails.httpStatus && <DetailRow label="HTTP Status" value={String(sonarDetails.httpStatus)} />}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {sonarBrowserUrl || 'Private local Docker service (not publicly accessible)'}
              </span>
              {sonarBrowserUrl && (
                <a href={sonarBrowserUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                  Open Project
                  <ExternalLink size={13} />
                </a>
              )}
            </div>
          </div>

          {[
            { svc: promSvc, title: 'Prometheus Server', fallbackUrl: 'http://localhost:9090' },
            { svc: grafSvc, title: 'Grafana Dashboards', fallbackUrl: 'http://localhost:3000' },
          ].map(({ svc, title, fallbackUrl }) => {
            const status = svc?.status || (runningLocally ? 'NOT_CONNECTED' : 'LOCAL_ONLY');
            const details = svc?.details || {};
            const isLocalOnly =
              status === 'LOCAL_ONLY' ||
              status === 'NOT_PUBLICLY_AVAILABLE' ||
              (!runningLocally && (!svc?.url || isLocalOrPrivateUrl(svc?.url)));
            const targetUrl = isLocalOnly ? '' : resolvePublicOrLocalUrl(svc?.url, fallbackUrl);

            return (
              <div className="card" key={title}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{title}</h3>
                  <span className={`status-pill ${statusClass(status)}`}>{status}</span>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '0.65rem 0 0.9rem' }}>
                  {svc?.message ||
                    (isLocalOnly
                      ? `Local-only ${title} runs in private Docker and is not publicly accessible.`
                      : 'Service not connected or backend offline.')}
                </p>

                {Object.keys(details).length > 0 ? (
                  <div className="card-subtle mono" style={{ display: 'grid', gap: '0.35rem', fontSize: '0.8rem', marginBottom: '0.85rem' }}>
                    {Object.entries(details).map(([k, v]) => (
                      <DetailRow key={k} label={k} value={String(v)} />
                    ))}
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      fontSize: '0.8rem',
                      color: 'var(--text-secondary)',
                      marginBottom: '0.85rem',
                    }}
                  >
                    <ShieldAlert size={14} />
                    <span>No live metric payload available yet.</span>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    {targetUrl || 'Private local Docker service (not publicly accessible)'}
                  </span>
                  {targetUrl && (
                    <a href={targetUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                      Open
                      <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
