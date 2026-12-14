import { URGENCY_STYLE, currentUser, useAlerts } from "../lib/alerts";
import type { Alert } from "../lib/alerts";

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function AlertCard({
  alert,
  onAcknowledge,
}: {
  alert: Alert;
  onAcknowledge: (id: number) => void;
}) {
  return (
    <div className="bg-gray-300 rounded-xl shadow-md">
      <div className="bg-gray-700 text-white px-5 py-4 rounded-t-xl flex justify-between items-center">
        <h2 className="text-2xl">Bed {alert.bed_number}</h2>
        <span
          className={`rounded-full border-2 px-3 py-1 text-sm text-black ${URGENCY_STYLE[alert.urgency]}`}
        >
          {alert.urgency}
        </span>
      </div>

      <div className="p-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-800">Patient</p>
            <p className="font-semibold">{alert.patient_initials ?? "Unknown"}</p>
          </div>

          <div>
            <p className="text-sm text-gray-800">Sent</p>
            <p className="font-semibold">{formatTime(alert.created_at)}</p>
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
              {alert.resend_count > 0 ? `${alert.resend_count} time(s)` : "No"}
            </p>
          </div>
        </div>

        <div className="mt-4">
          <p className="text-sm text-gray-800">Result</p>
          <p className="font-semibold">{alert.summary ?? "See full result"}</p>
        </div>

        <div className="mt-5 border-t pt-4">
          {alert.status === "acknowledged" ? (
            <p className="inline-block rounded-full border-2 bg-green-300 px-3 py-1">
              Acknowledged in {alert.response_seconds}s
            </p>
          ) : (
            <button
              type="button"
              onClick={() => onAcknowledge(alert.id)}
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
  );
}

function Alerts() {
  const user = currentUser();
  const { alerts, error, acknowledge } = useAlerts(user);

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

  const waiting = alerts.filter((a) => a.status === "sent").length;

  return (
    <div className="p-4">
      <div className="mb-6">
        <h1 className="text-4xl font-bold text-gray-800">Alerts</h1>
        <p className="text-xl text-gray-800 mt-2">
          Critical results for patients {user.name} is covering.
          {waiting > 0 && ` ${waiting} awaiting acknowledgement.`}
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
            <AlertCard key={alert.id} alert={alert} onAcknowledge={acknowledge} />
          ))}
        </div>
      )}
    </div>
  );
}

export default Alerts;
