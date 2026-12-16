from datetime import datetime
from pydantic import BaseModel, ConfigDict
from models import AlertReason, AlertStatus, Priority, Role, SampleStatus


class ResultIn(BaseModel):
    bed_number: int
    urgency: Priority
    result_values: str | None = None
    summary: str | None = None
    notes: str | None = None
    requested_by_id: int | None = None
    sample_id: int | None = None


class StaffIn(BaseModel):
    staff_id: int


class StaffOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    contact: str
    role: Role
    on_shift: bool


class LoginIn(BaseModel):
    email: str
    password: str
    role: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    role: Role


class AlertOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    result_id: int
    bed_number: int
    patient_initials: str | None
    covering_doctor: str | None
    urgency: Priority
    summary: str | None
    result_values: str | None
    notes: str | None
    reason: AlertReason
    status: AlertStatus
    created_at: datetime
    acknowledged_at: datetime | None
    acknowledged_by: str | None
    response_seconds: int | None
    resend_count: int


class ResultOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    result_id: int
    sample_id: int | None
    bed_number: int
    patient_initials: str | None
    patient_age: int | None
    urgency: Priority
    summary: str | None
    result_values: str | None
    notes: str | None
    requested_at: datetime | None
    created_at: datetime
    acknowledged_at: datetime | None
    covering_doctor: str | None
    covering_nurse: str | None
    covering_doctor_on_shift: bool | None
    covering_nurse_on_shift: bool | None
    alerts_sent: int
    acknowledged: bool
    unrouted: bool
    unrouted_reason: str | None


class RecipientOut(BaseModel):
    staff_id: int
    name: str
    reason: AlertReason


class SubmissionOut(BaseModel):
    result_id: int
    alerts_created: int
    recipients: list[RecipientOut]
    unrouted: bool
    unrouted_reason: str | None


class ResultAlertsOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    result_id: int
    unrouted: bool
    unrouted_reason: str | None
    acknowledged: bool
    alerts: list[AlertOut]


class SampleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    bed_number: int
    patient_initials: str | None
    test_name: str
    doctor: str | None
    requested_by_id: int | None
    requested_at: datetime
    status: SampleStatus
    result_id: int | None
    result_sent: bool
    acknowledged: bool

class SampleCompleteIn(BaseModel):
    result_id: int
