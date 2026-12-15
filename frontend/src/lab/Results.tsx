import { useEffect, useState } from "react";
import { API } from "../api";

interface LabResult {
  result_id: number;
  bed_number: number;
  patient_initials: string;
  patient_age: number;
  urgency: string;
  summary: string;
  created_at: string;
  covering_doctor: string | null;
  covering_nurse: string | null;
  alerts_sent: number;
  acknowledged: boolean;
  unrouted: boolean;
  unrouted_reason: string | null;
}

interface Staff {
  id: number;
  name: string;
  role: string;
  on_shift: boolean;
}

function Results() {
  const [results, setResults] = useState<LabResult[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [expanded, setExpanded] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [staffError, setStaffError] = useState("");

  useEffect(() => {
    let active = true;
    let refreshing = false;
    const controller = new AbortController();

    async function fetchData() {
      if (refreshing) return;
      refreshing = true;

      try {
        const [resultsResponse, staffResponse] =
          await Promise.allSettled([
            fetch(`${API}/lab-results`, {
              signal: controller.signal,
            }),
            fetch(`${API}/staff`, {
              signal: controller.signal,
            }),
          ]);

        if (!active) return;

        if (
          resultsResponse.status === "fulfilled" &&
          resultsResponse.value.ok
        ) {
          const data: LabResult[] =
            await resultsResponse.value.json();

          if (active) {
            setResults(data);
            setError("");
          }
        } else {
          setError("Unable to refresh lab results.");
        }

        if (
          staffResponse.status === "fulfilled" &&
          staffResponse.value.ok
        ) {
          const data: Staff[] =
            await staffResponse.value.json();

          if (active) {
            setStaff(data);
            setStaffError("");
          }
        } else {
          setStaff([]);
          setStaffError("Current shift information unavailable.");
        }
      } catch {
        if (active) {
          setError("Unable to load current results.");
          setStaff([]);
          setStaffError("Current shift information unavailable.");
        }
      } finally {
        refreshing = false;

        if (active) {
          setLoading(false);
        }
      }
    }

    fetchData();

    const interval = window.setInterval(fetchData, 5000);

    return () => {
      active = false;
      controller.abort();
      window.clearInterval(interval);
    };
  }, []);

  function toggleRota(resultId: number) {
    setExpanded((previous) =>
      previous.includes(resultId)
        ? previous.filter((id) => id !== resultId)
        : [...previous, resultId]
    );
  }

  function getShiftStatus(
    name: string | null,
    role: string
  ) {
    if (!name) return "Not assigned";

    const matches = staff.filter(
      (member) =>
        member.name === name && member.role === role
    );

    if (matches.length !== 1) {
      return "Shift unknown";
    }

    return matches[0].on_shift
      ? "On shift"
      : "Off shift";
  }

  function getPriority(urgency: string) {
    switch (urgency) {
      case "non-urgent":
        return {
          label: "Routine",
          colour: "bg-green-100 text-green-800",
        };

      case "medium-urgent":
        return {
          label: "Medium Urgency",
          colour: "bg-orange-100 text-orange-800",
        };

      case "highly-urgent":
        return {
          label: "Highly Urgent",
          colour: "bg-red-100 text-red-800",
        };

      default:
        return {
          label: urgency || "Unknown",
          colour: "bg-gray-100 text-gray-800",
        };
    }
  }

  function shiftColour(status: string) {
    if (status === "On shift") {
      return "text-green-700";
    }

    if (status === "Off shift") {
      return "text-red-700";
    }

    return "text-gray-600";
  }

  return (
    <main className="min-h-screen bg-gray-400 p-4 md:p-8">
      <section className="w-full max-w-6xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-semibold text-center mb-8">
          Results
        </h1>

        {loading && (
          <p className="text-center">
            Loading results...
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="bg-red-100 text-red-800 rounded-xl p-4 mb-4"
          >
            {error} Displayed information may be outdated.
          </p>
        )}

        {!loading && !error && results.length === 0 && (
          <div className="bg-gray-300 rounded-2xl shadow-md p-8 text-center">
            <p className="text-lg font-semibold">
              No lab results available
            </p>
            <p className="mt-2">
              Submitted lab results will appear here.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...results]
            .sort((a, b) => b.result_id - a.result_id)
            .map((result) => {
              const priority = getPriority(result.urgency);

              const doctorStatus = getShiftStatus(
                result.covering_doctor,
                "doctor"
              );

              const nurseStatus = getShiftStatus(
                result.covering_nurse,
                "nurse"
              );

              const isExpanded = expanded.includes(
                result.result_id
              );

              return (
                <article
                  key={result.result_id}
                  className="bg-gray-300 rounded-2xl shadow-md overflow-hidden"
                >
                  <header className="bg-gray-700 text-white p-5 flex justify-between items-center gap-3 flex-wrap">
                    <h2 className="text-2xl font-semibold">
                      Bed {result.bed_number}
                    </h2>

                    <span
                      className={`px-3 py-1 rounded-full text-sm font-semibold ${
                        result.acknowledged
                          ? "bg-green-200 text-green-900"
                          : "bg-orange-200 text-orange-900"
                      }`}
                    >
                      {result.acknowledged
                        ? "Acknowledged"
                        : "Awaiting acknowledgement"}
                    </span>
                  </header>

                  <div className="p-6">
                    <div className="grid grid-cols-2 gap-5">
                      <div>
                        <p className="text-gray-700">
                          Patient
                        </p>
                        <p className="font-semibold text-lg">
                          {result.patient_initials}
                        </p>
                      </div>

                      <div>
                        <p className="text-gray-700">
                          Age
                        </p>
                        <p className="font-semibold text-lg">
                          {result.patient_age}
                        </p>
                      </div>

                      <div>
                        <p className="text-gray-700">
                          Doctor
                        </p>
                        <p className="font-semibold">
                          {result.covering_doctor ||
                            "Not assigned"}
                        </p>
                      </div>

                      <div>
                        <p className="text-gray-700">
                          Priority
                        </p>
                        <span
                          className={`inline-block mt-1 px-3 py-1 rounded-full text-sm font-semibold ${priority.colour}`}
                        >
                          {priority.label}
                        </span>
                      </div>
                    </div>

                    <hr className="border-gray-500 my-5" />

                    <div>
                      <p className="text-gray-700 mb-2">
                        Result summary
                      </p>

                      <p className="bg-gray-100 rounded-lg p-3 break-words whitespace-pre-wrap">
                        {result.summary ||
                          "No summary provided"}
                      </p>
                    </div>

                    <p className="text-sm text-gray-700 mt-4">
                      Alerts sent: {result.alerts_sent}
                    </p>

                    {result.unrouted && (
                      <div className="bg-red-100 text-red-800 rounded-lg p-3 mt-4">
                        <p className="font-semibold">
                          Routing warning
                        </p>
                        <p className="text-sm">
                          {result.unrouted_reason ||
                            "Result could not be routed successfully."}
                        </p>
                      </div>
                    )}

                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        toggleRota(result.result_id)
                      }
                      className="bg-black text-white rounded-lg px-5 py-3 mt-5 font-semibold hover:bg-gray-800"
                    >
                      {isExpanded ? "Hide rota" : "View rota"}
                    </button>

                    {isExpanded && (
                      <div className="bg-gray-200 rounded-xl p-4 mt-4">
                        <h3 className="font-semibold text-lg mb-3">
                          Current Rota
                        </h3>

                        {staffError && (
                          <p className="text-red-700 text-sm mb-3">
                            {staffError}
                          </p>
                        )}

                        <div className="flex justify-between items-center gap-3 mb-3">
                          <div>
                            <p className="text-sm text-gray-600">
                              Doctor
                            </p>
                            <p className="font-semibold">
                              {result.covering_doctor ||
                                "Not assigned"}
                            </p>
                          </div>

                          <span
                            className={`font-semibold text-sm ${shiftColour(
                              doctorStatus
                            )}`}
                          >
                            {doctorStatus}
                          </span>
                        </div>

                        <div className="flex justify-between items-center gap-3">
                          <div>
                            <p className="text-sm text-gray-600">
                              Nurse
                            </p>
                            <p className="font-semibold">
                              {result.covering_nurse ||
                                "Not assigned"}
                            </p>
                          </div>

                          <span
                            className={`font-semibold text-sm ${shiftColour(
                              nurseStatus
                            )}`}
                          >
                            {nurseStatus}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
        </div>
      </section>
    </main>
  );
}

export default Results;