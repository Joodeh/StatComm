import type { ReactNode } from "react";
import { Navigate } from "react-router";

type ProtectedRouteProps = {
  role: string | null;
  allowedRoles: string[];
  children: ReactNode;
};

function ProtectedRoute({
  role,
  allowedRoles,
  children,
}: ProtectedRouteProps) {
  if (!role) {
    return <Navigate to="/" replace />;
  }

  if (!allowedRoles.includes(role)) {
    let homePage = "/";

    if (role === "doctor" || role === "nurse") {
      homePage = "/clinicians/ward";
    } else if (role === "lab") {
      homePage = "/lab/samples";
    } else if (role === "admin") {
      homePage = "/admin";
    }

    return (
      <Navigate
        to={homePage}
        replace
        state={{ accessDenied: true }}
      />
    );
  }

  return <>{children}</>;
}

export default ProtectedRoute;
