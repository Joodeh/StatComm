import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router";

import Header from "../components/Header";
import Footer from "../components/Footer";

import { API } from "../api";

const HOME_PAGE: Record<string, string> = {
  doctor: "/clinicians/ward",
  nurse: "/clinicians/ward",
  lab: "/lab/samples",
  admin: "/admin",
};

type LoginProps = {
  onLogin: (role: string) => void;
};

function Login({ onLogin }: LoginProps) {
  const [role, setRole] = useState("doctor");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  //success message from resetpassword
  const location = useLocation();
  const message = location.state?.message;

  const OPTIONS = ["doctor", "nurse", "lab", "admin"];

  const navigate = useNavigate();

  async function handleSubmit() {
    setError("");

    try {
      const response = await fetch(`${API}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role }),
      });

      if (response.status === 401) {
        setError("Incorrect email, password or role.");
        return;
      }

      if (response.status === 422) {
        setError("Please check the information you entered.");
        return;
      }

      if (!response.ok) {
        setError("Something went wrong. Please try again.");
        return;
      }

      const user = await response.json();
      const homePage = HOME_PAGE[user.role];

      if (!homePage) {
        setError("Invalid user role.");
        return;
      }

      localStorage.setItem("user", JSON.stringify(user));
      onLogin(user.role);
      navigate(homePage);
    } catch {
      setError("Cannot reach the server. Please check your connection.");
    }
  }

  return (
    <>
      <Header />

      <main className="min-h-screen flex items-center justify-center bg-gray-400 p-4">
        <section className="w-full max-w-2xl lg:max-w-4xl rounded-3xl bg-gray-300 shadow-black shadow-md p-6">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-semibold text-center mb-10">
            Sign In
          </h1>

          {error && (
            <p className="max-w-2xl mx-auto mb-6 rounded-md border-2 border-red-700 bg-red-200 p-4 text-center text-red-900">
              {error}
            </p>
          )}

          {message && (
            <p className="mb-6 rounded-md border-2 border-green-700 bg-green-200 p-4 text-center text-green-900">
              {message}
            </p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
            className="max-w-2xl mx-auto"
          >
            <p className="flex justify-center text-lg md:text-xl font-bold mb-4">
              Role:
            </p>

            <div className="mb-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
              {OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setRole(option)}
                  aria-pressed={role === option}
                  className={`
                    rounded-full border border-black w-full mx-auto
                    max-w-2xs p-4 text-xs outline-none font-bold
                    transition focus:ring-2 focus:ring-black
                    ${
                      role === option
                        ? "bg-black text-white"
                        : "bg-transparent text-black hover:bg-gray-400"
                    }
                  `}
                >
                  {option.charAt(0).toUpperCase() + option.slice(1)}
                </button>
              ))}
            </div>

            <input
              id="email"
              name="email"
              autoComplete="username"
              type="email"
              placeholder="Email"
              pattern="[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}"
              title="Please enter your valid email address (e.g. user@example.com)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-md border border-black bg-transparent p-4 mb-6 md:mb-10 outline-none focus:ring-2 focus:ring-black focus:bg-gray-400 hover:bg-gray-400 hover:ring-2 hover:ring-black transition"
            />

            <input
              id="password"
              name="password"
              autoComplete="current-password"
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-md border border-black bg-transparent px-4 py-4 mb-3 outline-none focus:ring-2 focus:ring-black focus:bg-gray-400 hover:bg-gray-400 hover:ring-2 hover:ring-black transition"
            />

            <div className="flex flex-col items-center gap-8">
              <button
                type="submit"
                className="rounded-md bg-black px-8 py-3 text-white font-semibold hover:bg-gray-700 focus:ring-2 focus:ring-black focus:bg-gray-700 transition"
              >
                Sign in
              </button>

              <Link
                to="/forgot-password"
                className="rounded-md bg-black px-4 py-2 text-white text-sm font-semibold hover:bg-gray-700 focus:ring-2 focus:ring-black focus:bg-gray-700 transition"
              >
                Forgot password?
              </Link>
            </div>
          </form>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Login;
