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
  const samples: SampleRequest[] = [
    {id: 1, bedNumber: 11, patient: "SDray", test: "Blood test", doctor: "Dr Jawad", status: "Ready" },
    {id: 2, bedNumber: 12, patient: "MJawad", test: "Urine test", doctor: "Dr Sam", status: "Testing" },
    {id: 3, bedNumber: 13, patient: "Aloannou", test: "Allergy test", doctor: "Dr Arav", status: "Collected" },
  ];
  const steps = ["Collected", "Testing", "Ready"];
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-400 p-4">
      <section
        className="
        w-full
        max-w-2xl
        lg:max-w-4xl
        rounded-3xl
        bg-gray-300
        shadow-black
        shadow-md
        p-6
      "
      >
        <h1
          className="
          text-3xl
          md:text-4xl
          lg:text-5xl
          font-semibold
          text-center
          mb-10
        "
        >
          Queue Sample Page Example
        </h1>
      </section>
    </main>
  );
}

export default Sample;
