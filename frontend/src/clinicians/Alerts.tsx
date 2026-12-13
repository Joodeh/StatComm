import { useEffect, useState } from "react";

const API = "http://localhost:8000";

type User = {
  id: number;
  name: string;
  role: string;
};

function currentUser(): User | null {
  const stored = localStorage.getItem("user");
  return stored ? JSON.parse(stored) : null;
}

type Alert = {
  id: number;
  result_id: number;
  bed_number: number;
  patient_initials: string | null;
  urgency: string;
  summary: string | null;
  reason: string;
  status: string;
  created_at: string;
  acknowledged_at: string | null;
  response_seconds: number | null;
  resend_count: number;
};

function urgencyStyle(urgency: string) {
  if (urgency === "highly-urgent") return "bg-red-300";
  if (urgency === "medium-urgent") return "bg-yellow-200";
  return "bg-gray-100 text-gray-700";
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Alerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [error, setError] = useState("");
  const user = currentUser();

  useEffect(() => {
    if (user === null) return;

    async function loadAlerts() {
      try {
        const response = await fetch(`${API}/alerts?staff_id=${user!.id}`);
        if (!response.ok) throw new Error("Could not load alerts");
        setAlerts(await response.json());
        setError("");
      } catch {
        setError("Cannot reach the server. Is the backend running?");
      }
    }

    loadAlerts();
    const timer = setInterval(loadAlerts, 10000);
    return () => clearInterval(timer);
  }, [user?.id]);

  async function handleAcknowledge(alertId: number) {
    if (user === null) return;

    try {
      const response = await fetch(`${API}/alerts/${alertId}/acknowledge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staff_id: user.id }),
      });
      if (!response.ok) throw new Error("Could not acknowledge");

      const refreshed = await fetch(`${API}/alerts?staff_id=${user.id}`);
      if (refreshed.ok) setAlerts(await refreshed.json());
    } catch {
      setError("Could not acknowledge that alert. Try again.");
    }
  }

  if (user === null) {
    return (
      <div className="p-4">
        <h1 className="text-4xl font-bold text-gray-800">Alerts</h1>
        <p className="text-xl text-gray-800 mt-2">
          Sign in to see the alerts for your patients.
        </p>
      </div>
    );
  }

  const unacknowledged = alerts.filter((a) => a.status === "sent");

  return (
    <div className="p-4">
      <div className="mb-6">
        <h1 className="text-4xl font-bold text-gray-800">Alerts</h1>
        <p className="text-xl text-gray-800 mt-2">
          Critical results for patients {user.name} is covering.
          {unacknowledged.length > 0 &&
            ` ${unacknowledged.length} awaiting acknowledgement.`}
        </p>
      </div>

      {error && (
        <p className="mb-6 rounded-lg border-2 border-red-700 bg-red-200 p-4 text-red-900">
          {error}
        </p>
      )}

      {alerts.length === 0 ? (
        <p className="text-2xl">No alerts right now.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {alerts.map((alert) => (
            <div key={alert.id} className="bg-gray-300 rounded-xl shadow-md">
              <div className="bg-gray-700 text-white px-5 py-4 rounded-t-xl flex justify-between items-center">
                <h2 className="text-2xl">Bed {alert.bed_number}</h2>
                <span
                  className={`rounded-full border-2 px-3 py-1 text-sm text-black ${urgencyStyle(
                    alert.urgency,
                  )}`}
                >
                  {alert.urgency}
                </span>
              </div>

              <div className="p-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-800">Patient</p>
                    <p className="font-semibold">
                      {alert.patient_initials ?? "Unknown"}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-800">Sent</p>
                    <p className="font-semibold">
                      {formatTime(alert.created_at)}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-800">Why you</p>
                    <p className="font-semibold">
                      {alert.reason === "covering"
                        ? "On rota for this bed"
                        : "You requested this test"}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-800">Resent</p>
                    <p className="font-semibold">
                      {alert.resend_count > 0
                        ? `${alert.resend_count} time(s)`
                        : "No"}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-sm text-gray-800">Result</p>
                  <p className="font-semibold">
                    {alert.summary ?? "See full result"}
                  </p>
                </div>

                <div className="mt-5 border-t pt-4">
                  {alert.status === "acknowledged" ? (
                    <p className="inline-block rounded-full border-2 bg-green-300 px-3 py-1">
                      Acknowledged in {alert.response_seconds}s
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAcknowledge(alert.id)}
                      className="rounded-md bg-black px-6 py-3 text-white font-semibold
                      hover:bg-gray-700 focus:ring-2 focus:ring-black focus:bg-gray-700
                      transition duration-300"
                    >
                      Acknowledge
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Alerts;
