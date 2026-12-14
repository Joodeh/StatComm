import { useState } from "react";
import { BedItem } from "./BedItem";


const DOCTORS = ["Dr. Harry", "Dr. Susie", "Dr. Theo", "Dr. Raiden", "Dr. Mario", "Dr. G-Man"];
const NURSES = ["Kim Kitsuragi", "Ralsei", "Madeline", "Liu Kang", "Luigi", "Chell"];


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
  const [doctors, setDoctors] = useState(bed.doctors);
  const [nurses, setNurses] = useState(bed.nurses);
  const [errorMessage, setErrorMessage] = useState("");

  function toggleDoctor(name: string) {
    if (doctors.includes(name)) {
      setDoctors(doctors.filter((n) => n !== name));
    } else {
      setDoctors([...doctors, name]);
    }
  }

  function toggleNurse(name: string) {
    if (nurses.includes(name)) {
      setNurses(nurses.filter((n) => n !== name));
    } else {
      setNurses([...nurses, name]);
    }
  }
   const availableDoctors = DOCTORS.filter((name) => !doctors.includes(name));
  const availableNurses = NURSES.filter((name) => !nurses.includes(name));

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

    if (doctors.length === 0) {
      setErrorMessage("Please choose at least one doctor");
      return;
    }

    if (nurses.length === 0) {
      setErrorMessage("Please choose at least one nurse");
      return;
    }

    // the status is not edited here, it updates from the lab results
    onSave(
      new BedItem(bed.id, bed.bedNumber, patient.trim().toUpperCase(), ageNumber, doctors, nurses, bed.status)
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

            {/* Doctors */}
            <div className="mb-4">
            <p className="text-sm text-gray-800">Doctor(s) (click a name to move it)</p>
            <div className="grid grid-cols-2 gap-3 mt-1">
              <div>
                <p className="text-xs text-gray-800">Available</p>
                <div className="bg-white h-28 overflow-y-auto rounded-lg border border-black p-2">
                  {availableDoctors.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => toggleDoctor(name)}
                      className="block w-full text-left rounded-md px-2 py-1 font-semibold
                        hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-black"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs text-gray-800">Assigned</p>
                <div className="bg-white h-28 overflow-y-auto rounded-lg border border-black p-2">
                  {doctors.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => toggleDoctor(name)}
                      className="block w-full text-left rounded-md px-2 py-1 font-semibold
                        hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-black"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
          {/* Nurses */}
          <div className="mb-4">
            <p className="text-sm text-gray-800">Nurse(s) (click a name to move it)</p>
            <div className="grid grid-cols-2 gap-3 mt-1">
              <div>
                <p className="text-xs text-gray-800">Available</p>
                <div className="bg-white h-28 overflow-y-auto rounded-lg border border-black p-2">
                  {availableNurses.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => toggleNurse(name)}
                      className="block w-full text-left rounded-md px-2 py-1 font-semibold
                        hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-black"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs text-gray-800">Assigned</p>
                <div className="bg-white h-28 overflow-y-auto rounded-lg border border-black p-2">
                  {nurses.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => toggleNurse(name)}
                      className="block w-full text-left rounded-md px-2 py-1 font-semibold
                        hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-black"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

 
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