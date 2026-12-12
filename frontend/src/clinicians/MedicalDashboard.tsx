import { Outlet } from "react-router";

import Header from "../components/Header";
import Footer from "../components/Footer";
import MobileMenu from "../components/MobileMenu";
import DesktopMenu from "../components/DesktopMenu";

function MedicalDashboard() {
  // defining links prop to pass onto the menus
  const medicalLinks = [
  { label: "Ward", path: "/ward" },
  { label: "Staff", path: "/staff" },
  { label: "Alerts", path: "/alerts" },
];

  return (
    <div className="min-h-screen w-full">
      {/* Application Header */}
      <Header />
      <MobileMenu links={medicalLinks}/>
      {/* Application Body */}
      <div className="flex">
        <DesktopMenu links={medicalLinks} />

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

export default MedicalDashboard;
