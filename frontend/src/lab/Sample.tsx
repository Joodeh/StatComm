// TODO (for Sam): refactor your code to fit in this page.
import { useState } from "react";
type SampleRequest = {
  id: number;
  bedNumber: number;
  patient: string;
  test: string;
  doctor: string;
  status: "Collected" | "Testing" | "Ready";
};

function Sample() {
  // TODO: Hardcoded examples fetch later
  const samples: SampleRequest[] = [
    {id: 1, bedNumber: 11, patient: "SDray", test: "Blood test", doctor: "Dr Jawad", status: "Ready" },
    {id: 2, bedNumber: 12, patient: "MJawad", test: "Urine test", doctor: "Dr Sam", status: "Testing" },
    {id: 3, bedNumber: 13, patient: "Aloannou", test: "Allergy test", doctor: "Dr Arav", status: "Collected" },
  ];
  const steps = ["Collected", "Testing", "Ready"];
   return (
    <div className="p-4">
      <div className="mb-6">
        <h1 className="text-4xl font-bold text-gray-800">Sample Queue</h1>
        <p className="text-xl text-gray-800 mt-2">
          Track requested samples and send results when they are ready.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {samples.map((sample) => (
          <div key={sample.id} className="bg-gray-300 rounded-xl shadow-md">
            <div className="bg-gray-700 text-white px-5 py-4 rounded-t-xl">
              <h2 className="text-2xl">Bed {sample.bedNumber}</h2>
            </div>

            <div className="p-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-800">Patient</p>
                  <p className="font-semibold">{sample.patient}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-800">Test</p>
                  <p className="font-semibold">{sample.test}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-800">Requested by</p>
                  <p className="font-semibold">{sample.doctor}</p>
                </div>
              </div>

              <div className="mt-5 border-t pt-4">
                <p className="text-sm text-gray-800 mb-2">Progress</p>
                <div className="flex flex-wrap gap-2">
                  {steps.map((step) => (
                    <span
                      key={step}
                      className={`rounded-full border-2 px-3 py-1 text-sm ${
                        steps.indexOf(step) <= steps.indexOf(sample.status)
                          ? "bg-gray-700 text-white"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {step}
                    </span>
                  ))}
                </div>
              </div>
              <button
                disabled={sample.status !== "Ready"}
                className="mt-5 rounded-md bg-black px-6 py-2 text-white font-semibold
                  hover:bg-gray-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                Send results
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Sample;
