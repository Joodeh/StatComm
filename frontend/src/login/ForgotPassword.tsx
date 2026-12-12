import { useState } from "react";
import { Link, useNavigate } from "react-router";

import Header from "../components/Header";
import Footer from "../components/Footer";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const navigate = useNavigate();

  function handleSubmit() {
    navigate("/reset-password");
  }

  return (
    <>
      <Header />
      <main className="min-h-screen flex items-center justify-center bg-gray-400 p-4">
        {/*Forgot Password Card*/}
        <section
          className="
        w-full
        max-w-2xl
        lg:max-w-4xl
        rounded-3xl
        bg-gray-300
        shadow-black
        shadow-md
        p-6
      "
        >
          <h1
            className="
          text-3xl
          md:text-4xl
          lg:text-5xl
          font-semibold
          text-center
          mb-10
        "
          >
            Forgot Password
          </h1>

          {/*Form Input*/}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
            className="max-w-2xl mx-auto"
          >
            <p className="flex justify-center text-lg md:text-xl font-bold mb-4">
              Enter your email for recovery:
            </p>

            {/* Email */}
            <input
              id="email"
              name="email"
              autoComplete="username"
              type="email"
              placeholder="Email"
              pattern="[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}"
              title="Please enter a valid email address (e.g. user@example.com)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="
              w-full
              rounded-md
              border border-black
              bg-transparent
              p-4
              mb-6 md:mb-10
              outline-none
              focus:ring-2 focus:ring-black focus:bg-gray-400
              hover:bg-gray-400 hover:ring-2 hover:ring-black
              transition
              
            "
            />

            {/* Submit */}
            <div className="flex flex-col items-center gap-5">
              <button
                type="submit"
                className="
                rounded-md
                bg-black
                px-8 py-3
                text-white
                font-semibold
                hover:bg-gray-700
                focus:ring-2 focus:ring-black focus:bg-gray-700
                transition
              "
              >
                Confirm
              </button>

              {/*Back button*/}
              <Link
                to="/"
                className="
                rounded-md
                bg-black
                px-4 py-2
                text-white
                text-lg
                font-semibold
                hover:bg-gray-700
                focus:ring-2 focus:ring-black focus:bg-gray-700
                transition"
              >
                Back
              </Link>
            </div>
          </form>
        </section>
      </main>
      <Footer />
    </>
  );
}

export default ForgotPassword;
