import { useEffect, useState } from "react";

import { API } from "../api";
import type { Alert, User } from "../types";

const POLL_MS = 10000;

export function useAlerts(user: User | null) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user === null) return;

    let active = true;

    async function load() {
      try {
        const response = await fetch(`${API}/alerts?staff_id=${user!.id}`);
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
    const timer = setInterval(load, POLL_MS);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [user]);

  async function acknowledge(alertId: number) {
    if (user === null) return;

    try {
      const response = await fetch(`${API}/alerts/${alertId}/acknowledge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staff_id: user.id }),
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
