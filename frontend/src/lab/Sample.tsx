// TODO (for Sam): refactor your code to fit in this page.
import { useState } from "react";
type SampleRequest = {
  id: number;
  bedNumber: number;
  patient: string;
  test: string;
  doctor: string;
  requestedAt: string;
  status: "Collected" | "Testing" | "Ready";
};

function Sample() {
  // TODO: Hardcoded examples fetch later
  const [samples, setSamples] = useState<SampleRequest[]>([
    { id: 1, bedNumber: 11, patient: "SDray", test: "Blood test", doctor: "Dr Jawad", requestedAt: "2026-12-13T09:00", status: "Ready" },
    { id: 2, bedNumber: 12, patient: "MJawad", test: "Urine test", doctor: "Dr Sam", requestedAt: "2026-12-13T10:30", status: "Testing" },
    { id: 3, bedNumber: 13, patient: "Aloannou", test: "Allergy test", doctor: "Dr Arav", requestedAt: "2026-12-13T11:55", status: "Collected" },
  ]);
  const steps: SampleRequest["status"][] = ["Collected", "Testing", "Ready"];

  const [selectedSample, setSelectedSample] = useState<SampleRequest | null>(null);
  const [priority, setPriority] = useState("routine");
  const [summary, setSummary] = useState("");
  const [notes, setNotes] = useState("");
  const [leavingIds, setLeavingIds] = useState<number[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  function closePopup() {
    setSelectedSample(null);
    setPriority("routine");
    setSummary("");
    setNotes("");
    setErrorMessage("");
  }
  function showToast(message: string, type: "success" | "error") {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }
  function advanceStatus(id: number) {
    setSamples(
      samples.map((sample) => {
        if (sample.id !== id) return sample;

        const nextStep = steps[steps.indexOf(sample.status) + 1];
        if (nextStep === undefined) return sample;

        return { ...sample, status: nextStep };
      })
    );
  }
  async function handleSend() {
    if (selectedSample === null) return;

    if (summary === "") {
      setErrorMessage("Please add a summary before sending");
      return;
    }

    try {
      const response = await fetch("https://localhost:8000/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sampleId: selectedSample.id,
          patientName: selectedSample.patient,
          patientBed: selectedSample.bedNumber,
          testName: selectedSample.test,
          doctor: selectedSample.doctor,
          priority: priority,
          summary: summary,
          notes: notes,
        }),
      });

      if (response.ok) {
        const saved = await response.json();
        const time = new Date(saved.timeSent).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        const sentId = selectedSample.id;
        setLeavingIds([...leavingIds, sentId]);
        setTimeout(() => {
          setSamples((current) => current.filter((sample) => sample.id !== sentId));
        }, 500);
        showToast(`Results for ${selectedSample.patient} sent at ${time}`, "success");
        closePopup();
      } else {
        closePopup();
        showToast("The server rejected the results. Please try again.", "error");
      }
    } catch {
      closePopup();
      showToast("Could not connect to the server. Results were not sent.", "error");
    }
  }
  return (
    <div className="p-4">
      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-[60] rounded-lg px-6 py-3
            font-semibold shadow-md shadow-gray-950 border-2 border-black ${
            toast.type === "error" ? "bg-red-300" : "bg-green-300"
          }`}
        >
          {toast.message}
        </div>
      )}
      <div className="mb-6">
        <h1 className="text-4xl font-bold text-gray-800">Sample Queue</h1>
        <p className="text-xl text-gray-800 mt-2">
          Track requested samples and send results when they are ready
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {samples.length === 0 && (
          <p className="text-2xl text-gray-800">No samples waiting. The queue is clear!</p>
        )}
        {samples.map((sample) => (
          <div
            key={sample.id}
            className={`bg-gray-300 rounded-xl shadow-md transition-all duration-500 ${
              leavingIds.includes(sample.id) ? "opacity-0 scale-95" : "opacity-100"
            }`}
          >
            <div className="bg-gray-700 text-white px-5 py-4 rounded-t-xl">
              <h2 className="text-2xl">Sample # {sample.id}</h2>
            </div>

            <div className="p-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-800">Patient</p>
                  <p className="font-semibold">{sample.patient}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-800">Test</p>
                  <p className="font-semibold">{sample.test}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-800">Requested by</p>
                  <p className="font-semibold">{sample.doctor}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-800">Requested</p>
                  <p className="font-semibold">
                    {new Date(sample.requestedAt).toLocaleString([], {
                      day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>

              <div className="mt-5 border-t pt-4">
                <p className="text-sm text-gray-800 mb-2">Progress</p>
                <div className="flex flex-wrap gap-2">
                  {steps.map((step) => {
                    const stepIndex = steps.indexOf(step);
                    const currentIndex = steps.indexOf(sample.status);
                    const isDone = stepIndex <= currentIndex;
                    const isNext = stepIndex === currentIndex + 1;

                    return (
                      <button
                        key={step}
                        type="button"
                        disabled={!isNext}
                        onClick={() => advanceStatus(sample.id)}
                        aria-label={isNext ? `Mark as ${step}` : step}
                        className={`rounded-full border-2 px-3 py-1 text-sm transition duration-300
                          focus:outline-none focus:ring-2 focus:ring-black ${
                          isDone
                            ? "bg-gray-700 text-white"
                            : isNext
                              ? "bg-white text-gray-800 border-black hover:bg-gray-700 hover:text-white cursor-pointer"
                              : "bg-gray-100 text-gray-500 cursor-not-allowed"
                        }`}
                      >
                        {step}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-gray-700 mt-2">Click the next step to update progress.</p>                
              </div>
                <button
                  disabled={sample.status !== "Ready"}
                  onClick={() => setSelectedSample(sample)}
                  className="mt-5 rounded-md bg-black px-6 py-2 text-white font-semibold
                    hover:bg-gray-700 disabled:bg-gray-400 disabled:cursor-not-allowed
                    focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2
                    transition duration-300"
                >
                  Send results
                </button>
            </div>
          </div>
        ))}
      </div>
      {selectedSample && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
            className="bg-gray-300 rounded-xl shadow-md w-full max-w-lg"
          >
            <div className="bg-gray-700 text-white px-5 py-4 rounded-t-xl">
              <h2 id="dialog-title" className="text-2xl">
                Send results for {selectedSample.id} ({selectedSample.patient})
              </h2>
              <p className="text-sm text-gray-200">
                {selectedSample.test} · requested by {selectedSample.doctor}
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-5"
            >
              <label htmlFor="resultsFile" className="text-sm text-gray-800">Results file</label>
              <input
                id="resultsFile"
                type="file"
                className="block w-full mb-4 text-sm text-gray-800
                  file:mr-4 file:rounded-md file:border-0 file:bg-black file:px-6 file:py-2
                  file:text-white file:font-semibold file:cursor-pointer
                  hover:file:bg-gray-700 file:transition file:duration-300
                  focus:outline-none focus:ring-2 focus:ring-black rounded-md"
              />

              <p className="text-sm text-gray-800">Priority</p>
              <div className="flex gap-4 mb-4">
                {["routine", "urgent"].map((level) => (
                  <label key={level} className="flex items-center gap-2 font-semibold">
                    <input
                      type="radio"
                      name="priority"
                      value={level}
                      checked={priority === level}
                      onChange={() => setPriority(level)}
                    />
                    {level}
                  </label>
                ))}
              </div>

              <label htmlFor="summary" className="text-sm text-gray-800">Summary</label>
              <textarea
                id="summary"
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="bg-white w-full rounded-lg border border-black p-3 mb-4 shadow-md shadow-gray-950
                  hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-black focus:bg-gray-200
                  transition duration-300"
              />
              <label htmlFor="notes" className="text-sm text-gray-800">Notes (optional)</label>
              <textarea
                id="notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="bg-white w-full rounded-lg border border-black p-3 mb-4 shadow-md shadow-gray-950
                  hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-black focus:bg-gray-200
                  transition duration-300"
              />
              {errorMessage && <p className="text-red-700 font-semibold mb-4">{errorMessage}</p>}
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={closePopup}
                  className="rounded-md border border-black px-6 py-2 font-semibold
                    hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-black transition duration-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-black px-6 py-2 text-white font-semibold
                    hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-black
                    focus:ring-offset-2 transition duration-300"
                >
                  Send
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Sample;
