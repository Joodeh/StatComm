import { useEffect, useRef, useState } from "react";

import ResultDialog from "./ResultDialog";
import Button from "../../components/Button";
import { isUrgent, urgencyStyle } from "../../format";
import { useAlerts } from "../../hooks/useAlerts";
import { useUser } from "../../hooks/useUser";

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
  const user = useUser();
  const { alerts, acknowledge } = useAlerts(user);
  const [showingIds, setShowingIds] = useState<number[]>([]);
  const [viewingId, setViewingId] = useState<number | null>(null);
  const seen = useRef<Set<number>>(new Set());

  useEffect(() => {
    const fresh = alerts.filter(
      (a) =>
        a.status === "sent" && isUrgent(a.urgency) && !seen.current.has(a.id),
    );
    alerts.forEach((a) => seen.current.add(a.id));

    if (fresh.length > 0) {
      setShowingIds((current) => [...fresh.map((a) => a.id), ...current]);
      beep();
    }
  }, [alerts]);

  function dismiss(alertId: number) {
    setShowingIds((current) => current.filter((id) => id !== alertId));
  }

  const showing = alerts.filter(
    (a) => a.status === "sent" && showingIds.includes(a.id),
  );

  const viewing = alerts.find((a) => a.id === viewingId) ?? null;

  return (
    <>
      {showing.length > 0 && (
        <div className="fixed top-6 right-6 z-40 flex w-full max-w-sm flex-col gap-3">
          {showing.map((alert) => (
            <div
              key={alert.id}
              role="alert"
              className={`rounded-xl border-4 border-black p-4 shadow-lg shadow-gray-950 ${urgencyStyle(alert.urgency)}`}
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
                Patient {alert.patient_initials ?? "Unknown"} &middot;{" "}
                {alert.urgency}
              </p>

              <div className="mt-4">
                <Button size="small" onClick={() => setViewingId(alert.id)}>
                  View results
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {viewing && (
        <ResultDialog
          alert={viewing}
          onClose={() => setViewingId(null)}
          onAcknowledge={acknowledge}
        />
      )}
    </>
  );
}

export default AlertToast;
