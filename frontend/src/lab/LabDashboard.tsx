import {useEffect, useState} from "react";

type LabResult = {
  patientName: string;
  patientBed: string;
  patientUrgent: string;
  timeSent: string;
};

function LabDashboard() {
  const [patientName, setPatientName] = useState("")
  const [patientBed, setPatientBed] = useState("")
  const [patientUrgent, setPatientUrgent] = useState("non-urgent");
  const [results, setResults] = useState<LabResult[]>([]);
  const [sucessMessage, setSucessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  function loadResults() {
    fetch("http://localhost:8000/results")
    .then((response) => response.json())
    .then((data) => setResults(data));
  }
  useEffect(() => {
    loadResults();
  }, []);
  async function handleSubmit() {
    if (patientName === "" || patientBed === "" ) {
      setErrorMessage("Fill all boxes before submitting");
      setSucessMessage("");
      return;
    }
    const response = await fetch("http://localhost:8000/results", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patientName: patientName,
        patientBed: patientBed,
        patientUrgent: patientUrgent,
      }),
    });
    
    if (response.ok) {
      setSucessMessage("Result for " + patientName + " sent")
      setErrorMessage("")
      loadResults();
    } else {
      setErrorMessage("Error sneding result check every box is filled");
      setSucessMessage("")
    }
  }
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-400 p-4">
      {/*Login Card*/}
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
          Lab Results
        </h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
        >
          <label htmlFor="patientName">Patient name</label>
          <input
            id="patientName"
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
            className="w-full rounded-md border border-black bg-transparent p-3 mb-4"
          />
        
          <label htmlFor="patientBed">Patient Bed</label>
          <input
            id="patientBed"
            value={patientBed}
            onChange={(e) => setPatientBed(e.target.value)}
            className="w-full rounded-md border border-black bg-transparent p-3 mb-4"
          />
          <p>Urgency</p>
          {["non-urgent", "medium-urgent", "highly-urgent"].map((level) => (
            <label key={level}>
              <input
                type="radio"
                name="urgency"
                value={level}
                checked={patientUrgent === level}
                onChange={() => setPatientUrgent(level)}
              />
              {level}
            </label>
          ))}
          {sucessMessage && <p className="text-green-800 mb-4">{sucessMessage}</p>}
          {errorMessage && <p className="text-red-700 mb-4">{errorMessage}</p>}
          <button
            type="submit"
            className="rounded-md bg-black px-8 py-3 text-white font-semibold hover:bg-gray-700"
          >
            Send result
          </button>
        </form>
        <h2 className="text-2x1 font-bold mt-10 mb-4">Sample queue</h2>
        <ul>
          {results.map((result, index) => (
            <li key={index} className="rounded-x1 border border-black p-4 mb-3">
              <p className="font-bold">{result.patientName} - Bed {result.patientBed}</p>
              <p>Urgency: {result.patientUrgent}</p>
              <p className="text-sm">Sent at {new Date(result.timeSent).toLocaleDateString([], { hour: "2-digit", minute: "2-digit"})}</p>
            </li>
          ))}
        </ul>

      </section>
    </main>
  );
}

export default LabDashboard;
