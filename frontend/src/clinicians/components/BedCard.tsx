import { BedItem } from "./BedItem";
import { useNavigate } from "react-router";

function BedCard(props: BedItem & { onEdit: () => void }) {
  const navigate = useNavigate();
          
  return (
    <div className="relative bg-gray-300 rounded-xl shadow-md">
      {/* Card Header */}
      <div className="bg-gray-700 text-white px-5 py-4 rounded-t-xl">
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

        <div className="mt-5 border-t pt-4">
          <p className="text-sm text-gray-800">Status</p>

          <button
            type="button"
            disabled={props.status === "Stable" || props.status === "Acknowledged"}
            onClick={() => navigate("/clinicians/alerts")}
            className={`inline-block mt-4 border-2 rounded-full px-3 py-1 ${
              props.status === "Urgent"
                ? "bg-red-300 cursor-pointer hover:shadow-lg "
                : props.status === "Results Pending"
                  ? "bg-yellow-200 cursor-pointer hover:shadow-lg "
                  : props.status === "Acknowledged"
                    ? "bg-green-300"
                    : "bg-gray-100 text-gray-700"
            }`}
          >
            {props.status}
          </button>
          </div>
        </div>
      <button
        onClick={props.onEdit}
        className="absolute bottom-5 right-5 px-2 py-1 text-gray-800 hover:bg-gray-400 cursor-pointer "
      >
        Edit
      </button>   
      </div>
  );
}

export default BedCard;
