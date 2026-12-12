export class BedItem {
  id: number;
  bedNumber: number;
  patient: string;
  age: number;
  doctor: string;
  nurse: string;
  status: string;

  constructor(
    id: number,
    bedNumber: number,
    patient: string,
    age: number,
    doctor: string,
    nurse: string,
    status: string
  ) {
    this.id = id;
    this.bedNumber = bedNumber;
    this.patient = patient;
    this.age = age;
    this.doctor = doctor;
    this.nurse = nurse;
    this.status = status;
  }
}