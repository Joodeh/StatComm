import { NavLink } from "react-router";

// TODO: Make the menus configurable with props later on so we can re-use the component for the lab dashboard
function DesktopMenu() {
  return (
    <aside className="hidden md:block w-64 bg-gray-700 text-white min-h-screen">
      <nav>
        <h2 className="text-2xl font-semibold mb-6 p-5">Menu</h2>

        {/* Navigation links will go here */}
        <ul className="space-y-2">
          <li>
            <NavLink
              to="/ward"
              className={({ isActive }) =>
                `block px-4 py-3 text-lg transition duration-300 ${
                  isActive
                    ? "bg-gray-800 text-white"
                    : "hover:bg-gray-600 focus:bg-gray-600"
                }`
              }
            >
              Ward
            </NavLink>
          </li>

          <li>
            <NavLink
              to="/staff"
              className={({ isActive }) =>
                `block px-4 py-3 text-lg transition duration-300 ${
                  isActive
                    ? "bg-gray-800 text-white"
                    : "hover:bg-gray-600 focus:bg-gray-600"
                }`
              }
            >
              Staff
            </NavLink>
          </li>

          <li>
            <NavLink
              to="/alerts"
              className={({ isActive }) =>
                `block px-4 py-3 text-lg transition duration-300 ${
                  isActive
                    ? "bg-gray-800 text-white"
                    : "hover:bg-gray-600 focus:bg-gray-600"
                }`
              }
            >
              Alerts
            </NavLink>
          </li>
        </ul>
      </nav>
    </aside>
  );
}

export default DesktopMenu;
