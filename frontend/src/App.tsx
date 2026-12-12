import { Routes, Route } from "react-router";

// Login Page imports
import Login from "./login/Login";
import ResetPassword from "./login/ResetPassword";
import ForgotPassword from "./login/ForgotPassword";

// Doctor/Nurse immports (Staff page shared by lab)
import MedicalDashboard from "./clinicians/MedicalDashboard";
import Ward from "./clinicians/Ward";
import Alerts from "./clinicians/Alerts";
import Staff from "./clinicians/Staff";

// Lab imports
import LabDashboard from "./lab/LabDashboard";

// Admin imports
import AdminDashboard from "./admin/AdminDashboard";

function App() {
  return (
    <Routes>
      {/* Authentication pages */}
      <Route path="/" element={<Login />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* Dashboard pages */}
      <Route element={<MedicalDashboard />}>
        <Route path="/ward" element={<Ward />} />
        <Route path="/staff" element={<Staff />} />
        <Route path="/alerts" element={<Alerts />} />
      </Route>

      <Route path="/lab" element={<LabDashboard />} />
      <Route path="/admin" element={<AdminDashboard />} />
    </Routes>
  );
}

export default App;
