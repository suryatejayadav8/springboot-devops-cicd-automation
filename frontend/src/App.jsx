import React, { useCallback, useEffect, useState } from 'react';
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
  const [overview, setOverview] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const data = await devopsApi.getOverview();
      setOverview(data);
      setError('');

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
      setError(err.message || 'Unable to reach /api/devops/overview');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
    const timer = setInterval(fetchOverview, 5000);
    return () => clearInterval(timer);
  }, [fetchOverview]);

  const apiUp = overview?.application?.status === 'UP';

  return (
    <div>
      <Navbar activeView={activeView} onSelectView={setActiveView} apiUp={apiUp} />

      <main>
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
  );
}
