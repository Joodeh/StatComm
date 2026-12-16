import { useEffect, useRef, useState } from "react";
import { API } from "../api";
import Dialog from "../components/Dialog";
import Button from "../components/Button";
import { useUser } from "../hooks/useUser";

interface LabResult {
  result_id: number;
  sample_id: number | null;
  patient_initials: string | null;
  patient_age: number | null;
  urgency: string;
  summary: string | null;
  result_values: string | null;
  notes: string | null;
  requested_at: string | null;
  created_at: string;
  acknowledged_at: string | null;
  covering_doctor: string | null;
  covering_nurse: string | null;
  covering_doctor_on_shift: boolean | null;
  covering_nurse_on_shift: boolean | null;
  alerts_sent: number;
  acknowledged: boolean;
  unrouted: boolean;
  unrouted_reason: string | null;
}

function formatTimestamp(value: string | null) {
  if (!value) return "Unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unavailable";

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function sampleLabel(result: LabResult) {
  return result.sample_id !== null
    ? `Sample #${result.sample_id}`
    : `Result #${result.result_id} (unlinked)`;
}

function getPriority(urgency: string) {
  switch (urgency) {
    case "highly-urgent":
      return {
        label: "Highly urgent",
        colour: "bg-red-300 text-red-950",
      };

    case "medium-urgent":
      return {
        label: "Medium urgency",
        colour: "bg-yellow-200 text-yellow-950",
      };

    case "non-urgent":
      return {
        label: "Routine",
        colour: "bg-gray-100 text-gray-800",
      };

    default:
      return {
        label: "Unknown",
        colour: "bg-gray-100 text-gray-800",
      };
  }
}

function ShiftIndicator({
  name,
  onShift,
  role,
}: {
  name: string | null;
  onShift: boolean | null;
  role: string;
}) {
  const status = !name
    ? "Not assigned"
    : onShift === true
      ? "On shift"
      : onShift === false
        ? "Off shift"
        : "Shift unknown";

  return (
    <div className="flex items-start gap-2">
      <span
        aria-hidden="true"
        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
          name && onShift === true
            ? "bg-green-600"
            : "bg-gray-500"
        }`}
      />

      <div className="min-w-0">
        <p className="text-xs text-gray-700">{role}</p>

        <p className="font-semibold break-words">
          {name || "Not assigned"}
        </p>

        <p className="text-xs text-gray-700">
          {status}
        </p>
      </div>
    </div>
  );
}

function Results() {
  const user = useUser();

  const [results, setResults] = useState<LabResult[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [archiveId, setArchiveId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const actionLock = useRef(false);
  const requestVersion = useRef(0);

  const selectedResult = results.find(
    (result) => result.result_id === selectedId
  );

  const archiveResult = results.find(
    (result) => result.result_id === archiveId
  );

  useEffect(() => {
    let active = true;
    let refreshing = false;

    const controller = new AbortController();

    async function fetchResults() {
      if (refreshing || actionLock.current) return;

      refreshing = true;
      const version = ++requestVersion.current;

      try {
        const response = await fetch(`${API}/lab-results`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Unable to load lab results.");
        }

        const data: LabResult[] = await response.json();

        if (
          active &&
          version === requestVersion.current
        ) {
          setResults(data);
          setError("");
        }
      } catch {
        if (
          active &&
          version === requestVersion.current
        ) {
          setError("Unable to refresh lab results.");
        }
      } finally {
        refreshing = false;

        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchResults();

    const interval = window.setInterval(
      fetchResults,
      5000
    );

    return () => {
      active = false;
      controller.abort();
      window.clearInterval(interval);
    };
  }, []);

  async function performAction(
    resultId: number,
    action: "resend" | "archive"
  ) {
    if (actionLock.current) return;

    if (!user || user.role !== "lab") {
      setActionError(
        "Please sign in as a lab technician."
      );
      return;
    }

    actionLock.current = true;
    requestVersion.current += 1;

    setBusyId(resultId);
    setActionError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API}/lab-results/${resultId}/${action}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            staff_id: user.id,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "The requested action failed."
        );
      }

      if (action === "archive") {
        setResults((current) =>
          current.filter(
            (result) => result.result_id !== resultId
          )
        );

        setArchiveId(null);

        setSelectedId((current) =>
          current === resultId ? null : current
        );

        setMessage(
          "Result removed from the active results list."
        );
      } else {
        setMessage(
          `Resend recorded for ${data.alerts_resent} pending alert(s).`
        );
      }
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Unable to complete the requested action."
      );
    } finally {
      actionLock.current = false;
      setBusyId(null);
    }
  }

  const actionClass =
    "rounded-md border border-black px-4 py-2 text-sm font-semibold " +
    "hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-black " +
    "disabled:opacity-50 disabled:cursor-not-allowed transition";

  return (
    <section className="w-full min-w-0">

      <div className="mb-6">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-800">
          Results
        </h1>

        <p className="mt-2 text-gray-700">
          View submitted lab results, current rota and
          acknowledgement status.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-red-200 p-3 text-red-900"
        >
          {error} Displayed information may be outdated.
        </p>
      )}

      {actionError && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-red-200 p-3 text-red-900"
        >
          {actionError}
        </p>
      )}

      {message && (
        <p
          role="status"
          className="mb-4 rounded-lg bg-green-200 p-3 text-green-900"
        >
          {message}
        </p>
      )}

      <div className="overflow-hidden rounded-xl bg-gray-300 shadow-md">

        <div className="flex flex-wrap items-center justify-between gap-3 bg-gray-700 px-5 py-4 text-white">
          <h2 className="text-xl font-semibold">
            Lab Results
          </h2>

          <span className="text-sm">
            {results.length} active result(s)
          </span>
        </div>

        {loading && (
          <p className="p-6 text-center">
            Loading results...
          </p>
        )}

        {!loading && !error && results.length === 0 && (
          <p className="p-6 text-center">
            No lab results available.
          </p>
        )}

        <div className="divide-y divide-gray-500">

          {results.map((result) => {
            const priority = getPriority(result.urgency);

            return (
              <article
                key={result.result_id}
                className="p-4 md:p-5"
              >
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

                  <div className="min-w-0">
                    <h3 className="text-lg font-bold">
                      {sampleLabel(result)}
                    </h3>

                    <p className="mt-1 text-sm text-gray-700">
                      Patient: {result.patient_initials || "Unknown"}
                    </p>

                    <span
                      className={`mt-2 inline-block rounded-md px-3 py-1 text-sm font-semibold ${priority.colour}`}
                    >
                      {priority.label}
                    </span>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div>
                      <p className="text-gray-700">
                        Requested
                      </p>

                      <p className="font-semibold">
                        {formatTimestamp(result.requested_at)}
                      </p>
                    </div>

                    <div>
                      <p className="text-gray-700">
                        Result sent
                      </p>

                      <p className="font-semibold">
                        {formatTimestamp(result.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="text-sm font-semibold">
                      Current Rota
                    </p>

                    <ShiftIndicator
                      role="Doctor"
                      name={result.covering_doctor}
                      onShift={result.covering_doctor_on_shift}
                    />

                    <ShiftIndicator
                      role="Nurse"
                      name={result.covering_nurse}
                      onShift={result.covering_nurse_on_shift}
                    />
                  </div>

                  <div className="space-y-3">
                    <span
                      className={`inline-block rounded-md px-3 py-1 text-sm font-semibold ${
                        result.acknowledged
                          ? "bg-green-200 text-green-900"
                          : "bg-yellow-200 text-yellow-950"
                      }`}
                    >
                      {result.acknowledged
                        ? "Acknowledged"
                        : "Awaiting acknowledgement"}
                    </span>

                    {result.acknowledged && (
                      <p className="text-sm font-semibold">
                        {formatTimestamp(result.acknowledged_at)}
                      </p>
                    )}

                    <p className="text-sm text-gray-700">
                      Alerts sent: {result.alerts_sent}
                    </p>

                    <div className="flex flex-wrap gap-2">

                      <Button
                        size="small"
                        onClick={() => {
                          setActionError("");
                          setSelectedId(result.result_id);
                        }}
                      >
                        View results
                      </Button>

                      {result.acknowledged ? (
                        <button
                          type="button"
                          disabled={busyId !== null}
                          className={actionClass}
                          onClick={() => {
                            setActionError("");
                            setArchiveId(result.result_id);
                          }}
                        >
                          Remove
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={
                            busyId !== null ||
                            result.alerts_sent === 0
                          }
                          className={actionClass}
                          onClick={() =>
                            void performAction(
                              result.result_id,
                              "resend"
                            )
                          }
                        >
                          {busyId === result.result_id
                            ? "Processing..."
                            : "Resend alerts"}
                        </button>
                      )}

                    </div>
                  </div>
                </div>

                {result.unrouted && (
                  <p className="mt-4 rounded-md bg-red-200 p-3 text-sm text-red-900">
                    Routing warning:{" "}
                    {result.unrouted_reason ||
                      "No on-shift recipient available."}
                  </p>
                )}
              </article>
            );
          })}

        </div>
      </div>

      {selectedResult && (
        <Dialog
          title={sampleLabel(selectedResult)}
          subtitle={`Patient: ${
            selectedResult.patient_initials || "Unknown"
          }`}
          onClose={() => setSelectedId(null)}
          footer={
            <Button onClick={() => setSelectedId(null)}>
              Close
            </Button>
          }
        >
          <div className="space-y-5">

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <p className="text-sm text-gray-700">
                  Patient age
                </p>

                <p className="font-semibold">
                  {selectedResult.patient_age ?? "Unknown"}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-700">
                  Priority
                </p>

                <p className="font-semibold">
                  {getPriority(selectedResult.urgency).label}
                </p>
              </div>
            </div>

            <div>
              <h3 className="mb-2 font-semibold">
                Lab result values
              </h3>

              <div className="whitespace-pre-wrap break-words rounded-md bg-gray-100 p-3">
                {selectedResult.result_values ||
                  "No structured result values provided."}
              </div>
            </div>

            <div>
              <h3 className="mb-2 font-semibold">
                Summary
              </h3>

              <div className="whitespace-pre-wrap break-words rounded-md bg-gray-100 p-3">
                {selectedResult.summary ||
                  "No summary provided."}
              </div>
            </div>

            <div>
              <h3 className="mb-2 font-semibold">
                Notes
              </h3>

              <div className="whitespace-pre-wrap break-words rounded-md bg-gray-100 p-3">
                {selectedResult.notes ||
                  "No additional notes."}
              </div>
            </div>

            <div className="space-y-2 border-t border-gray-500 pt-4 text-sm">
              <p>
                <strong>Requested:</strong>{" "}
                {formatTimestamp(selectedResult.requested_at)}
              </p>

              <p>
                <strong>Sent:</strong>{" "}
                {formatTimestamp(selectedResult.created_at)}
              </p>

              <p>
                <strong>Acknowledged:</strong>{" "}
                {selectedResult.acknowledged
                  ? formatTimestamp(selectedResult.acknowledged_at)
                  : "Not yet acknowledged"}
              </p>
            </div>

            <div className="space-y-3 border-t border-gray-500 pt-4">
              <h3 className="font-semibold">
                Current Rota
              </h3>

              <ShiftIndicator
                role="Doctor"
                name={selectedResult.covering_doctor}
                onShift={selectedResult.covering_doctor_on_shift}
              />

              <ShiftIndicator
                role="Nurse"
                name={selectedResult.covering_nurse}
                onShift={selectedResult.covering_nurse_on_shift}
              />
            </div>

          </div>
        </Dialog>
      )}

      {archiveResult && (
        <Dialog
          title="Remove result"
          subtitle={sampleLabel(archiveResult)}
          onClose={() => {
            if (!actionLock.current) setArchiveId(null);
          }}
          footer={
            <>
              <button
                type="button"
                disabled={busyId !== null}
                className={actionClass}
                onClick={() => setArchiveId(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={busyId !== null}
                className="rounded-md bg-black px-6 py-2 font-semibold text-white hover:bg-gray-700 disabled:opacity-50"
                onClick={() =>
                  void performAction(
                    archiveResult.result_id,
                    "archive"
                  )
                }
              >
                {busyId !== null
                  ? "Removing..."
                  : "Confirm removal"}
              </button>
            </>
          }
        >
          <p>
            Remove this acknowledged result from the active
            results list?
          </p>

          <p className="mt-3 text-sm text-gray-700">
            The underlying medical record and alert history
            will remain stored in the database.
          </p>

          {actionError && (
            <p role="alert" className="mt-3 text-red-900">
              {actionError}
            </p>
          )}
        </Dialog>
      )}

    </section>
  );
}

export default Results;