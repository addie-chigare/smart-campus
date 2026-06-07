import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import { SyncProvider } from './context/SyncContext';

// Import CSS
import 'bootstrap/dist/css/bootstrap.min.css';
import './index.css';

// Components & Pages
import Navigation from './components/Navigation';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import AttendanceMark from './pages/AttendanceMark';
import AttendanceReport from './pages/AttendanceReport';
import ExamSetup from './pages/ExamSetup';
import MarksEntry from './pages/MarksEntry';
import Marksheet from './pages/Marksheet';
import Settings from './pages/Settings';

// Protected Route Helper Component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <div 
        className="d-flex align-items-center justify-content-center text-muted" 
        style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}
      >
        <h4>Verifying Credentials...</h4>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

function AppContent() {
  return (
    <Router>
      <div className="d-flex flex-column" style={{ minHeight: '100vh' }}>
        <Navigation />
        <main className="flex-grow-1 py-4">
          <Routes>
            <Route path="/login" element={<Login />} />
            
            <Route path="/" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            
            <Route path="/students" element={
              <ProtectedRoute>
                <Students />
              </ProtectedRoute>
            } />
            
            <Route path="/attendance" element={
              <ProtectedRoute>
                <AttendanceMark />
              </ProtectedRoute>
            } />
            
            <Route path="/attendance-report" element={
              <ProtectedRoute>
                <AttendanceReport />
              </ProtectedRoute>
            } />
            
            <Route path="/exam-setup" element={
              <ProtectedRoute>
                <ExamSetup />
              </ProtectedRoute>
            } />
            
            <Route path="/marks-entry" element={
              <ProtectedRoute>
                <MarksEntry />
              </ProtectedRoute>
            } />
            
            <Route path="/marksheet/:studentId" element={
              <ProtectedRoute>
                <Marksheet />
              </ProtectedRoute>
            } />
            
            <Route path="/settings" element={
              <ProtectedRoute>
                <Settings />
              </ProtectedRoute>
            } />
            
            {/* Fallback redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

function App() {
  return (
    <AuthProvider>
      <SyncProvider>
        <AppContent />
      </SyncProvider>
    </AuthProvider>
  );
}

export default App;
