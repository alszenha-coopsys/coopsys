import type { ReactElement } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "./useAuth";
import type { AppRole } from "./authTypes";

function roleHomePath(role: AppRole | null): string {
  if (role === "platform_admin") return "/platform-admin";
  if (role === "admin" || role === "viewer") return "/tenant/administration";
  return "/login";
}

export function AuthGate({
  allowedRoles,
  children,
}: {
  allowedRoles: AppRole[];
  children: ReactElement;
}) {
  const { user, role, loading } = useAuth();

  if (loading) {
    return <div style={{ padding: 16 }}>Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!role || !allowedRoles.includes(role)) {
    return <Navigate to={roleHomePath(role)} replace />;
  }

  return children;
}

export function HomeRedirect() {
  const { user, role, loading } = useAuth();

  if (loading) {
    return <div style={{ padding: 16 }}>Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={roleHomePath(role)} replace />;
}
