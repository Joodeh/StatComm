import { useState } from "react";

import type { User } from "../types";

function readUser(): User | null {
  const stored = localStorage.getItem("user");
  return stored ? JSON.parse(stored) : null;
}

export function useUser() {
  const [user] = useState<User | null>(readUser);
  return user;
}
