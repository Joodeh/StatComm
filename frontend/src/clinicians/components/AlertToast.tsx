import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";

import { URGENCY_STYLE, currentUser, useAlerts } from "../../lib/alerts";
import type { Alert } from "../../lib/alerts";

function beep() {
  try {
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const volume = context.createGain();

    oscillator.connect(volume);
    volume.connect(context.destination);
    oscillator.frequency.value = 880;
    volume.gain.setValueAtTime(0.15, context.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.5);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.5);
  } catch {
    return;
  }
}

function AlertToast() {
  const user = currentUser();
  const { alerts, acknowledge } = useAlerts(user);
  const [showing, setShowing] = useState<Alert[]>([]);
  const seen = useRef<Set<number>>(new Set());
  const navigate = useNavigate();

  useEffect(() => {
    const fresh = alerts.filter(
      (a) => a.status === "sent" && !seen.current.has(a.id),
    );
    alerts.forEach((a) => seen.current.add(a.id));

    if (fresh.length > 0) {
      setShowing((current) => [...fresh, ...current]);
      beep();
    }
  }, [alerts]);

  function dismiss(alertId: number) {
    setShowing((current) => current.filter((a) => a.id !== alertId));
  }

  if (showing.length === 0) return null;

  return (
    <div className="fixed top-6 right-6 z-50 flex w-full max-w-sm flex-col gap-3">
      {showing.map((alert) => (
        <div
          key={alert.id}
          role="alert"
          className={`rounded-xl border-4 border-black p-4 shadow-lg shadow-gray-950 ${URGENCY_STYLE[alert.urgency]}`}
        >
          <div className="flex items-start justify-between">
            <h2 className="text-xl font-bold">
              Critical result &middot; Bed {alert.bed_number}
            </h2>
            <button
              type="button"
              onClick={() => dismiss(alert.id)}
              aria-label="Dismiss"
              className="px-2 text-xl font-bold hover:text-gray-600"
            >
              &times;
            </button>
          </div>

          <p className="mt-1 font-semibold">
            Patient {alert.patient_initials ?? "Unknown"} &middot; {alert.urgency}
          </p>

          {alert.summary && <p className="mt-1">{alert.summary}</p>}

          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => {
                acknowledge(alert.id);
                dismiss(alert.id);
              }}
              className="rounded-md bg-black px-4 py-2 text-sm font-semibold text-white
              hover:bg-gray-700 focus:bg-gray-700 focus:ring-2 focus:ring-black
              transition duration-300"
            >
              Acknowledge
            </button>

            <button
              type="button"
              onClick={() => {
                dismiss(alert.id);
                navigate("/clinicians/alerts");
              }}
              className="rounded-md border-2 border-black px-4 py-2 text-sm font-semibold
              hover:bg-gray-300 focus:ring-2 focus:ring-black transition duration-300"
            >
              View all
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default AlertToast;
