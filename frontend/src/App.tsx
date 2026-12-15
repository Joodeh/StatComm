import { useState } from "react";
import { Routes, Route } from "react-router";

// Login Page imports
import Login from "./login/Login";
import ResetPassword from "./login/ResetPassword";
import ForgotPassword from "./login/ForgotPassword";

// Doctor/Nurse imports
import MedicalDashboard from "./clinicians/MedicalDashboard";
import Ward from "./clinicians/Ward";
import Alerts from "./clinicians/Alerts";
import Staff from "./clinicians/Staff";

// Lab imports
import LabDashboard from "./lab/LabDashboard";
import Results from "./lab/Results";
import Sample from "./lab/Sample";

// Admin imports
import AdminDashboard from "./admin/AdminDashboard";

// Protected Route
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  const [role, setRole] = useState<string | null>(() => {
    const user = localStorage.getItem("user");
    return user ? JSON.parse(user).role : null;
  });

  const handleLogout = () => {
    localStorage.removeItem("user");
    setRole(null);
  };

  return (
    <Routes>
      {/* Authentication pages */}
      <Route path="/" element={<Login onLogin={setRole} />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* Doctor and Nurse Dashboard */}
      <Route
        element={
          <ProtectedRoute role={role} allowedRoles={["doctor", "nurse"]}>
            <MedicalDashboard onLogout={handleLogout} />
          </ProtectedRoute>
        }
      >
        <Route path="/clinicians/ward" element={<Ward />} />
        <Route path="/clinicians/staff" element={<Staff />} />
        <Route path="/clinicians/alerts" element={<Alerts />} />
      </Route>

      {/* Lab Dashboard */}
      <Route
        element={
          <ProtectedRoute role={role} allowedRoles={["lab"]}>
            <LabDashboard onLogout={handleLogout} />
          </ProtectedRoute>
        }
      >
        <Route path="/lab/samples" element={<Sample />} />
        <Route path="/lab/results" element={<Results />} />
        <Route path="/lab/staff" element={<Staff />} />
      </Route>

      {/* Admin Dashboard */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute role={role} allowedRoles={["admin"]}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default App;
