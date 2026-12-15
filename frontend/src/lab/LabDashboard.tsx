import { Outlet } from "react-router";

import Header from "../components/Header";
import Footer from "../components/Footer";
import MobileMenu from "../components/MobileMenu";
import DesktopMenu from "../components/DesktopMenu";

function LabDashboard({ onLogout }: { onLogout: () => void }) {
  // defining links prop to pass onto the menus
  const medicalLinks = [
    { label: "Sample Queue", path: "/lab/samples" },
    { label: "Results", path: "/lab/results" },
    { label: "Staff", path: "/lab/staff" },
  ];

  return (
    <div className="min-h-screen w-full">
      {/* Application Header */}
      <Header />
      <MobileMenu links={medicalLinks} onLogout={onLogout} />
      {/* Application Body */}
      <div className="flex">
        <DesktopMenu links={medicalLinks} onLogout={onLogout} />

        {/* Main Page Content */}
        <main className="flex-1 p-6 min-w-0">
          <Outlet />
        </main>
      </div>

      {/* Application Footer */}
      <Footer />
    </div>
  );
}

export default LabDashboard;
