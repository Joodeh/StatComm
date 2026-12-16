import { useEffect, useState } from "react";

import { API } from "../api";
import type { SampleRequest } from "../types";

export function useSamples() {
  const [samples, setSamples] = useState<SampleRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const response = await fetch(`${API}/samples`);
        if (!response.ok) throw new Error("Request failed");

        const data = await response.json();
        if (!active) return;

        setSamples(data);
        setError("");
      } catch {
        if (active) setError("Cannot reach the server. Is the backend running?");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    //fetches every 2 seconds
    const interval = setInterval(load,2000);
    return () => {
      active = false;
      clearInterval(interval);
    };

  }, []);

  async function advance(sampleId: number) {
    const response = await fetch(`${API}/samples/${sampleId}/advance`, {
      method: "POST",
    });
    if (!response.ok) throw new Error("Request failed");

    const updated: SampleRequest = await response.json();
    setSamples((current) =>
      current.map((s) => (s.id === updated.id ? updated : s)),
    );
  }

  async function complete(sampleId: number, resultId: number) {
    const response = await fetch(`${API}/samples/${sampleId}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ result_id: resultId }),
    });
    if (!response.ok) throw new Error("Request failed");
  }

  function remove(sampleId: number) {
    setSamples((current) => current.filter((s) => s.id !== sampleId));
  }

  return { samples, loading, error, advance, complete, remove };
}