import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";

const API = "http://localhost:8000";

type User = {
  id: number;
  name: string;
  role: string;
};

type ToastAlert = {
  id: number;
  bed_number: number;
  patient_initials: string | null;
  urgency: string;
  summary: string | null;
  status: string;
};

function currentUser(): User | null {
  const stored = localStorage.getItem("user");
  return stored ? JSON.parse(stored) : null;
}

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

function urgencyStyle(urgency: string) {
  if (urgency === "highly-urgent") return "border-red-700 bg-red-200";
  if (urgency === "medium-urgent") return "border-yellow-600 bg-yellow-100";
  return "border-gray-700 bg-gray-100";
}

function AlertToast() {
  const [toasts, setToasts] = useState<ToastAlert[]>([]);
  const seen = useRef<Set<number>>(new Set());
  const navigate = useNavigate();
  const user = currentUser();

  useEffect(() => {
    if (user === null) return;

    async function check() {
      try {
        const response = await fetch(`${API}/alerts?staff_id=${user!.id}`);
        if (!response.ok) return;

        const alerts: ToastAlert[] = await response.json();
        const fresh = alerts.filter(
          (a) => a.status === "sent" && !seen.current.has(a.id),
        );
        alerts.forEach((a) => seen.current.add(a.id));

        if (fresh.length > 0) {
          setToasts((current) => [...fresh, ...current]);
          beep();
        }
      } catch {
        return;
      }
    }

    check();
    const timer = setInterval(check, 10000);
    return () => clearInterval(timer);
  }, [user?.id]);

  function dismiss(alertId: number) {
    setToasts((current) => current.filter((a) => a.id !== alertId));
  }

  async function handleAcknowledge(alertId: number) {
    if (user === null) return;

    try {
      await fetch(`${API}/alerts/${alertId}/acknowledge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staff_id: user.id }),
      });
    } finally {
      dismiss(alertId);
    }
  }

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-6 right-6 z-50 flex w-full max-w-sm flex-col gap-3">
      {toasts.map((alert) => (
        <div
          key={alert.id}
          role="alert"
          className={`rounded-xl border-4 p-4 shadow-lg shadow-gray-950 ${urgencyStyle(
            alert.urgency,
          )}`}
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
              onClick={() => handleAcknowledge(alert.id)}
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
