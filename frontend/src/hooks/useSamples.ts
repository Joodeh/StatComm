import { useEffect, useRef, useState } from "react";

import { API } from "../api";
import type { SampleRequest, SampleResultInput } from "../types";

async function getError(response: Response) {
  const data = await response.json().catch(() => null);

  return typeof data?.detail === "string"
    ? data.detail
    : `Request failed (${response.status})`;
}

export function useSamples() {
  const [samples, setSamples] = useState<SampleRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const requestVersion = useRef(0);
  const actionLock = useRef(false);

  async function load(signal?: AbortSignal) {
    const version = ++requestVersion.current;

    try {
      const response = await fetch(`${API}/samples`, {
        signal,
      });

      if (!response.ok) {
        throw new Error(await getError(response));
      }

      const data: SampleRequest[] = await response.json();

      if (!signal?.aborted && version === requestVersion.current) {
        setSamples(data);
        setError("");
      }
    } catch (err) {
      if (signal?.aborted) return;

      if (version === requestVersion.current) {
        setError(
          err instanceof Error
            ? err.message
            : "Cannot reach the server. Is the backend running?"
        );
      }
    } finally {
      if (
        !signal?.aborted &&
        version === requestVersion.current
      ) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    void load(controller.signal);

    const interval = window.setInterval(() => {
      if (!actionLock.current) {
        void load(controller.signal);
      }
    }, 5000);

    return () => {
      controller.abort();
      window.clearInterval(interval);
    };
  }, []);

  async function advance(sampleId: number) {
    if (actionLock.current) {
      throw new Error("Another request is already in progress.");
    }

    actionLock.current = true;
    requestVersion.current++;
    setBusyId(sampleId);
    setError("");

    try {
      const response = await fetch(
        `${API}/samples/${sampleId}/advance`,
        {
          method: "POST",
        }
      );

      if (!response.ok) {
        throw new Error(await getError(response));
      }

      const updated: SampleRequest = await response.json();

      setSamples((current) =>
        current.map((sample) =>
          sample.id === updated.id ? updated : sample
        )
      );

      await load();

      return updated;
    } finally {
      actionLock.current = false;
      setBusyId(null);
    }
  }

  async function submit(
    sample: SampleRequest,
    input: SampleResultInput
  ) {
    if (actionLock.current) {
      throw new Error("Another request is already in progress.");
    }

    if (sample.result_sent) {
      throw new Error("Results have already been submitted.");
    }

    if (sample.status !== "Ready") {
      throw new Error("The sample is not ready yet.");
    }

    if (!input.summary?.trim() && !input.result_values?.trim()) {
      throw new Error("Enter result values or a result summary.");
    }

    actionLock.current = true;
    requestVersion.current++;
    setBusyId(sample.id);
    setError("");

    try {
      const response = await fetch(`${API}/lab-results`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sample_id: sample.id,
          bed_number: sample.bed_number,
          requested_by_id: sample.requested_by_id,
          urgency: input.urgency,
          result_values: input.result_values?.trim() || null,
          summary: input.summary?.trim() || null,
          notes: input.notes?.trim() || null,
        }),
      });

      if (!response.ok) {
        throw new Error(await getError(response));
      }

      const saved = await response.json();

      setSamples((current) =>
        current.map((item) =>
          item.id === sample.id
            ? {
                ...item,
                result_id: saved.result_id,
                result_sent: true,
              }
            : item
        )
      );

      await load();

      return saved;
    } finally {
      actionLock.current = false;
      setBusyId(null);
    }
  }

  return {
    samples,
    loading,
    error,
    busyId,
    advance,
    submit,
  };
}