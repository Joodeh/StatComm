
import { useState } from "react";

import Button from "../../components/Button";
import Dialog from "../../components/Dialog";
import { API } from "../../api";
import { useUser } from "../../hooks/useUser";

type RequestSampleProps = {
  bedNumber: number;
  onClose: () => void;
};

function RequestSample({ bedNumber, onClose }: RequestSampleProps) {
  const user = useUser();

  const [testName, setTestName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (!testName) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API}/samples`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bed_number: bedNumber,
          test_name: testName,
          requested_by_id: user?.id ?? null,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to request sample.");
      }

      setSuccess("Sample request submitted successfully.");
      setTestName("");
    } catch {
      setError("Could not submit sample request. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog
      title="Request Sample"
      subtitle={`Bed ${bedNumber}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="quiet" onClick={onClose}>
            {success ? "Close" : "Cancel"}
          </Button>

          <Button
            onClick={handleSubmit}
            disabled={!testName || loading}
          >
            {loading ? "Submitting..." : "Submit Request"}
          </Button>
        </>
      }
    >
      <label
        htmlFor="sample-type"
        className="mb-2 block font-semibold text-gray-800"
      >
        Sample Type
      </label>

      <select
        id="sample-type"
        value={testName}
        onChange={(event) => setTestName(event.target.value)}
        className="w-full rounded-lg border-2 border-gray-500 bg-white p-3"
        disabled={loading}
      >
        <option value="">Select a sample type</option>
        <option value="Blood Test">Blood Test</option>
        <option value="Urine Test">Urine Test</option>
        <option value="Stool Test">Stool Test</option>
        <option value="Swab Test">Swab Test</option>
      </select>

      {error && (
        <p className="mt-4 rounded-md border-2 border-red-700 bg-red-200 p-3 text-red-900">
          {error}
        </p>
      )}

      {success && (
        <p className="mt-4 rounded-md border-2 border-green-700 bg-green-200 p-3 text-green-900">
          {success}
        </p>
      )}
    </Dialog>
  );
}

export default RequestSample;
