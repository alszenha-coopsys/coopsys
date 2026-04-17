import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthGate, HomeRedirect } from "../auth/AuthRouting";
import LoginPage from "../auth/LoginPage";
import ClientsPage from "../platform/ClientsPage";
import PlatformAdminPage from "../platform/PlatformAdminPage";
import AcceptInvitePage from "../public/AcceptInvitePage";
import TenantAppShell from "../tenant/TenantAppShell";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/accept-invite" element={<AcceptInvitePage />} />

        <Route
          path="/tenant"
          element={
            <AuthGate allowedRoles={["platform_admin", "admin", "viewer"]}>
              <Navigate to="/tenant/dashboard" replace />
            </AuthGate>
          }
        />
        <Route
          path="/tenant/:module"
          element={
            <AuthGate allowedRoles={["platform_admin", "admin", "viewer"]}>
              <TenantAppShell />
            </AuthGate>
          }
        />

        <Route
          path="/platform-admin"
          element={
            <AuthGate allowedRoles={["platform_admin"]}>
              <PlatformAdminPage />
            </AuthGate>
          }
        />
        <Route
          path="/platform-admin/clients"
          element={
            <AuthGate allowedRoles={["platform_admin"]}>
              <ClientsPage />
            </AuthGate>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
