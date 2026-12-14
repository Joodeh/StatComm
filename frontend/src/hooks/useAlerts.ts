import { useEffect, useState } from "react";

export const API = "https://localhost:8000";

export const URGENCY_STYLE: Record<string, string> = {
  "highly-urgent": "bg-red-300",
  "medium-urgent": "bg-yellow-200",
  "non-urgent": "bg-gray-100",
};

export type User = {
  id: number;
  name: string;
  role: string;
};

export type Alert = {
  id: number;
  result_id: number;
  bed_number: number;
  patient_initials: string | null;
  covering_doctor: string | null;
  urgency: string;
  summary: string | null;
  result_values: string | null;
  notes: string | null;
  reason: string;
  status: string;
  created_at: string;
  acknowledged_at: string | null;
  acknowledged_by: string | null;
  response_seconds: number | null;
  resend_count: number;
};

export function isUrgent(urgency: string) {
  return urgency !== "non-urgent";
}

export function formatTime(value: string) {
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function currentUser(): User | null {
  const stored = localStorage.getItem("user");
  return stored ? JSON.parse(stored) : null;
}

export function useAlerts(user: User | null) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [error, setError] = useState("");

  const staffId = user?.id;

  useEffect(() => {
    if (staffId === undefined) return;

    let active = true;

    async function load() {
      try {
        const response = await fetch(`${API}/alerts?staff_id=${staffId}`);
        if (!response.ok) throw new Error("Request failed");
        const data = await response.json();
        if (!active) return;
        setAlerts(data);
        setError("");
      } catch {
        if (active) setError("Cannot reach the server. Is the backend running?");
      }
    }

    load();
    const timer = setInterval(load, 10000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [staffId]);

  async function acknowledge(alertId: number) {
    if (staffId === undefined) return;

    try {
      const response = await fetch(`${API}/alerts/${alertId}/acknowledge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staff_id: staffId }),
      });
      if (!response.ok) throw new Error("Request failed");

      const updated: Alert = await response.json();
      setAlerts((current) =>
        current.map((a) => (a.id === updated.id ? updated : a)),
      );
    } catch {
      setError("Could not acknowledge that alert. Try again.");
    }
  }

  return { alerts, error, acknowledge };
}
