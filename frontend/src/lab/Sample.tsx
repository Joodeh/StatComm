import { useEffect, useRef, useState } from "react";
import { API } from "../api";

type SampleStatus = "Collected" | "Testing" | "Ready";

type Priority =
  | "non-urgent"
  | "medium-urgent"
  | "highly-urgent";

interface SampleRecord {
  id: number;
  bed_number: number;
  patient_initials: string | null;
  test_name: string;
  doctor: string | null;
  requested_by_id: number | null;
  requested_at: string;
  status: SampleStatus;
  result_id: number | null;
  result_sent: boolean;
  acknowledged: boolean;
}

function formatTimestamp(value: string | null) {
  if (!value) return "Unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusStyle(sample: SampleRecord) {
  if (sample.result_sent) {
    return "bg-blue-100 text-blue-800";
  }

  switch (sample.status) {
    case "Collected":
      return "bg-gray-100 text-gray-800";
    case "Testing":
      return "bg-yellow-200 text-yellow-900";
    case "Ready":
      return "bg-green-200 text-green-900";
  }
}

function statusLabel(sample: SampleRecord) {
  if (sample.result_sent) {
    return "Awaiting acknowledgement";
  }

  return sample.status;
}

async function getError(response: Response) {
  const data = await response.json().catch(() => null);

  return typeof data?.detail === "string"
    ? data.detail
    : `Request failed (${response.status})`;
}

export default function Sample() {
  const [samples, setSamples] = useState<SampleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const [selectedSample, setSelectedSample] =
    useState<SampleRecord | null>(null);

  const [priority, setPriority] =
    useState<Priority>("non-urgent");

  const [resultValues, setResultValues] = useState("");
  const [summary, setSummary] = useState("");
  const [notes, setNotes] = useState("");
  const [dialogError, setDialogError] = useState("");

  const requestVersion = useRef(0);
  const actionLock = useRef(false);

  async function loadSamples(signal?: AbortSignal) {
    const version = ++requestVersion.current;

    try {
      const response = await fetch(`${API}/samples`, {
        signal,
      });

      if (!response.ok) {
        throw new Error(await getError(response));
      }

      const data: SampleRecord[] = await response.json();

      if (version === requestVersion.current) {
        setSamples(data);
        setError("");
      }
    } catch (err) {
      if (signal?.aborted) return;

      if (version === requestVersion.current) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load samples."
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

    void loadSamples(controller.signal);

    const interval = window.setInterval(() => {
      if (!actionLock.current) {
        void loadSamples(controller.signal);
      }
    }, 5000);

    return () => {
      controller.abort();
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !actionLock.current) {
        setSelectedSample(null);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  async function advanceSample(sample: SampleRecord) {
    if (actionLock.current || sample.result_sent) return;

    actionLock.current = true;
    setBusyId(sample.id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API}/samples/${sample.id}/advance`,
        {
          method: "POST",
        }
      );

      if (!response.ok) {
        throw new Error(await getError(response));
      }

      const updated: SampleRecord = await response.json();

      setSamples((previous) =>
        previous.map((item) =>
          item.id === updated.id ? updated : item
        )
      );

      setMessage(
        `Sample #${sample.id} updated to ${updated.status}.`
      );

      await loadSamples();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update sample."
      );
    } finally {
      actionLock.current = false;
      setBusyId(null);
    }
  }

  function openResultDialog(sample: SampleRecord) {
    setSelectedSample(sample);
    setPriority("non-urgent");
    setResultValues("");
    setSummary("");
    setNotes("");
    setDialogError("");
    setMessage("");
  }

  function closeResultDialog() {
    if (!actionLock.current) {
      setSelectedSample(null);
      setDialogError("");
    }
  }

  async function submitResult() {
    if (!selectedSample || actionLock.current) return;

    if (!summary.trim() && !resultValues.trim()) {
      setDialogError(
        "Enter result values or a result summary."
      );
      return;
    }

    const sample = selectedSample;

    actionLock.current = true;
    setBusyId(sample.id);
    setDialogError("");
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
          urgency: priority,
          result_values: resultValues.trim() || null,
          summary: summary.trim() || null,
          notes: notes.trim() || null,
        }),
      });

      if (!response.ok) {
        throw new Error(await getError(response));
      }

      const data = await response.json();

      setSamples((previous) =>
        previous.map((item) =>
          item.id === sample.id
            ? {
                ...item,
                result_id: data.result_id,
                result_sent: true,
              }
            : item
        )
      );

      setSelectedSample(null);

      setMessage(
        `Results for Sample #${sample.id} submitted successfully. ` +
          `Awaiting acknowledgement.`
      );

      await loadSamples();
    } catch (err) {
      setDialogError(
        err instanceof Error
          ? err.message
          : "Unable to submit results."
      );
    } finally {
      actionLock.current = false;
      setBusyId(null);
    }
  }

  return (
    <section className="w-full min-w-0">
      <div className="mb-6">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-800">
          Sample Queue
        </h1>

        <p className="mt-2 text-sm text-gray-600">
          Manage samples, submit laboratory results and
          track acknowledgement.
        </p>
      </div>

      {message && (
        <div
          role="status"
          className="mb-4 rounded-lg bg-green-100 p-3 text-green-800"
        >
          {message}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg bg-red-100 p-3 text-red-800"
        >
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl bg-gray-300 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-gray-700 px-5 py-4 text-white">
          <h2 className="text-xl font-semibold">
            Laboratory Samples
          </h2>

          <span className="text-sm">
            {samples.length} active{" "}
            {samples.length === 1 ? "sample" : "samples"}
          </span>
        </div>

        {loading ? (
          <p className="p-6 text-gray-700">
            Loading samples...
          </p>
        ) : samples.length === 0 ? (
          <p className="p-6 text-gray-700">
            {error
              ? "Samples could not be loaded."
              : "No active samples in the queue."}
          </p>
        ) : (
          <div className="divide-y divide-gray-500">
            {samples.map((sample) => (
              <article
                key={sample.id}
                className="p-4 md:p-5"
              >
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-800">
                      Sample #{sample.id}
                    </h3>

                    <p className="mt-1 font-medium text-gray-700">
                      {sample.test_name}
                    </p>

                    <p className="mt-1 text-sm text-gray-600">
                      Patient:{" "}
                      {sample.patient_initials ?? "Unavailable"}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-gray-700">
                      Requested by
                    </p>

                    <p className="mt-1 text-gray-800">
                      {sample.doctor ?? "Not assigned"}
                    </p>

                    <p className="mt-3 text-sm font-semibold text-gray-700">
                      Requested at
                    </p>

                    <p className="mt-1 text-sm text-gray-800">
                      {formatTimestamp(sample.requested_at)}
                    </p>
                  </div>

                  <div>
                    <p className="mb-2 text-sm font-semibold text-gray-700">
                      Current status
                    </p>

                    <span
                      className={`inline-block rounded-full px-3 py-1 text-sm font-medium ${statusStyle(
                        sample
                      )}`}
                    >
                      {statusLabel(sample)}
                    </span>

                    {sample.result_sent && (
                      <p className="mt-2 text-sm text-gray-600">
                        Results sent to clinical staff.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-start justify-center gap-2 xl:items-end">
                    {sample.result_sent ? (
                      <span className="text-sm font-medium text-blue-800">
                        Waiting for acknowledgement
                      </span>
                    ) : sample.status === "Ready" ? (
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() =>
                          openResultDialog(sample)
                        }
                        className="w-full rounded-lg bg-gray-700 px-4 py-2 font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                      >
                        Submit Results
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() =>
                          void advanceSample(sample)
                        }
                        className="w-full rounded-lg bg-gray-700 px-4 py-2 font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                      >
                        {busyId === sample.id
                          ? "Updating..."
                          : sample.status === "Collected"
                          ? "Start Testing"
                          : "Mark as Ready"}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {selectedSample && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={closeResultDialog}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sample-dialog-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-gray-300 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 bg-gray-700 p-5 text-white">
              <div>
                <h2
                  id="sample-dialog-title"
                  className="text-xl font-bold"
                >
                  Submit Results
                </h2>

                <p className="mt-1 text-sm">
                  Sample #{selectedSample.id} —{" "}
                  {selectedSample.test_name}
                </p>
              </div>

              <button
                type="button"
                aria-label="Close dialogue"
                disabled={busyId !== null}
                onClick={closeResultDialog}
                className="text-2xl leading-none disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="text-sm text-gray-700">
                <p>
                  <strong>Patient:</strong>{" "}
                  {selectedSample.patient_initials ??
                    "Unavailable"}
                </p>

                <p className="mt-1">
                  <strong>Requested by:</strong>{" "}
                  {selectedSample.doctor ?? "Not assigned"}
                </p>

                <p className="mt-1">
                  <strong>Requested at:</strong>{" "}
                  {formatTimestamp(
                    selectedSample.requested_at
                  )}
                </p>
              </div>

              {dialogError && (
                <div
                  role="alert"
                  className="rounded-lg bg-red-100 p-3 text-sm text-red-800"
                >
                  {dialogError}
                </div>
              )}

              <div>
                <label
                  htmlFor="result-priority"
                  className="mb-1 block font-semibold text-gray-800"
                >
                  Priority
                </label>

                <select
                  id="result-priority"
                  value={priority}
                  disabled={busyId !== null}
                  onChange={(event) =>
                    setPriority(event.target.value as Priority)
                  }
                  className="w-full rounded-lg border border-gray-400 bg-white p-3"
                >
                  <option value="non-urgent">
                    Routine
                  </option>

                  <option value="medium-urgent">
                    Medium Urgent
                  </option>

                  <option value="highly-urgent">
                    Highly Urgent
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="result-values"
                  className="mb-1 block font-semibold text-gray-800"
                >
                  Result Values
                </label>

                <textarea
                  id="result-values"
                  value={resultValues}
                  disabled={busyId !== null}
                  onChange={(event) =>
                    setResultValues(event.target.value)
                  }
                  placeholder="Enter test measurements and values..."
                  rows={4}
                  className="w-full rounded-lg border border-gray-400 bg-white p-3"
                />
              </div>

              <div>
                <label
                  htmlFor="result-summary"
                  className="mb-1 block font-semibold text-gray-800"
                >
                  Result Summary
                </label>

                <textarea
                  id="result-summary"
                  value={summary}
                  disabled={busyId !== null}
                  onChange={(event) =>
                    setSummary(event.target.value)
                  }
                  placeholder="Enter the result summary..."
                  rows={3}
                  className="w-full rounded-lg border border-gray-400 bg-white p-3"
                />
              </div>

              <div>
                <label
                  htmlFor="result-notes"
                  className="mb-1 block font-semibold text-gray-800"
                >
                  Additional Notes
                </label>

                <textarea
                  id="result-notes"
                  value={notes}
                  disabled={busyId !== null}
                  onChange={(event) =>
                    setNotes(event.target.value)
                  }
                  placeholder="Optional additional notes..."
                  rows={3}
                  className="w-full rounded-lg border border-gray-400 bg-white p-3"
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-3 border-t border-gray-400 p-5">
              <button
                type="button"
                disabled={busyId !== null}
                onClick={closeResultDialog}
                className="rounded-lg bg-gray-200 px-4 py-2 font-medium text-gray-800 hover:bg-gray-100 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={busyId !== null}
                onClick={() => void submitResult()}
                className="rounded-lg bg-gray-700 px-4 py-2 font-medium text-white hover:bg-gray-800 disabled:opacity-50"
              >
                {busyId !== null
                  ? "Submitting..."
                  : "Send Results"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}