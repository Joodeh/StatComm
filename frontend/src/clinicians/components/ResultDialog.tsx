import Dialog from "../../components/Dialog";
import { URGENCY_STYLE, formatTime } from "../../hooks/useAlerts";
import type { Alert } from "../../hooks/useAlerts";

function parseValues(raw: string | null) {
  if (raw === null || raw.trim() === "") return [];

  return raw
    .split(/[\n;]/)
    .map((line) => line.trim())
    .filter((line) => line.includes(":"))
    .map((line) => {
      const divider = line.indexOf(":");
      return {
        name: line.slice(0, divider).trim(),
        value: line.slice(divider + 1).trim(),
      };
    });
}

type ResultDialogProps = {
  alert: Alert;
  onClose: () => void;
  onAcknowledge: (alertId: number) => void;
};

function ResultDialog({ alert, onClose, onAcknowledge }: ResultDialogProps) {
  const values = parseValues(alert.result_values);
  const acknowledged = alert.status === "acknowledged";

  return (
    <Dialog
      title={`Results · Bed ${alert.bed_number}`}
      subtitle={`Patient ${alert.patient_initials ?? "Unknown"} · sent ${formatTime(alert.created_at)}`}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-black px-6 py-2 font-semibold
            hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-black
            transition duration-300"
          >
            Close
          </button>

          {!acknowledged && (
            <button
              type="button"
              onClick={() => {
                onAcknowledge(alert.id);
                onClose();
              }}
              className="rounded-md bg-black px-6 py-2 font-semibold text-white
              hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-black
              focus:ring-offset-2 transition duration-300"
            >
              Acknowledge
            </button>
          )}
        </>
      }
    >
      <p
        className={`mb-4 inline-block rounded-full border-2 border-black px-3 py-1 text-sm font-semibold ${URGENCY_STYLE[alert.urgency]}`}
      >
        {alert.urgency}
      </p>

      {values.length > 0 && (
        <table className="mb-4 w-full border-collapse text-left">
          <caption className="sr-only">Result values</caption>
          <thead>
            <tr className="border-b-2 border-gray-700">
              <th scope="col" className="py-2 text-sm text-gray-800">
                Parameter
              </th>
              <th scope="col" className="py-2 text-sm text-gray-800">
                Value
              </th>
            </tr>
          </thead>
          <tbody>
            {values.map((row) => (
              <tr key={row.name} className="border-b border-gray-400">
                <td className="py-2">{row.name}</td>
                <td className="py-2 font-semibold">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3 className="text-sm text-gray-800">Summary</h3>
      <p className="mb-4 rounded-lg bg-white p-3 font-semibold">
        {alert.summary ?? "No summary provided."}
      </p>

      <h3 className="text-sm text-gray-800">Notes</h3>
      <p className="mb-4 rounded-lg bg-white p-3">
        {alert.notes ?? "No notes provided."}
      </p>

      {acknowledged && alert.acknowledged_at && (
        <p className="rounded-lg border-2 border-black bg-green-300 p-3 font-semibold">
          Acknowledged by {alert.acknowledged_by ?? "a colleague"} at{" "}
          {formatTime(alert.acknowledged_at)}
        </p>
      )}
    </Dialog>
  );
}

export default ResultDialog;
