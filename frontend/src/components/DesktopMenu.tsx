import { NavLink, useNavigate } from "react-router";

// props:
// links (array): an array of menu link objects
// each object contains a label for displaying and a path to route to.
function DesktopMenu({
  links,
  onLogout,
}: {
  links: { label: string; path: string }[];
  onLogout: () => void;
}) {
  const navigate = useNavigate();

  return (
    <aside className="hidden md:flex flex-col w-64 bg-gray-700 text-white min-h-screen">
      <nav>
        <h2 className="text-2xl font-semibold mb-6 p-5">Menu</h2>

        <ul className="space-y-2">
          {links.map((link) => (
            <li key={link.path}>
              <NavLink
                to={link.path}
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
      </nav>
      <button
        onClick={() => {
          onLogout();
          navigate("/");
        }}
        className="
                rounded-2xl
                bg-black
                mt-auto
                px-8 py-3
                text-white
                font-bold
                hover:bg-gray-900
                focus:ring-2 focus:ring-black focus:bg-gray-900
                transition"
      >
        Sign out
      </button>
    </aside>
  );
}

export default DesktopMenu;
