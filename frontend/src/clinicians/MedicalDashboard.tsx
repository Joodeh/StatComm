import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";

import Header from "../components/Header";
import Footer from "../components/Footer";
import MobileMenu from "../components/MobileMenu";
import DesktopMenu from "../components/DesktopMenu";
import AlertToast from "./components/AlertToast";

function MedicalDashboard({ onLogout }: { onLogout: () => void }) {
  const medicalLinks = [
    { label: "Ward", path: "/clinicians/ward" },
    { label: "Staff", path: "/clinicians/staff" },
    { label: "Alerts", path: "/clinicians/alerts" },
  ];

  const location = useLocation();
  const navigate = useNavigate();

  const [showAccessDenied, setShowAccessDenied] = useState(false);

  useEffect(() => {
    if (location.state?.accessDenied) {
      setShowAccessDenied(true);

      navigate(location.pathname, {
        replace: true,
        state: null,
      });
    }
  }, [location, navigate]);

  return (
    <div className="min-h-screen w-full">
      <Header />
      <AlertToast />

      <MobileMenu links={medicalLinks} onLogout={onLogout} />

      <div className="flex">
        <DesktopMenu links={medicalLinks} onLogout={onLogout} />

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

      <Footer />
    </div>
  );
}

export default MedicalDashboard;
