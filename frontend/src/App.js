import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';

// Auth Pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

// Organizer Pages
import OrganizerDashboard from './pages/organizer/OrganizerDashboard';
import CreateFormPage from './pages/organizer/CreateFormPage';
import MyFormsPage from './pages/organizer/MyFormsPage';
import FormSubmissionsPage from './pages/organizer/FormSubmissionsPage';

// Seeker Pages
import SeekerDashboard from './pages/seeker/SeekerDashboard';
import FormSubmissionPage from './pages/seeker/FormSubmissionPage';
import MySubmissionsPage from './pages/seeker/MySubmissionsPage';

import '@/App.css';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="App min-h-screen bg-gray-50">
          <Navbar />
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Organizer Routes */}
            <Route
              path="/organizer/dashboard"
              element={
                <ProtectedRoute requireRole="organizer">
                  <OrganizerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organizer/create-form"
              element={
                <ProtectedRoute requireRole="organizer">
                  <CreateFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organizer/forms"
              element={
                <ProtectedRoute requireRole="organizer">
                  <MyFormsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organizer/forms/:formId/submissions"
              element={
                <ProtectedRoute requireRole="organizer">
                  <FormSubmissionsPage />
                </ProtectedRoute>
              }
            />

            {/* Seeker Routes */}
            <Route
              path="/seeker/dashboard"
              element={
                <ProtectedRoute requireRole="seeker">
                  <SeekerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seeker/forms/:formId"
              element={
                <ProtectedRoute requireRole="seeker">
                  <FormSubmissionPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seeker/submissions"
              element={
                <ProtectedRoute requireRole="seeker">
                  <MySubmissionsPage />
                </ProtectedRoute>
              }
            />

            {/* Default Routes */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
