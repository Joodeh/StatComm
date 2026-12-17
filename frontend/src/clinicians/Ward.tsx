import { BedItem } from "./components/BedItem";
import BedCard from "./components/BedCard";
import EditBed from "./components/EditBed";
import { useState, useEffect } from "react";
import { API } from "../api";

type BedResponse = {
  id: number;
  bed_number: number;
  patient_initials: string | null;
  patient_age: number | null;
  doctors: string[];
  nurses: string[];
  doctor_ids: number[];
  nurse_ids: number[];
  status: string;
};

function Ward() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [savedMessage, setSavedMessage] = useState("");
  const [error, setError] = useState("");

  const [beds, setBeds] = useState<BedItem[]>([]);
  const editingBed = beds.find((bed) => bed.id === editingId);

  useEffect(() => {
    async function fetchBeds() {
      try {
        const response = await fetch(`${API}/beds`);

        if (!response.ok) {
          throw new Error("Failed to fetch beds");
        }

        const data: BedResponse[] = await response.json();

        const bedItems = data.map(
          (bed) =>
            new BedItem(
              bed.id,
              bed.bed_number,
              bed.patient_initials ?? "",
              bed.patient_age ?? 0,
              bed.doctors,
              bed.nurses,
              bed.doctor_ids,
              bed.nurse_ids,
              bed.status,
            ),
        );

        setBeds(bedItems);
      } catch {
        setError("Cannot reach the server. Is the backend running?");
      }
    }

    fetchBeds();

    const interval = setInterval(fetchBeds, 2000);

    return () => clearInterval(interval);
  }, []);

  // Filter rules for search bar and drop down select
  const filteredBeds = beds.filter((bed) => {
    const FilterRules =
      bed.patient.toLowerCase().includes(search.toLowerCase()) ||
      // numbers turned to strings
      bed.bedNumber.toString().includes(search.toLowerCase()) ||
      bed.doctors.join(" ").toLowerCase().includes(search.toLowerCase()) ||
      bed.nurses.join(" ").toLowerCase().includes(search.toLowerCase());

    const StatusMatch = statusFilter === "All" || statusFilter === bed.status;

    return StatusMatch && FilterRules;
  });

  return (
    <>
      <div className="p-4">
        <div className="mb-6">
          <h1 className="text-4xl font-bold text-gray-800">Ward Overview</h1>
          <p className="text-xl text-gray-800 mt-2">
            Monitor bed availability and patient information.
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <p className="mb-6 rounded-md border-2 border-red-700 bg-red-200 p-4 text-center text-red-900">
            {error}
          </p>
        )}

        {/* Search Bar*/}
        <div className="mb-6">
          <input
            type="text"
            placeholder="Search patients/beds/staff..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className=" bg-white w-full max-w-md rounded-lg border
           border-black p-3 shadow-md shadow-gray-950 hover:bg-gray-200
           focus:outline-none focus:ring-2 focus:ring-black focus:bg-gray-200
           transition duration-300"
          />
        </div>

        {/* Filter by Status*/}
        <p className="text-lg text-gray-800 mt-2">Filter by Status: </p>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="mb-4 h-10 border rounded-b-3xl px-4 py-1
         bg-white focus:bg-gray-600 focus:ring-2 focus:ring-black shadow-md 
         shadow-gray-950 focus:text-white 
         hover:bg-gray-600 hover:text-white
         transition duration-300
         w-full max-w-md"
          aria-label="Select filter options"
          id="FilterSelect"
        >
          <option value="All">All Statuses</option>
          <option value="Action Needed">Action Needed</option>
          <option value="Stable">Stable</option>
          <option value="Awaiting Results">Awaiting Results</option>
        </select>

        {savedMessage && (
          <p
            role="status"
            className="mb-6 max-w-md rounded-lg border-2 bg-green-300 px-4 py-3 font-semibold"
          >
            {savedMessage}
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredBeds.length === 0 ? (
            <p className="text-2xl">
              No results found based on your search filters!
            </p>
          ) : (
            filteredBeds.map((bed) => (
              <BedCard
                key={bed.id}
                {...bed}
                onEdit={() => setEditingId(bed.id)}
              />
            ))
          )}
        </div>

        {/* Edit window for the selected bed */}
        {editingBed && (
          <EditBed
            bed={editingBed}
            onSave={async (updatedBed) => {
              try {
                // Update patient details
                const bedResponse = await fetch(
                  `${API}/beds/${updatedBed.id}`,
                  {
                    method: "PUT",
                    headers: {
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                      patient_initials: updatedBed.patient,
                      patient_age: updatedBed.age,
                    }),
                  },
                );

                if (!bedResponse.ok) {
                  throw new Error("Failed to update patient details");
                }

                // Update assigned doctors and nurses
                const rotaResponse = await fetch(
                  `${API}/beds/${updatedBed.id}/rota`,
                  {
                    method: "PUT",
                    headers: {
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                      staff_ids: [
                        ...updatedBed.doctorIds,
                        ...updatedBed.nurseIds,
                      ],
                    }),
                  },
                );

                if (!rotaResponse.ok) {
                  throw new Error("Failed to update bed rota");
                }

                // Update frontend state after successful requests
                setBeds((currentBeds) =>
                  currentBeds.map((bed) =>
                    bed.id === updatedBed.id ? updatedBed : bed,
                  ),
                );

                setSavedMessage(`Bed ${updatedBed.bedNumber} updated`);
                setTimeout(() => setSavedMessage(""), 4000);
                setEditingId(null);
              } catch (error) {
                console.error("Failed to save bed:", error);
                setSavedMessage("Failed to save bed. Please try again.");
              }
            }}
            onClose={() => setEditingId(null)}
          />
        )}
      </div>
    </>
  );
}

export default Ward;
