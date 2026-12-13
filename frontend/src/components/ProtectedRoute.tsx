import type { ReactNode } from "react";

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
    return <h1>Access Denied - Please log in</h1>;
  }

  if (!allowedRoles.includes(role)) {
    return <h1>403 - Access Denied</h1>;
  }

  return <>{children}</>;
}

export default ProtectedRoute;
