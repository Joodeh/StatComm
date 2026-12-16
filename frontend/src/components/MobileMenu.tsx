import { NavLink, useNavigate } from "react-router";
import { useState } from "react";

// props:
// links (array): an array of menu link objects
// each object contains a label for displaying and a path to route to.
function MobileMenu({
  links,
  onLogout,
}: {
  links: { label: string; path: string }[];
  onLogout: () => void;
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();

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
            isMenuOpen ? "flex flex-col" : "hidden"
          } bg-gray-700 text-white rounded-b-lg`}
        >
          <h2 className="text-2xl font-semibold mb-6 p-5">Menu</h2>

          <ul className="space-y-2">
            {links.map((link) => (
              <li key={link.path}>
                <NavLink
                  to={link.path}
                  onClick={() => setIsMenuOpen(false)}
                  className={({ isActive }) =>
                    `block px-4 py-3 text-lg transition duration-300 ${
                      isActive
                        ? "bg-gray-800 text-white"
                        : "hover:bg-gray-600 focus:bg-gray-600"
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <button
            onClick={() => {
              onLogout();
              setIsMenuOpen(false);
              navigate("/");
            }}
            className="
                rounded-3xl
                w-50
                h-15
                my-2
                mx-auto
                bg-black
                px-8 py-3
                text-white
                font-bold
                hover:bg-gray-900
                focus:ring-2 focus:ring-black focus:bg-gray-900
                transition"
          >
            Sign out
          </button>
        </nav>
      </div>
    </>
  );
}

export default MobileMenu;
