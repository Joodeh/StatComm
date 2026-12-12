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

class Ward(Base):
    __tablename__ = "wards"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(unique=True)
    beds: Mapped[list["Bed"]] = relationship(back_populates="ward")


class Bed(Base):
    __tablename__ = "beds"

    id: Mapped[int] = mapped_column(primary_key=True)
    ward_id: Mapped[int] = mapped_column(ForeignKey("wards.id"))
    bed_number: Mapped[int] = mapped_column(unique=True)
    patient_initials: Mapped[str | None]
    patient_age: Mapped[int | None]
    ward: Mapped["Ward"] = relationship(back_populates="beds")