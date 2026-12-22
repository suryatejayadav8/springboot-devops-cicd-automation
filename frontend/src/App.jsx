import React, { useCallback, useEffect, useRef, useState } from 'react';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import StudentManager from './components/StudentManager';
import DevOpsDashboard from './components/DevOpsDashboard';
import ProjectDetails from './components/ProjectDetails';
import ContactFooter from './components/ContactFooter';
import { devopsApi, isRemoteWithoutApiBase } from './api/client';

const MAX_HISTORY_POINTS = 15;

const VIEW_PATHS = {
  overview: '/',
  students: '/students',
  dashboard: '/dashboard',
  details: '/architecture',
};

function resolveViewFromPath(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  if (clean === '/students') return 'students';
  if (clean === '/dashboard' || clean === '/devops') return 'dashboard';
  if (clean === '/architecture' || clean === '/details') return 'details';
  return 'overview';
}

export default function App() {
  const [activeView, setActiveView] = useState(() =>
    typeof window !== 'undefined' ? resolveViewFromPath(window.location.pathname) : 'overview'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [overview, setOverview] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [hasCheckedApi, setHasCheckedApi] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const inFlightRef = useRef(false);
  const abortControllerRef = useRef(null);
  const mountedRef = useRef(true);

  const handleSelectView = useCallback((view) => {
    const nextView = VIEW_PATHS[view] ? view : 'overview';
    setActiveView(nextView);
    if (typeof window !== 'undefined') {
      const targetPath = VIEW_PATHS[nextView];
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ view: nextView }, '', targetPath);
      }
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setActiveView(resolveViewFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const fetchOverview = useCallback(async ({ force = false } = {}) => {
    if (inFlightRef.current && !force) {
      return;
    }
    if (force && abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    inFlightRef.current = true;
    setLoading(true);

    try {
      const data = await devopsApi.getOverview({ signal: controller.signal });
      if (!mountedRef.current) return;

      setOverview(data);
      setError('');
      setErrorCode('');
      setHasCheckedApi(true);
      setLastSyncedAt(new Date().toISOString());

      if (data?.metrics) {
        const label = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        setHistory((prev) => [
          ...prev.slice(-(MAX_HISTORY_POINTS - 1)),
          {
            time: label,
            memoryMb: data.metrics.jvmMemoryUsedMb,
            cpuPercent: data.metrics.cpuUsagePercent,
            latencyMs: data.metrics.httpAvgResponseMs,
          },
        ]);
      }
    } catch (err) {
      if (err?.name === 'AbortError' || !mountedRef.current) {
        return;
      }
      setOverview(null);
      setError(err.message || 'Unable to reach /api/devops/overview');
      setErrorCode(err.code || 'OFFLINE');
      setHasCheckedApi(true);
    } finally {
      if (mountedRef.current) {
        inFlightRef.current = false;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    fetchOverview();

    if (isRemoteWithoutApiBase()) {
      return () => {
        mountedRef.current = false;
        abortControllerRef.current?.abort();
      };
    }

    const timer = setInterval(() => {
      fetchOverview();
    }, 10000);

    return () => {
      mountedRef.current = false;
      clearInterval(timer);
      abortControllerRef.current?.abort();
    };
  }, [fetchOverview]);

  const missingProdBackend = isRemoteWithoutApiBase();
  const apiStatus = !hasCheckedApi
    ? 'CHECKING'
    : overview?.application?.status === 'UP'
    ? 'UP'
    : missingProdBackend || errorCode === 'CONFIGURATION_REQUIRED'
    ? 'CONFIGURATION_REQUIRED'
    : 'OFFLINE';

  return (
    <div className="app-shell">
      <Sidebar
        activeView={activeView}
        onSelectView={handleSelectView}
        apiStatus={apiStatus}
        overview={overview}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="main-shell">
        <Navbar
          activeView={activeView}
          apiStatus={apiStatus}
          loading={loading}
          mobileMenuOpen={mobileMenuOpen}
          onRefresh={() => fetchOverview({ force: true })}
          onOpenMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
        />

        <main style={{ flex: 1 }}>
          {activeView === 'overview' && (
            <>
              <HeroSection overview={overview} apiStatus={apiStatus} onNavigate={handleSelectView} />
              <StudentManager onDataChanged={() => fetchOverview({ force: true })} />
              <DevOpsDashboard
                overview={overview}
                history={history}
                loading={loading}
                error={error}
                errorCode={errorCode}
                lastSyncedAt={lastSyncedAt}
                onRefresh={() => fetchOverview({ force: true })}
              />
              <ProjectDetails />
            </>
          )}

          {activeView === 'students' && (
            <StudentManager onDataChanged={() => fetchOverview({ force: true })} />
          )}

          {activeView === 'dashboard' && (
            <DevOpsDashboard
              overview={overview}
              history={history}
              loading={loading}
              error={error}
              errorCode={errorCode}
              lastSyncedAt={lastSyncedAt}
              onRefresh={() => fetchOverview({ force: true })}
            />
          )}

          {activeView === 'details' && <ProjectDetails />}
        </main>

        <ContactFooter />
      </div>
    </div>
  );
}
