import { NavLink } from "react-router";
import { useState } from "react";

// TODO: Make the menus configurable with props later on so we can re-use the component for the lab dashboard
function MobileMenu() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <>
      {/*Mobile Menu*/}
      <div className="md:hidden bg-gray-800">
        <button
          className="text-white bg-gray-800 p-2 hover:bg-gray-600 focus:bg-gray-600 transition duration-300"
          aria-label="Toggle menu"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="1.5"
            stroke="currentColor"
            className="size-10"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3.75 5.25h16.5m-16.5 4.5h16.5m-16.5 4.5h16.5m-16.5 4.5h16.5"
            />
          </svg>
        </button>

        <nav
          className={`${
            isMenuOpen ? "block" : "hidden"
          } bg-gray-700 text-white rounded-b-lg`}
        >
          <h2 className="text-lg font-semibold mb-6 p-5">Navigation</h2>

          <ul className="space-y-2">
            <li>
              <NavLink
                to="/ward"
                onClick={() => setIsMenuOpen(false)}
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
                onClick={() => setIsMenuOpen(false)}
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
                onClick={() => setIsMenuOpen(false)}
                className={({ isActive }) =>
                  `block rounded-b-lg px-4 py-3 text-lg transition duration-300 ${
                    isActive
                      ? "bg-gray-800 text-white"
                      : " hover:bg-gray-600 focus:bg-gray-600"
                  }`
                }
              >
                Alerts
              </NavLink>
            </li>
          </ul>
        </nav>
      </div>
    </>
  );
}

export default MobileMenu;
