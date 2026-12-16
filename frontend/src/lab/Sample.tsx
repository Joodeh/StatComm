import { useEffect, useState } from "react";

import { useSamples } from "../hooks/useSamples";
import type { SampleRequest, Priority } from "../types";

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

function statusStyle(sample: SampleRequest) {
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

function statusLabel(sample: SampleRequest) {
  if (sample.result_sent) {
    return "Awaiting acknowledgement";
  }

  return sample.status;
}

export default function Sample() {
  const {
    samples,
    loading,
    error: loadError,
    busyId,
    advance,
    submit,
  } = useSamples();

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [warning, setWarning] = useState("");

  const [selectedSample, setSelectedSample] =
    useState<SampleRequest | null>(null);

  const [priority, setPriority] =
    useState<Priority>("non-urgent");

  const [resultValues, setResultValues] = useState("");
  const [summary, setSummary] = useState("");
  const [notes, setNotes] = useState("");
  const [dialogError, setDialogError] = useState("");

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && busyId === null) {
        setSelectedSample(null);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [busyId]);

  async function advanceSample(sample: SampleRequest) {
    if (busyId !== null || sample.result_sent) return;

    setError("");
    setMessage("");
    setWarning("");

    try {
      const updated = await advance(sample.id);

      setMessage(
        `Sample #${sample.id} updated to ${updated.status}.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update sample."
      );
    }
  }

  function openResultDialog(sample: SampleRequest) {
    setSelectedSample(sample);
    setPriority("non-urgent");
    setResultValues("");
    setSummary("");
    setNotes("");
    setDialogError("");
    setMessage("");
    setWarning("");
  }

  function closeResultDialog() {
    if (busyId === null) {
      setSelectedSample(null);
      setDialogError("");
    }
  }

  async function submitResult() {
    if (!selectedSample || busyId !== null) return;

    const sample = selectedSample;

    setDialogError("");
    setError("");
    setWarning("");
    setMessage("");

    try {
      const saved = await submit(sample, {
        urgency: priority,
        result_values: resultValues,
        summary,
        notes,
      });

      setSelectedSample(null);

      if (saved.unrouted) {
        setWarning(
          `Results for Sample #${sample.id} were saved, ` +
            `but no on-shift staff were alerted. ` +
            `${saved.unrouted_reason ?? ""}`
        );
      } else {
        setMessage(
          `Results for Sample #${sample.id} submitted successfully. ` +
            `${saved.alerts_created} staff alerted. ` +
            `Awaiting acknowledgement.`
        );
      }
    } catch (err) {
      setDialogError(
        err instanceof Error
          ? err.message
          : "Unable to submit results."
      );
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

      {(error || loadError) && (
        <div
          role="alert"
          className="mb-4 rounded-lg bg-red-100 p-3 text-red-800"
        >
          {error || loadError}
        </div>
      )}

      {warning && (
        <div
          role="alert"
          className="mb-4 rounded-lg bg-yellow-100 p-3 text-yellow-900"
        >
          {warning}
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
            {loadError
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
                        Laboratory results submitted.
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