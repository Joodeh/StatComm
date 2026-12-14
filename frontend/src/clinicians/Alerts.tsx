import { useState } from "react";

import ResultDialog from "./components/ResultDialog";
import {
  URGENCY_STYLE,
  currentUser,
  formatTime,
  isUrgent,
  useAlerts,
} from "../hooks/useAlerts";
import type { Alert } from "../hooks/useAlerts";

function StatusPill({ alert }: { alert: Alert }) {
  if (alert.status === "acknowledged") {
    return (
      <span className="rounded-md border-2 border-green-800 bg-green-200 px-3 py-1 text-sm font-semibold text-green-900">
        Acknowledged
      </span>
    );
  }

  return (
    <span
      className={`rounded-md border-2 border-black px-3 py-1 text-sm font-semibold ${URGENCY_STYLE[alert.urgency]}`}
    >
      {alert.urgency}
    </span>
  );
}

function AlertRow({
  alert,
  onView,
}: {
  alert: Alert;
  onView: (alert: Alert) => void;
}) {
  return (
    <li className="rounded-xl bg-gray-300 p-5 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-lg">
            Patient - <span className="font-semibold">{alert.patient_initials ?? "Unknown"}</span>
          </p>
          <p className="text-lg">
            Doctor - <span className="font-semibold">{alert.covering_doctor ?? "Unassigned"}</span>
          </p>
          <p className="mt-1 text-sm text-gray-700">
            Bed {alert.bed_number} &middot; sent {formatTime(alert.created_at)}
            {alert.resend_count > 0 && ` · resent ${alert.resend_count} time(s)`}
            {alert.status === "acknowledged" &&
              alert.acknowledged_at &&
              ` · acknowledged by ${alert.acknowledged_by ?? "a colleague"} at ${formatTime(alert.acknowledged_at)}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onView(alert)}
            className="rounded-md border-2 border-black bg-white px-6 py-2 font-semibold
            hover:bg-gray-700 hover:text-white focus:outline-none focus:ring-2
            focus:ring-black transition duration-300"
          >
            View Results
          </button>

          <StatusPill alert={alert} />
        </div>
      </div>
    </li>
  );
}

function AlertGroup({
  heading,
  alerts,
  onView,
}: {
  heading: string;
  alerts: Alert[];
  onView: (alert: Alert) => void;
}) {
  if (alerts.length === 0) return null;

  return (
    <section className="mb-8">
      <h2 className="mb-3 text-2xl font-semibold text-gray-800">{heading}</h2>
      <ul className="flex flex-col gap-3">
        {alerts.map((alert) => (
          <AlertRow key={alert.id} alert={alert} onView={onView} />
        ))}
      </ul>
    </section>
  );
}

function Alerts() {
  const user = currentUser();
  const { alerts, error, acknowledge } = useAlerts(user);
  const [viewing, setViewing] = useState<Alert | null>(null);

  if (user === null) {
    return (
      <div className="p-4">
        <h1 className="text-4xl font-bold text-gray-800">Alerts</h1>
        <p className="mt-2 text-xl text-gray-800">
          Sign in to see the alerts for your patients.
        </p>
      </div>
    );
  }

  const waiting = alerts.filter((a) => a.status === "sent").length;
  const open = viewing
    ? (alerts.find((a) => a.id === viewing.id) ?? viewing)
    : null;

  return (
    <div className="p-4">
      <div className="mb-6">
        <h1 className="text-4xl font-bold text-gray-800">Alerts</h1>
        <p className="mt-2 text-xl text-gray-800">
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
        <>
          <AlertGroup
            heading="Urgent"
            alerts={alerts.filter((a) => isUrgent(a.urgency))}
            onView={setViewing}
          />
          <AlertGroup
            heading="Routine"
            alerts={alerts.filter((a) => !isUrgent(a.urgency))}
            onView={setViewing}
          />
        </>
      )}

      {open && (
        <ResultDialog
          alert={open}
          onClose={() => setViewing(null)}
          onAcknowledge={acknowledge}
        />
      )}
    </div>
  );
}

export default Alerts;
