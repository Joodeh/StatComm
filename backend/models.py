from datetime import datetime
import enum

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



class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    email: Mapped[str] = mapped_column(unique=True)
    password_hash: Mapped[str]
    role: Mapped[Role] = mapped_column(Enum(Role))
    contact: Mapped[str | None]
    on_shift: Mapped[bool] = mapped_column(default=True)

class Bed(Base):
    __tablename__ = "beds"

    id: Mapped[int] = mapped_column(primary_key=True)
    bed_number: Mapped[int] = mapped_column(unique=True)
    patient_initials: Mapped[str | None]
    patient_age: Mapped[int | None]
    rota: Mapped["RotaAssignment | None"] = relationship(back_populates="bed")


class RotaAssignment(Base):
    __tablename__ = "rota_assignments"

    id: Mapped[int] = mapped_column(primary_key=True)
    bed_id: Mapped[int] = mapped_column(ForeignKey("beds.id"), unique=True)
    doctor_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    nurse_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    bed: Mapped[Bed] = relationship(back_populates="rota")
    doctor: Mapped[User | None] = relationship(foreign_keys=[doctor_id])
    nurse: Mapped[User | None] = relationship(foreign_keys=[nurse_id])


class SampleStatus(enum.Enum):
    requested = "requested"
    collected = "collected"
    testing = "testing"
    completed = "completed"


class SampleRequest(Base):
    __tablename__ = "sample_requests"

    id: Mapped[int] = mapped_column(primary_key=True)
    bed_id: Mapped[int] = mapped_column(ForeignKey("beds.id"))
    requested_by_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    priority: Mapped[Priority] = mapped_column(Enum(Priority))
    status: Mapped[SampleStatus] = mapped_column(
        Enum(SampleStatus), default=SampleStatus.requested
    )
    created_at: Mapped[datetime] = mapped_column(default=datetime.now)
    bed: Mapped[Bed] = relationship()
    requested_by: Mapped[User] = relationship()


class LabResult(Base):
    __tablename__ = "lab_results"

    id: Mapped[int] = mapped_column(primary_key=True)
    sample_request_id: Mapped[int | None] = mapped_column(
        ForeignKey("sample_requests.id")
    )
    bed_id: Mapped[int] = mapped_column(ForeignKey("beds.id"))
    requested_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    urgency: Mapped[Priority] = mapped_column(Enum(Priority))
    result_values: Mapped[str | None]
    summary: Mapped[str | None]
    notes: Mapped[str | None]
    created_at: Mapped[datetime] = mapped_column(default=datetime.now)
    bed: Mapped[Bed] = relationship()
    requested_by: Mapped[User | None] = relationship()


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
    result: Mapped[LabResult] = relationship()
    recipient: Mapped[User] = relationship(foreign_keys=[recipient_id])
    acknowledged_by: Mapped[User | None] = relationship(
        foreign_keys=[acknowledged_by_id]
    )
