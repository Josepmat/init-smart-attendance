import React, { useState, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';

// Components
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';

// Lazy-loaded Pages for instant initial page loads
const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Meetings = lazy(() => import('./pages/Meetings'));
const Members = lazy(() => import('./pages/Members'));
const AttendanceLogs = lazy(() => import('./pages/AttendanceLogs'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Settings = lazy(() => import('./pages/Settings'));
const AttendanceForm = lazy(() => import('./pages/AttendanceForm'));

// Fallback spinner while dynamic chunks are loaded
const PageLoader: React.FC = () => (
  <div style={spinnerContainerStyle}>
    <div style={spinnerStyle} />
  </div>
);

// Protected Route Guard
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading, ensureAuthInitialized } = useAuth();

  React.useEffect(() => {
    ensureAuthInitialized();
  }, [ensureAuthInitialized]);
  
  if (loading) {
    return <PageLoader />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

// Main Admin Layout Wrapper
const AdminLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  // Get current page header title based on path
  const getPageTitle = (pathname: string) => {
    switch (pathname) {
      case '/': return 'Dashboard Overview';
      case '/meetings': return 'Meeting Management';
      case '/members': return 'Association Roster';
      case '/logs': return 'Attendance Records';
      case '/analytics': return 'Monthly Report & Charts';
      case '/settings': return 'System Settings';
      default: return 'init() System';
    }
  };

  return (
    <div className={`admin-layout ${sidebarOpen ? 'sidebar-open' : ''}`}>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      
      <div className="admin-main">
        <Header onMenuToggle={() => setSidebarOpen(true)} title={getPageTitle(location.pathname)} />
        <main className="admin-content">
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/meetings" element={<Meetings />} />
              <Route path="/members" element={<Members />} />
              <Route path="/logs" element={<AttendanceLogs />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  );
};

export const AppContent: React.FC = () => {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public Attendance scanner endpoint - no login required */}
          <Route path="/attendance/:meetingId" element={<AttendanceForm />} />
          
          {/* Admin Login */}
          <Route path="/login" element={<Login />} />
          
          {/* Guarded Admin Dashboard Routes */}
          <Route 
            path="/*" 
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            } 
          />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;

// Spinning loading styles
const spinnerContainerStyle: React.CSSProperties = {
  display: 'flex',
  height: '100vh',
  width: '100vw',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: '#0B0B0B'
};

const spinnerStyle: React.CSSProperties = {
  width: '40px',
  height: '40px',
  border: '3px solid rgba(0, 255, 136, 0.1)',
  borderTopColor: 'var(--primary)',
  borderRadius: '50%',
  animation: 'spin 1s linear infinite'
};

if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.innerHTML = `
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `;
  document.head.appendChild(style);
}
