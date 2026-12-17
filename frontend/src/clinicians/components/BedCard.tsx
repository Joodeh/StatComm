import { useState } from "react";
import { BedItem } from "./BedItem";
import { useNavigate } from "react-router";
import RequestSample from "./RequestSample";
import Button from "../../components/Button";

function BedCard(props: BedItem & { onEdit: () => void }) {
  const navigate = useNavigate();
  const [requestingSample, setRequestingSample] = useState(false);

  return (
    <div className="relative rounded-xl bg-gray-300 shadow-md">
      {/* Card Header */}
      <div className="rounded-t-xl bg-gray-700 px-5 py-4 text-white">
        <h2 className="text-2xl">Bed {props.bedNumber}</h2>
      </div>

      <div className="p-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-800">Patient</p>
            <p className="font-semibold">{props.patient}</p>
          </div>

          <div>
            <p className="text-sm text-gray-800">Age</p>
            <p className="font-semibold">{props.age}</p>
          </div>

          <div>
            <p className="text-sm text-gray-800">Doctor(s)</p>
            <p className="font-semibold">{props.doctors.join(", ")}</p>
          </div>

          <div>
            <p className="text-sm text-gray-800">Nurse(s)</p>
            <p className="font-semibold">{props.nurses.join(", ")}</p>
          </div>
        </div>

        <div className="mt-5 border-t border-gray-400 pt-4">
          <p className="text-sm text-gray-800">Status</p>

          <button
            type="button"
            disabled={props.status !== "Action Needed"}
            onClick={() => navigate("/clinicians/alerts")}
            className={`mt-2 inline-block rounded-full border-2 px-3 py-1 ${
              props.status === "Action Needed"
                ? "cursor-pointer bg-red-300 transition hover:bg-red-500 hover:shadow-lg"
                : props.status === "Awaiting Results"
                  ? "bg-yellow-200"
                  : "bg-green-300"
            }`}
          >
            {props.status}
          </button>
        </div>

        {/* Actions */}
        <div className="mt-5 flex flex-wrap gap-3 border-t border-gray-400 pt-4">
          <Button variant="secondary" onClick={props.onEdit}>
            Edit Bed
          </Button>

          <Button onClick={() => setRequestingSample(true)}>
            Request Sample
          </Button>
        </div>
      </div>

      {requestingSample && (
        <RequestSample
          bedNumber={props.bedNumber}
          onClose={() => setRequestingSample(false)}
        />
      )}
    </div>
  );
}

export default BedCard;
