import { useState } from "react";
import { BedItem } from "./BedItem";

// TODO: currently the staff lists are hardcoded, if we have time we can fetch them using fastAPI
const DOCTORS = ["Dr. Harry", "Dr. Susie", "Dr. Theo", "Dr. Raiden", "Dr. Mario", "Dr. G-Man"];
const NURSES = ["Kim Kitsuragi", "Ralsei", "Madeline", "Liu Kang", "Luigi", "Chell"];
const STATUSES = ["Stable", "Urgent", "Results Pending", "Acknowledged"];

// props:
// bed (BedItem): the bed being edited, the form starts filled in with its current details
// onSave (function): runs with the updated bed when Save Changes is pressed
// onClose (function): runs when the window is closed without saving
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

  const [patientError, setPatientError] = useState("");
  const [ageError, setAgeError] = useState("");

  function handleSubmit() {
    // checking the fields, an empty message means the field is fine
    const patientProblem = /^[A-Za-z]{2,3}$/.test(patient.trim())
      ? ""
      : "Enter 2 or 3 letters, e.g. AK";
    const ageProblem =
      age.trim() !== "" && Number.isInteger(Number(age)) && Number(age) >= 0 && Number(age) <= 120
        ? ""
        : "Enter an age from 0 to 120";

    setPatientError(patientProblem);
    setAgeError(ageProblem);

    if (patientProblem || ageProblem) {
      return;
    }

    onSave(
      new BedItem(bed.id, bed.bedNumber, patient.trim().toUpperCase(), Number(age), doctor, nurse, status)
    );
  }

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Edit bed ${bed.bedNumber}`}
        className="w-full max-w-lg max-h-full overflow-y-auto rounded-xl bg-gray-300 shadow-md p-5"
      >
        <h2 className="text-3xl font-bold text-gray-800 mb-6">Edit Bed {bed.bedNumber}</h2>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          noValidate
        >
          {/* Patient initials */}
          <label htmlFor="patient" className="text-sm text-gray-800">
            Patient initials
          </label>
          <input
            id="patient"
            name="patient"
            type="text"
            maxLength={3}
            autoComplete="off"
            value={patient}
            onChange={(e) => setPatient(e.target.value)}
            className="
            w-full
            rounded-md
            border border-black
            bg-transparent
            p-4
            mt-1
            outline-none
            focus:ring-2 focus:ring-black focus:bg-gray-400
            hover:bg-gray-400 hover:ring-2 hover:ring-black
            transition
          "
          />
          <p className="mt-1 min-h-5 text-sm text-red-800">{patientError}</p>

          {/* Age */}
          <label htmlFor="age" className="text-sm text-gray-800">
            Age
          </label>
          <input
            id="age"
            name="age"
            type="number"
            min={0}
            max={120}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            className="
            w-full
            rounded-md
            border border-black
            bg-transparent
            p-4
            mt-1
            outline-none
            focus:ring-2 focus:ring-black focus:bg-gray-400
            hover:bg-gray-400 hover:ring-2 hover:ring-black
            transition
          "
          />
          <p className="mt-1 min-h-5 text-sm text-red-800">{ageError}</p>

          {/* Doctor */}
          <label htmlFor="doctor" className="text-sm text-gray-800">
            Doctor
          </label>
          <select
            id="doctor"
            name="doctor"
            value={doctor}
            onChange={(e) => setDoctor(e.target.value)}
            className="
            w-full
            rounded-md
            border border-black
            bg-transparent
            p-4
            mt-1
            mb-5
            outline-none
            focus:ring-2 focus:ring-black focus:bg-gray-400
            hover:bg-gray-400 hover:ring-2 hover:ring-black
            transition
          "
          >
            {DOCTORS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          {/* Nurse */}
          <label htmlFor="nurse" className="text-sm text-gray-800">
            Nurse
          </label>
          <select
            id="nurse"
            name="nurse"
            value={nurse}
            onChange={(e) => setNurse(e.target.value)}
            className="
            w-full
            rounded-md
            border border-black
            bg-transparent
            p-4
            mt-1
            mb-5
            outline-none
            focus:ring-2 focus:ring-black focus:bg-gray-400
            hover:bg-gray-400 hover:ring-2 hover:ring-black
            transition
          "
          >
            {NURSES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          {/* Status */}
          <label htmlFor="status" className="text-sm text-gray-800">
            Status
          </label>
          <select
            id="status"
            name="status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="
            w-full
            rounded-md
            border border-black
            bg-transparent
            p-4
            mt-1
            mb-6
            outline-none
            focus:ring-2 focus:ring-black focus:bg-gray-400
            hover:bg-gray-400 hover:ring-2 hover:ring-black
            transition
          "
          >
            {STATUSES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>

          {/* Cancel and save */}
          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              onClick={onClose}
              className="
              rounded-md
              border border-black
              px-8 py-3
              font-semibold
              hover:bg-gray-400
              focus:ring-2 focus:ring-black focus:bg-gray-400
              transition
            "
            >
              Cancel
            </button>

            <button
              type="submit"
              className="
              rounded-md
              bg-black
              px-8 py-3
              text-white
              font-semibold
              hover:bg-gray-700
              focus:ring-2 focus:ring-black focus:bg-gray-700
              transition
            "
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditBed;