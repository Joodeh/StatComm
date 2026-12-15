import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";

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

  const location = useLocation();
  const navigate = useNavigate();

  const [showAccessDenied, setShowAccessDenied] = useState(
  () => Boolean(location.state?.accessDenied)
);

  useEffect(() => {
    if (location.state?.accessDenied) {
      navigate(location.pathname, {
        replace: true,
        state: null,
      });
    }
  }, [location, navigate]);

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
          {showAccessDenied && (
            <div className="bg-gray-300 rounded-3xl shadow-md shadow-black p-6 mb-6 text-center">
              <h2 className="text-2xl font-semibold mb-3">
                Access Denied
              </h2>

              <p>
                You do not have permission to view that page.
                You have been redirected to your dashboard.
              </p>

              <button
                onClick={() => setShowAccessDenied(false)}
                className="mt-4 px-4 py-2 bg-gray-700 text-white rounded-lg"
              >
                Close
              </button>
            </div>
          )}

          <Outlet />
        </main>
      </div>

      {/* Application Footer */}
      <Footer />
    </div>
  );
}

export default LabDashboard;
