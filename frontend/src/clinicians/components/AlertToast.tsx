import { useEffect, useRef, useState } from "react";

import ResultDialog from "./ResultDialog";
import { URGENCY_STYLE, currentUser, useAlerts } from "../../hooks/useAlerts";
import type { Alert } from "../../hooks/useAlerts";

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
  const [viewing, setViewing] = useState<Alert | null>(null);
  const seen = useRef<Set<number>>(new Set());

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

  useEffect(() => {
    setShowing((current) =>
      current.filter((toast) => {
        const latest = alerts.find((a) => a.id === toast.id);
        return latest === undefined || latest.status === "sent";
      }),
    );
  }, [alerts]);

  function dismiss(alertId: number) {
    setShowing((current) => current.filter((a) => a.id !== alertId));
  }

  const open = viewing
    ? (alerts.find((a) => a.id === viewing.id) ?? viewing)
    : null;

  return (
    <>
      {showing.length > 0 && (
        <div className="fixed top-6 right-6 z-40 flex w-full max-w-sm flex-col gap-3">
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
                  className="rounded px-2 text-xl font-bold hover:text-gray-600
                  focus:outline-none focus:ring-2 focus:ring-black"
                >
                  &times;
                </button>
              </div>

              <p className="mt-1 font-semibold">
                Patient {alert.patient_initials ?? "Unknown"} &middot; {alert.urgency}
              </p>

              <button
                type="button"
                onClick={() => setViewing(alert)}
                className="mt-4 rounded-md bg-black px-4 py-2 text-sm font-semibold text-white
                hover:bg-gray-700 focus:bg-gray-700 focus:outline-none focus:ring-2
                focus:ring-black transition duration-300"
              >
                View results
              </button>
            </div>
          ))}
        </div>
      )}

      {open && (
        <ResultDialog
          alert={open}
          onClose={() => setViewing(null)}
          onAcknowledge={acknowledge}
        />
      )}
    </>
  );
}

export default AlertToast;
