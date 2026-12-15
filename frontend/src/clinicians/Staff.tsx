import { useState, useEffect } from "react";
import { EmailIcon, PhoneIcon } from "../components/Icons";
import { API } from "../api";

type StaffMember = {
  id: number;
  name: string;
  role: string;
  contact: string;
  email: string;
  on_shift: boolean;
};

function Staff() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All Roles");
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchStaff() {
      try {
        const response = await fetch(`${API}/staff`);

        if (!response.ok) {
          throw new Error("Failed to fetch staff");
        }

        const data = await response.json();
        setStaff(data);
      } catch {
        setError("Cannot reach the server. Is the backend running?");
      }
    }
    fetchStaff();
  }, []);

  // Search and role filtering
  const filteredStaff = staff.filter((member) => {
    const matchesSearch =
      member.name.toLowerCase().includes(search.toLowerCase()) ||
      member.role.toLowerCase().includes(search.toLowerCase());

    const matchesRole =
      roleFilter === "All Roles" || member.role === roleFilter;

    return matchesSearch && matchesRole;
  });

  return (
    <div className="p-4">
      <div className="mb-6">
        <h1 className="text-4xl font-bold text-gray-800">Staff Directory</h1>
        <p className="text-xl text-gray-800 mt-2">
          View staff information and availability.
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <p className="mb-6 rounded-md border-2 border-red-700 bg-red-200 p-4 text-center text-red-900">
          {error}
        </p>
      )}

      {/* Search Bar */}
      <div className="mb-6">
        <input
          type="text"
          placeholder="Search staff..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-white w-full max-w-md rounded-lg border
          border-black p-3 shadow-md shadow-gray-950 hover:bg-gray-200
          focus:outline-none focus:ring-2 focus:ring-black focus:bg-gray-200
          transition duration-300"
        />
      </div>

      {/* Filter by Role */}
      <p className="text-lg text-gray-800 mt-2">Filter by Role:</p>
      <select
        value={roleFilter}
        onChange={(e) => setRoleFilter(e.target.value)}
        className="mb-4 h-10 border rounded-b-3xl px-4 py-1
        bg-white focus:bg-gray-600 focus:ring-2 focus:ring-black shadow-md
        shadow-gray-950 focus:text-white
        hover:bg-gray-600 hover:text-white
        transition duration-300
        w-full max-w-md"
        aria-label="Select staff role"
        id="RoleSelect"
      >
        <option value="All Roles">All Roles</option>
        <option value="doctor">Doctor</option>
        <option value="nurse">Nurse</option>
        <option value="lab">Lab</option>
        <option value="admin">Admin</option>
      </select>

      {/* Staff Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-700 text-white text-left text-lg">
              <th className="border border-black p-4">Staff Member</th>
              <th className="border border-black p-4">Role</th>
              <th className="border border-black p-4">Status</th>
              <th className="border border-black p-4">Contact</th>
            </tr>
          </thead>

          <tbody>
            {filteredStaff.map((member) => (
              <tr key={member.id} className="bg-gray-300 hover:bg-gray-200">
                <td className="border border-black p-4">{member.name}</td>

                <td className="border border-black p-4">
                  {member.role.charAt(0).toUpperCase() + member.role.slice(1)}
                </td>

                <td className="border border-black p-4">
                  <div className="flex items-center gap-3">
                    <p
                      className={`h-3 w-3 rounded-full ${
                        member.on_shift ? "bg-green-700" : "bg-gray-700"
                      }`}
                    />
                    <p>{member.on_shift ? "On Shift" : "Off Shift"}</p>
                  </div>
                </td>

                <td className="border border-black p-4">
                  <div className="flex justify-evenly text-2xl">
                    <a
                      href={`tel:${member.contact}`}
                      title="Call staff member"
                      className="p-1 rounded-lg hover:bg-gray-400 focus:bg-gray-400 transition"
                    >
                      <PhoneIcon />
                    </a>

                    <a
                      href={`mailto:${member.email}`}
                      title="Email staff member"
                      className="p-1 rounded-lg hover:bg-gray-400 focus:bg-gray-400 transition "
                    >
                      <EmailIcon />
                    </a>
                  </div>
                </td>
              </tr>
            ))}

            {filteredStaff.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="p-6 text-center text-3xl bg-gray-300"
                >
                  No staff members found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Cards on mobile */}
      <ul className="md:hidden space-y-4">
        {filteredStaff.map((member) => (
          <li key={member.id} className="rounded-xl bg-gray-300 shadow-md">
            {/* Card Header */}
            <div className="bg-gray-700 text-white px-5 py-4 rounded-t-xl">
              <h2 className="text-xl font-semibold">{member.name}</h2>
              <p className="text-sm text-gray-300">Role: {member.role.charAt(0).toUpperCase() + member.role.slice(1)}</p>
            </div>

            {/* Card Details */}
            <div className="p-5 space-y-4 text-sm">
              {/* Shift Status */}
              <div className="flex items-center gap-3">
                <p>Status: </p>
                <p
                  className={`h-3 w-3 rounded-full ${
                    member.on_shift ? "bg-green-700" : "bg-gray-900"
                  }`}
                />
                <p className="font-medium">
                  {member.on_shift ? "On Shift" : "Off Shift"}
                </p>
              </div>

              {/* Contact Details */}
              <div className="border-t pt-4 space-y-3 text-sm">
                <div className="flex justify-between">
                  <p>Phone: {member.contact}</p>
                  <a
                    href={`tel:${member.contact}`}
                    title="Call staff member"
                    className="p-1 rounded-lg hover:bg-gray-400 focus:bg-gray-400 transition"
                  >
                    <PhoneIcon />
                  </a>
                </div>

                <div className="flex justify-between">
                  <p>Email: {member.email}</p>
                  <a
                    href={`mailto:${member.email}`}
                    title="Email staff member"
                    className="p-1 rounded-lg hover:bg-gray-400 focus:bg-gray-400 transition"
                  >
                    <EmailIcon />
                  </a>
                </div>
              </div>
            </div>
          </li>
        ))}

        {filteredStaff.length === 0 && (
          <li className="rounded-xl bg-gray-300 p-5 text-center shadow-md">
            No staff members found.
          </li>
        )}
      </ul>
    </div>
  );
}

export default Staff;
