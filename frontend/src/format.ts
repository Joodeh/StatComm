const URGENCY_STYLE: Record<string, string> = {
  "highly-urgent": "bg-red-300",
  "medium-urgent": "bg-yellow-200",
  "non-urgent": "bg-gray-100",
};

export function urgencyStyle(urgency: string) {
  return URGENCY_STYLE[urgency] ?? "bg-gray-100";
}

export function isUrgent(urgency: string) {
  return urgency !== "non-urgent";
}

export function formatTime(value: string) {
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}
