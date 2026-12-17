
import { useEffect, useRef, useState } from "react";
import { API } from "../api";
import { useUser } from "../hooks/useUser";
import {
  RotaIcon,
  ViewIcon,
  TrashIcon,
} from "../components/Icons";

type LabResult = {
  result_id: number;
  sample_id: number | null;
  bed_number: number;
  patient_initials: string | null;
  urgency: string;
  summary: string | null;
  notes: string | null;
  requested_at: string | null;
  created_at: string;
  acknowledged_at: string | null;
  covering_doctor: string | null;
  covering_nurse: string | null;
  acknowledged: boolean;
  unrouted: boolean;
  unrouted_reason: string | null;
};

type StaffMember = {
  id: number;
  name: string;
  role: string;
  on_shift: boolean;
};

type BedRota = {
  bed_number: number;
  doctors: string[];
  nurses: string[];
};

type PopupType = "rota" | "result" | "archive";

function formatDate(value: string | null | undefined) {
  if (!value) return "–";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "–";

  return date
    .toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
    .replace(/\b(am|pm)\b/gi, (value) =>
      value.toUpperCase()
    );
}

function Results() {
  const user = useUser();

  const [results, setResults] = useState<LabResult[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [staffAvailable, setStaffAvailable] = useState(false);

  // Current bed rota
  const [currentRota, setCurrentRota] =
    useState<BedRota | null>(null);

  const [rotaError, setRotaError] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedId, setSelectedId] =
    useState<number | null>(null);

  const [popup, setPopup] =
    useState<PopupType | null>(null);

  const [archiveError, setArchiveError] = useState("");
  const [archiving, setArchiving] = useState(false);

  const archiveLock = useRef(false);
  const archivedIds = useRef<Set<number>>(new Set());

  const selectedResult = results.find(
    (result) => result.result_id === selectedId
  );

  // Retrieve laboratory results from the backend.
  useEffect(() => {
    let active = true;
    let fetching = false;

    const controller = new AbortController();

    async function fetchResults() {
      if (fetching) return;

      fetching = true;

      try {
        const response = await fetch(`${API}/lab-results`, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error(
            "Unable to load laboratory results."
          );
        }

        const data: LabResult[] = await response.json();

        if (active) {
          setResults(
            data.filter(
              (result) =>
                !archivedIds.current.has(result.result_id)
            )
          );

          setError("");
        }
      } catch {
        if (active && !controller.signal.aborted) {
          setError(
            "Unable to load laboratory results."
          );
        }
      } finally {
        fetching = false;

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

  // Retrieve live staff availability from the Staff API.
  useEffect(() => {
    let active = true;
    let fetching = false;

    const controller = new AbortController();

    async function fetchStaff() {
      if (fetching) return;

      fetching = true;

      try {
        const response = await fetch(`${API}/staff`, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Unable to load staff.");
        }

        const data: StaffMember[] = await response.json();

        if (active) {
          setStaff(data);
          setStaffAvailable(true);
        }
      } catch {
        if (active && !controller.signal.aborted) {
          setStaff([]);
          setStaffAvailable(false);
        }
      } finally {
        fetching = false;
      }
    }

    void fetchStaff();

    const interval = window.setInterval(
      fetchStaff,
      5000
    );

    return () => {
      active = false;
      controller.abort();
      window.clearInterval(interval);
    };
  }, []);

  // Match assigned staff with their current shift status.
  function getShiftStatus(
    name: string | null,
    role: "doctor" | "nurse"
  ): boolean | null {
    if (!name || !staffAvailable) return null;

    const matchingStaff = staff.filter(
      (member) =>
        member.name.trim().toLowerCase() ===
          name.trim().toLowerCase() &&
        member.role.toLowerCase() === role
    );

    if (matchingStaff.length !== 1) return null;

    return typeof matchingStaff[0].on_shift === "boolean"
      ? matchingStaff[0].on_shift
      : null;
  }

  // Display staff names with their live shift indicators.
  function renderStaffStatus(
    name: string | null,
    role: "doctor" | "nurse"
  ) {
    if (!name) {
      return (
        <p className="mt-2 font-semibold">
          Not assigned
        </p>
      );
    }

    const onShift = getShiftStatus(name, role);

    return (
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <span className="font-semibold">
          {name}
        </span>

        <span className="text-sm text-gray-600">
          {onShift === null
            ? "Status unavailable"
            : onShift
              ? "On Shift"
              : "Off Shift"}
        </span>

        {onShift !== null && (
          <span
            aria-hidden="true"
            className={`h-3 w-3 shrink-0 rounded-full ${
              onShift
                ? "bg-green-700"
                : "bg-gray-700"
            }`}
          />
        )}
      </div>
    );
  }

  // Open popup and retrieve the latest rota when requested.
  async function openPopup(
    result: LabResult,
    type: PopupType
  ) {
    if (archiveLock.current) return;

    setSelectedId(result.result_id);
    setPopup(type);
    setArchiveError("");
    setRotaError("");
    setCurrentRota(null);

    if (type !== "rota") return;

    try {
      const response = await fetch(`${API}/beds`, {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to load current rota.");
      }

      const beds: BedRota[] = await response.json();

      const bed = beds.find(
        (item) => item.bed_number === result.bed_number
      );

      if (!bed) {
        throw new Error("Bed not found.");
      }

      setCurrentRota(bed);
    } catch {
      setRotaError("Unable to load current rota.");
    }
  }

  // Close popup and clear its temporary data.
  function closePopup() {
    if (archiveLock.current) return;

    setSelectedId(null);
    setPopup(null);
    setArchiveError("");
    setRotaError("");
    setCurrentRota(null);
  }

  // Archive acknowledged results without deleting their records.
  async function archiveResult() {
    if (!selectedResult || archiveLock.current) return;

    setArchiveError("");

    if (!user || user.role !== "lab") {
      setArchiveError(
        "Only lab staff can archive results."
      );
      return;
    }

    if (!selectedResult.acknowledged) {
      setArchiveError(
        "This result must be acknowledged before it can be archived."
      );
      return;
    }

    const resultId = selectedResult.result_id;

    archiveLock.current = true;
    setArchiving(true);

    try {
      const response = await fetch(
        `${API}/lab-results/${resultId}/archive`,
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

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          typeof data?.detail === "string"
            ? data.detail
            : "Unable to archive result."
        );
      }

      if (
        data?.archived !== true ||
        data?.result_id !== resultId
      ) {
        throw new Error(
          "The server did not confirm that the result was archived."
        );
      }

      archivedIds.current.add(resultId);

      setResults((previous) =>
        previous.filter(
          (result) => result.result_id !== resultId
        )
      );

      setSelectedId(null);
      setPopup(null);
      setArchiveError("");
    } catch (error) {
      setArchiveError(
        error instanceof Error
          ? error.message
          : "Unable to archive result."
      );
    } finally {
      archiveLock.current = false;
      setArchiving(false);
    }
  }

  const buttonStyle =
    "flex items-center justify-center gap-2 " +
    "whitespace-nowrap rounded-xl bg-gray-100 " +
    "px-3 py-2.5 text-sm font-semibold text-gray-900 " +
    "shadow-md hover:bg-white transition-colors cursor-pointer";

  return (
    <div className="p-4">

      {/* Page heading */}
      <h1 className="text-4xl font-bold text-gray-800">
        Results
      </h1>

      <p className="mt-2 text-xl text-gray-800">
        View laboratory results and acknowledgement status.
      </p>

      {/* Loading and error messages */}
      {loading && (
        <p className="mt-6 text-gray-700">
          Loading results...
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-6 rounded-lg bg-red-100 p-3 text-red-800"
        >
          {error}
        </p>
      )}

      {/* Laboratory results */}
      <div className="mt-7 space-y-4">

        {results.map((result) => (
          <section
            key={result.result_id}
            className="overflow-hidden rounded-xl bg-gray-300 shadow-md"
          >

            {/* Sample heading */}
            <div className="bg-gray-700 px-5 py-3 text-white">
              <h2 className="text-2xl font-bold">
                {result.sample_id != null
                  ? `Sample #${result.sample_id}`
                  : `Result #${result.result_id}`}
              </h2>
            </div>

            {/* Sample information and actions */}
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 py-3">

              <div className="whitespace-nowrap text-sm text-gray-900">
                Patient:{" "}
                <span className="font-bold">
                  {result.patient_initials ?? "–"}
                </span>
              </div>

              <div className="text-sm text-gray-900">
                <p>Requested</p>
                <p className="mt-1 font-semibold">
                  {formatDate(result.requested_at)}
                </p>
              </div>

              <div className="text-sm text-gray-900">
                <p>Result Sent</p>
                <p className="mt-1 font-semibold">
                  {formatDate(result.created_at)}
                </p>
              </div>

              <div className="text-sm text-gray-900">
                <p>Acknowledged</p>
                <p className="mt-1 font-semibold">
                  {formatDate(result.acknowledged_at)}
                </p>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-3">

                <button
                  type="button"
                  className={buttonStyle}
                  onClick={() =>
                    openPopup(result, "rota")
                  }
                >
                  <RotaIcon />
                  View Rota
                </button>

                <button
                  type="button"
                  className={buttonStyle}
                  onClick={() =>
                    openPopup(result, "result")
                  }
                >
                  <ViewIcon />
                  View Result
                </button>

                <span
                  className={`
                    whitespace-nowrap rounded-xl px-3 py-2.5
                    text-sm font-semibold text-gray-900 shadow-sm
                    ${
                      result.acknowledged
                        ? "bg-green-200"
                        : "bg-amber-200"
                    }
                  `}
                >
                  {result.acknowledged
                    ? "Acknowledged"
                    : "Results Pending"}
                </span>

                <button
                  type="button"
                  aria-label={`Archive result ${result.result_id}`}
                  title="Archive result"
                  onClick={() =>
                    openPopup(result, "archive")
                  }
                  className="
                    flex items-center justify-center
                    rounded-xl bg-gray-100 p-2.5
                    text-red-600 shadow-md
                    hover:bg-red-100 cursor-pointer
                    transition-colors
                  "
                >
                  <TrashIcon />
                </button>

              </div>
            </div>
          </section>
        ))}
      </div>

      {/* Popup */}
      {selectedResult && popup && (
        <div
          className="
            fixed inset-0 z-50 flex items-center
            justify-center bg-black/50 p-4
          "
          onClick={closePopup}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              closePopup();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="popup-title"
            className="
              max-h-[90vh] w-full max-w-lg
              overflow-y-auto rounded-xl
              bg-gray-300 shadow-xl
            "
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            {/* Popup heading */}
            <div className="flex items-center justify-between bg-gray-700 px-5 py-4 text-white">
              <h2
                id="popup-title"
                className="text-2xl font-bold"
              >
                {popup === "rota"
                  ? "Current Rota"
                  : popup === "result"
                    ? "Laboratory Result"
                    : "Archive Result"}
              </h2>

              <button
                type="button"
                onClick={closePopup}
                disabled={archiving}
                aria-label="Close popup"
                autoFocus
                className="
                  cursor-pointer text-3xl
                  hover:text-gray-300
                  disabled:opacity-50
                  disabled:cursor-not-allowed
                "
              >
                ×
              </button>
            </div>

            <div className="space-y-4 p-5 text-gray-900">

              {/* Sample details */}
              <div>
                <h3 className="text-xl font-bold">
                  {selectedResult.sample_id != null
                    ? `Sample #${selectedResult.sample_id}`
                    : `Result #${selectedResult.result_id}`}
                </h3>

                <p className="mt-1">
                  Patient:{" "}
                  {selectedResult.patient_initials ?? "–"}
                </p>

                <p>
                  Bed: {selectedResult.bed_number}
                </p>
              </div>

              {/* Current Rota popup */}
              {popup === "rota" && (
                <>
                  {rotaError && (
                    <p
                      role="alert"
                      className="rounded-lg bg-red-100 p-3 text-red-800"
                    >
                      {rotaError}
                    </p>
                  )}

                  {/* Covering doctors */}
                  <div className="rounded-xl bg-gray-100 p-4">
                    <p className="text-sm text-gray-600">
                      Covering Doctors
                    </p>

                    {currentRota?.doctors.length ? (
                      currentRota.doctors.map((name) => (
                        <div key={name}>
                          {renderStaffStatus(name, "doctor")}
                        </div>
                      ))
                    ) : (
                      <p className="mt-2 font-semibold">
                        {currentRota
                          ? "Not assigned"
                          : rotaError
                            ? "Unable to retrieve assignments."
                            : "No doctors loaded."}
                      </p>
                    )}
                  </div>

                  {/* Covering nurses */}
                  <div className="rounded-xl bg-gray-100 p-4">
                    <p className="text-sm text-gray-600">
                      Covering Nurses
                    </p>

                    {currentRota?.nurses.length ? (
                      currentRota.nurses.map((name) => (
                        <div key={name}>
                          {renderStaffStatus(name, "nurse")}
                        </div>
                      ))
                    ) : (
                      <p className="mt-2 font-semibold">
                        {currentRota
                          ? "Not assigned"
                          : rotaError
                            ? "Unable to retrieve assignments."
                            : "No nurses loaded."}
                      </p>
                    )}
                  </div>

                  {selectedResult.unrouted && (
                    <p className="rounded-lg bg-amber-100 p-3 text-sm text-amber-900">
                      {selectedResult.unrouted_reason
                        ?? "Result has no on-shift recipient."}
                    </p>
                  )}
                </>
              )}

              {/* Laboratory Result popup */}
              {popup === "result" && (
                <>
                  <div>
                    <p className="font-semibold">
                      Priority
                    </p>

                    <span
                      className={`
                        mt-2 inline-block rounded-lg
                        px-3 py-1 font-semibold
                        ${
                          selectedResult.urgency === "highly-urgent"
                            ? "bg-red-200 text-red-800"
                            : selectedResult.urgency === "medium-urgent"
                              ? "bg-amber-200 text-amber-800"
                              : "bg-green-200 text-green-800"
                        }
                      `}
                    >
                      {selectedResult.urgency === "highly-urgent"
                        ? "Highly Urgent"
                        : selectedResult.urgency === "medium-urgent"
                          ? "Medium Urgent"
                          : "Non-Urgent"}
                    </span>
                  </div>

                  <div className="rounded-xl bg-gray-100 p-4">
                    <p className="font-semibold">
                      Summary
                    </p>

                    <p className="mt-2 whitespace-pre-wrap wrap-break-word">
                      {selectedResult.summary
                        ?? "No summary provided."}
                    </p>
                  </div>

                  <div className="rounded-xl bg-gray-100 p-4">
                    <p className="font-semibold">
                      Notes
                    </p>

                    <p className="mt-2 whitespace-pre-wrap wrap-break-word">
                      {selectedResult.notes === undefined
                        ? "Notes unavailable."
                        : selectedResult.notes
                          ?? "No notes provided."}
                    </p>
                  </div>
                </>
              )}

              {/* Archive confirmation popup */}
              {popup === "archive" && (
                <>
                  <p>
                    Are you sure you want to archive this result?
                  </p>

                  <p className="text-sm text-gray-700">
                    Archiving will remove the result from
                    the Results page while preserving its
                    records in the database.
                  </p>

                  {!selectedResult.acknowledged && (
                    <p className="rounded-lg bg-amber-100 p-3 text-sm text-amber-900">
                      This result must be acknowledged
                      before it can be archived.
                    </p>
                  )}

                  {user?.role !== "lab" && (
                    <p className="rounded-lg bg-red-100 p-3 text-sm text-red-800">
                      Only lab staff can archive results.
                    </p>
                  )}

                  {archiveError && (
                    <p
                      role="alert"
                      className="rounded-lg bg-red-100 p-3 text-sm text-red-800"
                    >
                      {archiveError}
                    </p>
                  )}

                  <div className="flex gap-3">

                    <button
                      type="button"
                      onClick={closePopup}
                      disabled={archiving}
                      className="
                        flex-1 rounded-xl bg-gray-100
                        py-3 font-semibold cursor-pointer
                        hover:bg-white
                        disabled:opacity-50
                        disabled:cursor-not-allowed
                      "
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={archiveResult}
                      disabled={
                        archiving ||
                        !selectedResult.acknowledged ||
                        user?.role !== "lab"
                      }
                      className="
                        flex-1 rounded-xl bg-red-600
                        py-3 font-semibold text-white
                        hover:bg-red-700 cursor-pointer
                        disabled:opacity-50
                        disabled:cursor-not-allowed
                      "
                    >
                      {archiving
                        ? "Archiving..."
                        : "Archive"}
                    </button>

                  </div>
                </>
              )}

              {/* Close button */}
              {popup !== "archive" && (
                <button
                  type="button"
                  onClick={closePopup}
                  className="
                    w-full rounded-xl bg-black py-3
                    font-semibold text-white
                    hover:bg-gray-700 cursor-pointer
                  "
                >
                  Close
                </button>
              )}

            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default Results;
