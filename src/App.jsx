import React, { useContext } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, AuthContext } from "./contexts/AuthContext";
import { ToastProvider } from "./contexts/ToastContext";
import LoginPage from "./pages/LoginPage";
import Dashboard from "./pages/Dashboard";
import AdminCenters from "./pages/AdminCenters";
import AdminReferrers from "./pages/AdminReferrers";
import AdminRadiology from "./pages/AdminRadiology";
import AdminPathology from "./pages/AdminPathology";
import AdminReceptionists from "./pages/AdminReceptionists";
import AdminPanel from "./pages/AdminPanel";
import AdminUsageLogs from "./pages/AdminUsageLogs";
import LoadingScreen from "./components/LoadingScreen";

function RequireAuth({ children, adminOnly = false }) {
  const { user, token } = useContext(AuthContext);
  // If there is no user but a token exists, we're likely still initializing
  // (AuthContext will call /auth/me). Don't redirect to login immediately;
  // show a lightweight loading state until the server response arrives.
  if (!user) {
    if (token) return <LoadingScreen message="Signing you in…" />;
    return <Navigate to="/login" replace />;
  }
  if (adminOnly && user.role !== "admin") return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={
          <RequireAuth>
            <Dashboard />
          </RequireAuth>
        } />
        <Route path="/admin" element={
          <RequireAuth adminOnly={true}>
            <AdminPanel />
          </RequireAuth>
        } />
        <Route path="/admin/centers" element={
          <RequireAuth adminOnly={true}>
            <AdminCenters />
          </RequireAuth>
        } />
        <Route path="/admin/referrers" element={
          <RequireAuth adminOnly={true}>
            <AdminReferrers />
          </RequireAuth>
        } />
        <Route path="/admin/radiology" element={
          <RequireAuth adminOnly={true}>
            <AdminRadiology />
          </RequireAuth>
        } />
        <Route path="/admin/pathology" element={
          <RequireAuth adminOnly={true}>
            <AdminPathology />
          </RequireAuth>
        } />
        <Route path="/admin/receptionists" element={
          <RequireAuth adminOnly={true}>
            <AdminReceptionists />
          </RequireAuth>
        } />
        <Route path="/admin/usage-logs" element={
          <RequireAuth adminOnly={true}>
            <AdminUsageLogs />
          </RequireAuth>
        } />
      </Routes>
      </AuthProvider>
    </ToastProvider>
  );
}