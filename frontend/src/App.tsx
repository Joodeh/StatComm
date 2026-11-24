import { Routes, Route } from "react-router";

import Login from "./login/Login";
import ResetPassword from "./login/ResetPassword";
import ForgotPassword from "./login/ForgotPassword";

import DoctorDashboard from "./doctor/DoctorDashboard";
import NurseDashboard from "./nurse/NurseDashboard";
import LabDashboard from "./lab/LabDashboard";
import AdminDashboard from "./admin/AdminDashboard";

function App() {
  return (
    <Routes>
      {/* Authentication pages */}
      <Route path="/" element={<Login />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/forgot-password" element={<ForgotPassword/>} />

      {/* Dashboard pages */}
      <Route path="/doctor" element={<DoctorDashboard />} />
      <Route path="/nurse" element={<NurseDashboard />} />
      <Route path="/lab" element={<LabDashboard />} />
      <Route path="/admin" element={<AdminDashboard />} />
    </Routes>
  );
}

export default App;
