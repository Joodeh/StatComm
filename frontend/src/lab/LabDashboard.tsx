import {useState} from "react";

function LabDashboard() {
  const [patientName, setPatientName] = useState("")
  const [patientBed, setPatientBed] = useState("")
  const [patientUrgent, setPatientUrgent] = useState("non-urgent");
  async function handleSubmit() {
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
      alert("Results Sent");
    } else {
      alert("ERROR")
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
          <button
            type="submit"
            className="rounded-md bg-black px-8 py-3 text-white font-semibold hover:bg-gray-700"
          >
            Send result
          </button>
        </form>

      </section>
    </main>
  );
}

export default LabDashboard;
