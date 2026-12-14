import { useState } from "react";
import { BedItem } from "./BedItem";


const DOCTORS = ["Dr. Harry", "Dr. Susie", "Dr. Theo", "Dr. Raiden", "Dr. Mario", "Dr. G-Man"];
const NURSES = ["Kim Kitsuragi", "Ralsei", "Madeline", "Liu Kang", "Luigi", "Chell"];
const STATUSES = ["Stable", "Urgent", "Results Pending", "Acknowledged"];


function EditBed({
  bed,
  onSave,
  onClose,
}: {
  bed: BedItem;
  onSave: (updatedBed: BedItem) => void;
  onClose: () => void;
}) {
  const [patient, setPatient] = useState(bed.patient);
  const [age, setAge] = useState(String(bed.age));
  const [doctor, setDoctor] = useState(bed.doctor);
  const [nurse, setNurse] = useState(bed.nurse);
  const [status, setStatus] = useState(bed.status);
  const [errorMessage, setErrorMessage] = useState("");

  function handleSave() {
    if (!/^[A-Za-z]{2,3}$/.test(patient.trim())) {
      setErrorMessage("Patient initials must be 2 or 3 letters, e.g. AK");
      return;
    }

    const ageNumber = Number(age);
    if (age.trim() === "" || !Number.isInteger(ageNumber) || ageNumber < 0 || ageNumber > 120) {
      setErrorMessage("Please enter an age from 0 to 120");
      return;
    }

    onSave(
      new BedItem(bed.id, bed.bedNumber, patient.trim().toUpperCase(), ageNumber, doctor, nurse, status)
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className="bg-gray-300 rounded-xl shadow-md w-full max-w-lg max-h-full overflow-y-auto"
      >
        <div className="bg-gray-700 text-white px-5 py-4 rounded-t-xl">
          <h2 id="dialog-title" className="text-2xl">
            Edit bed {bed.bedNumber}
          </h2>
          <p className="text-sm text-gray-200">Change the patient details and who is covering</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSave();
          }}
          className="p-5"
        >
          <label htmlFor="patient" className="text-sm text-gray-800">Patient initials</label>
          <input
            id="patient"
            type="text"
            maxLength={3}
            autoComplete="off"
            value={patient}
            onChange={(e) => setPatient(e.target.value)}
            className="bg-white w-full rounded-lg border border-black p-3 mb-4 shadow-md shadow-gray-950
              hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-black focus:bg-gray-200
              transition duration-300"
          />

          <label htmlFor="age" className="text-sm text-gray-800">Age</label>
          <input
            id="age"
            type="number"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            className="bg-white w-full rounded-lg border border-black p-3 mb-4 shadow-md shadow-gray-950
              hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-black focus:bg-gray-200
              transition duration-300"
          />

          <label htmlFor="doctor" className="text-sm text-gray-800">Doctor</label>
          <select
            id="doctor"
            value={doctor}
            onChange={(e) => setDoctor(e.target.value)}
            className="bg-white w-full rounded-lg border border-black p-3 mb-4 shadow-md shadow-gray-950
              hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-black focus:bg-gray-200
              transition duration-300"
          >
            {DOCTORS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <label htmlFor="nurse" className="text-sm text-gray-800">Nurse</label>
          <select
            id="nurse"
            value={nurse}
            onChange={(e) => setNurse(e.target.value)}
            className="bg-white w-full rounded-lg border border-black p-3 mb-4 shadow-md shadow-gray-950
              hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-black focus:bg-gray-200
              transition duration-300"
          >
            {NURSES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <label htmlFor="status" className="text-sm text-gray-800">Status</label>
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="bg-white w-full rounded-lg border border-black p-3 mb-4 shadow-md shadow-gray-950
              hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-black focus:bg-gray-200
              transition duration-300"
          >
            {STATUSES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>

          {errorMessage && <p className="text-red-700 font-semibold mb-4">{errorMessage}</p>}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-black px-6 py-2 font-semibold
                hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-black transition duration-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-black px-6 py-2 text-white font-semibold
                hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-black
                focus:ring-offset-2 transition duration-300"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditBed;