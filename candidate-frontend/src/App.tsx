import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import CandidateDashboard from './landing_dashboard/pages/CandidateDashboard';
import ChallengePlayPage from './challenge_play/pages/ChallengePlayPage';
import JobDetailsPage from './pages/JobDetailsPage';
import CompanyDetailsPage from './pages/CompanyDetailsPage';
import LoginPage from './pages/Login';
import RegisterPage from './pages/Register';
import { UserProvider } from './contexts/UserContext';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';

function App() {
  return (
    <Router>
      <AuthProvider>
        <UserProvider>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            
            {/* Protected routes */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <CandidateDashboard />
              </ProtectedRoute>
            } />
            <Route path="/play" element={
              <ProtectedRoute>
                <ChallengePlayPage />
              </ProtectedRoute>
            } />
            <Route path="/job/:jobId" element={
              <ProtectedRoute>
                <JobDetailsPage />
              </ProtectedRoute>
            } />
            <Route path="/company/:companyName" element={
              <ProtectedRoute>
                <CompanyDetailsPage />
              </ProtectedRoute>
            } />
            <Route path="/debug/*" element={
              <ProtectedRoute>
                <CandidateDashboard />
              </ProtectedRoute>
            } />
          </Routes>
        </UserProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;