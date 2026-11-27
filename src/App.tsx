/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RouterProvider, useRouter } from './lib/router';
import { UserRole } from './shared/constants';
import { LandingPage } from './pages/LandingPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { StudentDashboard } from './pages/StudentDashboard';
import { SubmitComplaintPage } from './pages/SubmitComplaintPage';
import { MyComplaintsPage } from './pages/MyComplaintsPage';
import { ComplaintDetailPage } from './pages/ComplaintDetailPage';
import { ComplaintChatPage } from './pages/ComplaintChatPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { StaffComplaintsPage, StaffDashboard } from './pages/StaffPages';
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminComplaintsPage } from './pages/AdminComplaintsPage';
import { AdminStaffPage, AdminUsersPage } from './pages/AdminPeoplePages';
import { AdminAnalyticsPage } from './pages/AdminAnalyticsPage';
import { AdminFeedbackPage } from './pages/AdminFeedbackPage';

function getDefaultRouteForRole(role: UserRole): string {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'staff') return '/staff/dashboard';
  return '/student/dashboard';
}

function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}) {
  const { user, isLoadingSession } = useAuth();
  const { navigate } = useRouter();

  useEffect(() => {
    if (!isLoadingSession && !user) {
      navigate('/login', true);
    } else if (!isLoadingSession && user && !allowedRoles.includes(user.role)) {
      navigate(getDefaultRouteForRole(user.role), true);
    }
  }, [isLoadingSession, user, allowedRoles, navigate]);

  if (isLoadingSession) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 rounded-full border-2 border-blue-700 border-t-transparent animate-spin mx-auto" />
          <p className="text-xs font-medium text-slate-500">Loading CampusCare workspace...</p>
        </div>
      </div>
    );
  }

  if (!user || !allowedRoles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { path } = useRouter();
  const cleanPath = path.replace(/\/+$/, '') || '/';

  if (cleanPath === '/') {
    return <LandingPage />;
  }
  if (cleanPath === '/login') {
    return <LoginPage />;
  }
  if (cleanPath === '/register') {
    return <RegisterPage />;
  }

  // Student Routes
  if (cleanPath === '/student/dashboard') {
    return (
      <ProtectedRoute allowedRoles={['student']}>
        <StudentDashboard />
      </ProtectedRoute>
    );
  }
  if (cleanPath === '/student/submit') {
    return (
      <ProtectedRoute allowedRoles={['student']}>
        <SubmitComplaintPage />
      </ProtectedRoute>
    );
  }
  if (cleanPath === '/student/complaints') {
    return (
      <ProtectedRoute allowedRoles={['student']}>
        <MyComplaintsPage />
      </ProtectedRoute>
    );
  }

  // Staff Routes
  if (cleanPath === '/staff/dashboard') {
    return (
      <ProtectedRoute allowedRoles={['staff']}>
        <StaffDashboard />
      </ProtectedRoute>
    );
  }
  if (cleanPath === '/staff/complaints') {
    return (
      <ProtectedRoute allowedRoles={['staff']}>
        <StaffComplaintsPage />
      </ProtectedRoute>
    );
  }

  // Admin Routes
  if (cleanPath === '/admin/dashboard') {
    return (
      <ProtectedRoute allowedRoles={['admin']}>
        <AdminDashboard />
      </ProtectedRoute>
    );
  }
  if (cleanPath === '/admin/complaints') {
    return (
      <ProtectedRoute allowedRoles={['admin']}>
        <AdminComplaintsPage />
      </ProtectedRoute>
    );
  }
  if (cleanPath === '/admin/users') {
    return (
      <ProtectedRoute allowedRoles={['admin']}>
        <AdminUsersPage />
      </ProtectedRoute>
    );
  }
  if (cleanPath === '/admin/staff') {
    return (
      <ProtectedRoute allowedRoles={['admin']}>
        <AdminStaffPage />
      </ProtectedRoute>
    );
  }
  if (cleanPath === '/admin/analytics') {
    return (
      <ProtectedRoute allowedRoles={['admin']}>
        <AdminAnalyticsPage />
      </ProtectedRoute>
    );
  }
  if (cleanPath === '/admin/feedback') {
    return (
      <ProtectedRoute allowedRoles={['admin']}>
        <AdminFeedbackPage />
      </ProtectedRoute>
    );
  }

  // Shared Complaint Tracking & Chat Routes
  const chatMatch = cleanPath.match(/^\/complaints\/([^/]+)\/chat$/);
  if (chatMatch) {
    return (
      <ProtectedRoute allowedRoles={['student', 'staff', 'admin']}>
        <ComplaintChatPage complaintId={chatMatch[1]} />
      </ProtectedRoute>
    );
  }

  const detailMatch = cleanPath.match(/^\/complaints\/([^/]+)$/);
  if (detailMatch) {
    return (
      <ProtectedRoute allowedRoles={['student', 'staff', 'admin']}>
        <ComplaintDetailPage complaintId={detailMatch[1]} />
      </ProtectedRoute>
    );
  }

  if (cleanPath === '/notifications') {
    return (
      <ProtectedRoute allowedRoles={['student', 'staff', 'admin']}>
        <NotificationsPage />
      </ProtectedRoute>
    );
  }

  if (cleanPath === '/profile') {
    return (
      <ProtectedRoute allowedRoles={['student', 'staff', 'admin']}>
        <ProfilePage />
      </ProtectedRoute>
    );
  }

  return <LandingPage />;
}

export default function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </RouterProvider>
  );
}
