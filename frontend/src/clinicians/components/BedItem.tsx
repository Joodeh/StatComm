export class BedItem {
  id: number;
  bedNumber: number;
  patient: string;
  age: number;
  doctors: string[];
  nurses: string[];
  status: string;

  constructor(
    id: number,
    bedNumber: number,
    patient: string,
    age: number,
    doctors: string[],
    nurses: string[],
    status: string
  ) {
    this.id = id;
    this.bedNumber = bedNumber;
    this.patient = patient;
    this.age = age;
    this.doctors = doctors;
    this.nurses = nurses;
    this.status = status;
  }
}