import { BedItem } from "./components/BedItem";
import BedCard from "./components/BedCard";
import EditBed from "./components/EditBed";
import { useState, useEffect } from "react";
import { API } from "../api";

type BedResponse = {
  id: number;
  bed_number: number;
  patient_initials: string;
  patient_age: number;
  doctors: string[];
  nurses: string[];
  status: string;
};

function Ward() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [savedMessage, setSavedMessage] = useState("");

  // TODO: currently beds are hardcoded entries if we have time we can fetch and display using fastAPI
  // TODO: Rota Management and viewing individual beds and staff associated with them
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
              bed.patient_initials,
              bed.patient_age,
              bed.doctors,
              bed.nurses,
              bed.status,
            ),
        );

        setBeds(bedItems);

        // We'll convert the API data into BedItem objects here.
      } catch (error) {
        console.log("Failed to fetch beds:", error);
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
      bed.patient.toLowerCase().includes(search.toLowerCase()) ||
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
          <option value="Urgent">Urgent</option>
          <option value="Stable">Stable</option>
          <option value="Results Pending">Results Pending</option>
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
              No results found based on your seach filters!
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
            onSave={(updatedBed) => {
              setBeds(
                beds.map((bed) =>
                  bed.id === updatedBed.id ? updatedBed : bed,
                ),
              );
              setSavedMessage(`Bed ${updatedBed.bedNumber} updated`);
              setTimeout(() => setSavedMessage(""), 4000);
              setEditingId(null);
            }}
            onClose={() => setEditingId(null)}
          />
        )}
      </div>
    </>
  );
}

export default Ward;
