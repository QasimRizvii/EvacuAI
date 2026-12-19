import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { EvacuProvider } from './context/EvacuContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { WatchDemoModal } from './components/ui/WatchDemoModal';
import { HomePage } from './pages/HomePage';
import { Demo3DPage } from './pages/Demo3DPage';
import { LiveNavigationPage } from './pages/LiveNavigationPage';
import { RoutesPage } from './pages/RoutesPage';
import { DashboardPage } from './pages/DashboardPage';
import { BuildingsPage } from './pages/BuildingsPage';
import { OwnerPortalPage } from './pages/OwnerPortalPage';

export function App() {
  return (
    <ThemeProvider>
      <EvacuProvider>
        <BrowserRouter>
          <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-[#050911] dark:text-white">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/demo" element={<Demo3DPage />} />
                <Route path="/navigate" element={<LiveNavigationPage />} />
                <Route path="/routes" element={<RoutesPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/buildings" element={<BuildingsPage />} />
                <Route path="/owner" element={<OwnerPortalPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Footer />
            <WatchDemoModal />
          </div>
        </BrowserRouter>
      </EvacuProvider>
    </ThemeProvider>
  );
}

export default App;

