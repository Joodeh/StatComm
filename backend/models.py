from datetime import datetime
import enum

from encrypted_types import EncryptedString, EncryptedInteger
from sqlalchemy import Enum, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


class Role(enum.Enum):
    doctor = "doctor"
    nurse = "nurse"
    lab = "lab"
    admin = "admin"


class Priority(enum.Enum):
    non_urgent = "non-urgent"
    medium_urgent = "medium-urgent"
    highly_urgent = "highly-urgent"

class SampleStatus(enum.Enum):
    collected = "Collected"
    testing = "Testing"
    ready = "Ready"

class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    email: Mapped[str] = mapped_column(unique=True)
    password_hash: Mapped[str]
    role: Mapped[Role] = mapped_column(Enum(Role))
    contact: Mapped[str | None] = mapped_column(
        EncryptedString(), nullable=True
    )    
    on_shift: Mapped[bool] = mapped_column(default=True)


class Bed(Base):
    __tablename__ = "beds"

    id: Mapped[int] = mapped_column(primary_key=True)
    bed_number: Mapped[int] = mapped_column(unique=True)
    patient_initials: Mapped[str | None] = mapped_column(
    EncryptedString(), nullable=True
    )
    patient_age: Mapped[int | None] = mapped_column(
        EncryptedInteger(), nullable=True
    )
    rota: Mapped[list["RotaAssignment"]] = relationship(back_populates="bed")


class RotaAssignment(Base):
    __tablename__ = "rota_assignments"

    id: Mapped[int] = mapped_column(primary_key=True)

    bed_id: Mapped[int] = mapped_column(ForeignKey("beds.id"))
    staff_id: Mapped[int] = mapped_column(ForeignKey("users.id"))

    bed: Mapped[Bed] = relationship(back_populates="rota")
    staff: Mapped[User] = relationship()


class LabResult(Base):
    __tablename__ = "lab_results"

    id: Mapped[int] = mapped_column(primary_key=True)
    bed_id: Mapped[int] = mapped_column(ForeignKey("beds.id"))
    requested_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    urgency: Mapped[Priority] = mapped_column(Enum(Priority))
    result_values: Mapped[str | None] = mapped_column(
    EncryptedString(), nullable=True
    )
    summary: Mapped[str | None] = mapped_column(
    EncryptedString(), nullable=True
    )
    notes: Mapped[str | None] = mapped_column(
    EncryptedString(), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(default=datetime.now)
    bed: Mapped[Bed] = relationship()
    requested_by: Mapped[User | None] = relationship()
    alerts: Mapped[list["Alert"]] = relationship(back_populates="result")

    @property
    def result_id(self):
        return self.id

    @property
    def bed_number(self):
        return self.bed.bed_number

    @property
    def patient_initials(self):
        return self.bed.patient_initials

    @property
    def patient_age(self):
        return self.bed.patient_age

    @property
    def covering_doctor(self):
        for assignment in self.bed.rota:
            if assignment.staff.role == Role.doctor:
                return assignment.staff.name

        return None

    @property
    def covering_nurse(self):
        for assignment in self.bed.rota:
            if assignment.staff.role == Role.nurse:
                return assignment.staff.name

        return None

    @property
    def alerts_sent(self):
        return len(self.alerts)

    @property
    def acknowledged(self):
        return any(a.status is AlertStatus.acknowledged for a in self.alerts)

    @property
    def unrouted(self):
        return not any(alert.recipient.on_shift for alert in self.alerts)

    @property
    def unrouted_reason(self):
        if not self.unrouted:
            return None

        if self.alerts:
            return "Only off-shift staff were alerted"

        rota = self.bed.rota

        if not rota:
            return "No rota assignment for this bed"

        return "All staff covering this bed are off shift"


class AlertReason(enum.Enum):
    covering = "covering"
    requester = "requester"


class AlertStatus(enum.Enum):
    sent = "sent"
    acknowledged = "acknowledged"


class Alert(Base):
    __tablename__ = "alerts"

    id: Mapped[int] = mapped_column(primary_key=True)
    result_id: Mapped[int] = mapped_column(ForeignKey("lab_results.id"))
    recipient_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    reason: Mapped[AlertReason] = mapped_column(Enum(AlertReason))
    status: Mapped[AlertStatus] = mapped_column(
        Enum(AlertStatus), default=AlertStatus.sent
    )
    created_at: Mapped[datetime] = mapped_column(default=datetime.now)
    acknowledged_at: Mapped[datetime | None]
    acknowledged_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    response_seconds: Mapped[int | None]
    resend_count: Mapped[int] = mapped_column(default=0)
    result: Mapped[LabResult] = relationship(back_populates="alerts")
    recipient: Mapped[User] = relationship(foreign_keys=[recipient_id])
    acknowledger: Mapped[User | None] = relationship(
        foreign_keys=[acknowledged_by_id]
    )

    @property
    def bed_number(self):
        return self.result.bed_number

    @property
    def patient_initials(self):
        return self.result.patient_initials

    @property
    def covering_doctor(self):
        return self.result.covering_doctor

    @property
    def urgency(self):
        return self.result.urgency

    @property
    def summary(self):
        return self.result.summary

    @property
    def result_values(self):
        return self.result.result_values

    @property
    def notes(self):
        return self.result.notes

    @property
    def acknowledged_by(self):
        return self.acknowledger.name if self.acknowledger else None

class SampleRequest(Base):
    __tablename__ = "sample_requests"

    id: Mapped[int] = mapped_column(primary_key=True)
    bed_id: Mapped[int] = mapped_column(ForeignKey("beds.id"))
    requested_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    test_name: Mapped[str] = mapped_column(
    EncryptedString(), nullable=False
    )
    status: Mapped[SampleStatus] = mapped_column(
        Enum(SampleStatus), default=SampleStatus.collected
    )
    requested_at: Mapped[datetime] = mapped_column(default=datetime.now)
    result_id: Mapped[int | None] = mapped_column(ForeignKey("lab_results.id"))

    bed: Mapped[Bed] = relationship()
    requested_by: Mapped[User | None] = relationship()

    @property
    def bed_number(self):
        return self.bed.bed_number

    @property
    def patient_initials(self):
        return self.bed.patient_initials

    @property
    def doctor(self):
        return self.requested_by.name if self.requested_by else None



class ArchivedLabResult(Base):
    __tablename__ = "archived_lab_results"

    result_id: Mapped[int] = mapped_column(
        ForeignKey("lab_results.id"),
        primary_key=True
    )

    archived_by_id: Mapped[int] = mapped_column(
        ForeignKey("users.id")
    )

    archived_at: Mapped[datetime] = mapped_column(
        default=datetime.now
    )

    result: Mapped[LabResult] = relationship()

    archived_by: Mapped[User] = relationship()