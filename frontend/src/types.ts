export type User = {
  id: number;
  name: string;
  role: string;
};

export type Alert = {
  id: number;
  result_id: number;
  bed_number: number;
  patient_initials: string | null;
  covering_doctor: string | null;
  urgency: string;
  summary: string | null;
  result_values: string | null;
  notes: string | null;
  reason: string;
  status: string;
  created_at: string;
  acknowledged_at: string | null;
  acknowledged_by: string | null;
  response_seconds: number | null;
  resend_count: number;
};
