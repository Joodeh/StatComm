import { Outlet } from "react-router";

import Header from "../components/Header";
import Footer from "../components/Footer";
import MobileMenu from "../components/MobileMenu";
import DesktopMenu from "../components/DesktopMenu";

function MedicalDashboard() {
  return (
    <div className="min-h-screen w-full">
      {/* Application Header */}
      <Header />
      <MobileMenu />
      {/* Application Body */}
      <div className="flex">
        <DesktopMenu />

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
