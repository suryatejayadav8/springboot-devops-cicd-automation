import React, { useCallback, useEffect, useState } from 'react';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import StudentManager from './components/StudentManager';
import DevOpsDashboard from './components/DevOpsDashboard';
import ProjectDetails from './components/ProjectDetails';
import ContactFooter from './components/ContactFooter';
import { devopsApi } from './api/client';

const MAX_HISTORY_POINTS = 15;

export default function App() {
  const [activeView, setActiveView] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [overview, setOverview] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasCheckedApi, setHasCheckedApi] = useState(false);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const data = await devopsApi.getOverview();
      setOverview(data);
      setError('');
      setHasCheckedApi(true);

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
      setOverview(null);
      setError(err.message || 'Unable to reach /api/devops/overview');
      setHasCheckedApi(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
    const timer = setInterval(fetchOverview, 10000);
    return () => clearInterval(timer);
  }, [fetchOverview]);

  const apiStatus = !hasCheckedApi
    ? 'CHECKING'
    : overview?.application?.status === 'UP'
    ? 'UP'
    : 'OFFLINE';

  return (
    <div className="app-shell">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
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
          onRefresh={fetchOverview}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main style={{ flex: 1 }}>
          {activeView === 'overview' && (
            <>
              <HeroSection overview={overview} onNavigate={setActiveView} />
              <StudentManager onDataChanged={fetchOverview} />
              <DevOpsDashboard
                overview={overview}
                history={history}
                loading={loading}
                error={error}
                onRefresh={fetchOverview}
              />
              <ProjectDetails />
            </>
          )}

          {activeView === 'students' && <StudentManager onDataChanged={fetchOverview} />}

          {activeView === 'dashboard' && (
            <DevOpsDashboard
              overview={overview}
              history={history}
              loading={loading}
              error={error}
              onRefresh={fetchOverview}
            />
          )}

          {activeView === 'details' && <ProjectDetails />}
        </main>

        <ContactFooter />
      </div>
    </div>
  );
}
