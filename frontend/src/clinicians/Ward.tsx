import { BedItem } from "./components/BedItem";
import BedCard from "./components/BedCard";

function Ward() {
  const beds = [
    new BedItem(
      1,
      101,
      "TC",
      65,
      "Dr. Harry",
      "Kim Kitsuragi",
      "Stable",
    ),
    new BedItem(
      2,
      102,
      "KD",
      72,
      "Dr. Susie",
      "Ralsei",
      "Urgent",
    ),
    new BedItem(
      3,
      103,
      "MO",
      58,
      "Dr. Theo",
      "Madeline",
      "Results Pending",
    ),
        new BedItem(
      3,
      103,
      "SZ",
      35,
      "Dr. Raiden",
      "Liu Kang",
      "Results Pending",
    ),
        new BedItem(
      3,
      103,
      "PP",
      25,
      "Dr. Mario",
      "Luigi",
      "Results Pending",
    ),
        new BedItem(
      3,
      103,
      "GF",
      28,
      "Dr. G-Man",
      "Chell",
      "Acknowledged",
    )
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {beds.map((bed) => (
        <BedCard key={bed.id} {...bed} />
      ))}
    </div>
  );
}

export default Ward;
