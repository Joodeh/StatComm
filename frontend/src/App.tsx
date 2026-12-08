import { Routes, Route } from "react-router";

import Login from "./login/Login";
import ResetPassword from "./login/ResetPassword";
import ForgotPassword from "./login/ForgotPassword";

import DoctorDashboard from "./clinicians/DoctorDashboard";
import LabDashboard from "./lab/LabDashboard";
import AdminDashboard from "./admin/AdminDashboard";
import Ward from "./clinicians/Ward";

function App() {
  return (
    <Routes>
      {/* Authentication pages */}
      <Route path="/" element={<Login />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/forgot-password" element={<ForgotPassword/>} />

      {/* Dashboard pages */}
      <Route path="/ward" element={<Ward />} />
      <Route path="/lab" element={<LabDashboard />} />
      <Route path="/admin" element={<AdminDashboard />} />
    </Routes>
  );
}

export default App;
