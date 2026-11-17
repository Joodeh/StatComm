import { useState } from "react";
import "./App.css";

function App() {
  // the dynamic states that constantly update which affect the presentation layer
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);

  // This is a simple async function to fetch from the FastAPI endpoint and handle error
  async function pingBackend() {
    setLoading(true);

    try {
      const res = await fetch("http://localhost:8000");
      const data = await res.json();
      setResponse(JSON.stringify(data));
    } catch {
      setResponse("Failed to connect to ur backend");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="container mx-auto p-4">
      <div className="flex flex-col justify-center items-center">
          {/* this is the button and simple boolean logic to display results */}
          <button
            type="button"
            className="p-2 bg-amber-300 border-amber-700 border-2 text-black shadow-md shadow-pink-950 hover:bg-amber-500 focus:bg-amber-500 hover:translate-y-1 active:-translate-y-3 transition duration-100 ease-in-out rounded-full h-16 w-40 my-6"
            onClick={pingBackend}
            disabled={loading}
          >
            {loading ? "Pinging..." : "Ping Backend"}
          </button>
          {response && <p>Response: {response} </p>}
      </div>
    </main>
  );
}

export default App;
