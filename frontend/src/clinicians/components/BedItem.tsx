export class BedItem {
  id: number;
  bedNumber: number;
  patient: string;
  age: number;
  doctors: string[];
  nurses: string[];
  doctorIds: number[];
  nurseIds: number[];
  status: string;

  constructor(
    id: number,
    bedNumber: number,
    patient: string,
    age: number,
    doctors: string[],
    nurses: string[],
    doctorIds: number[],
    nurseIds: number[],
    status: string
  ) {
    this.id = id;
    this.bedNumber = bedNumber;
    this.patient = patient;
    this.age = age;
    this.doctors = doctors;
    this.nurses = nurses;
    this.doctorIds = doctorIds;
    this.nurseIds = nurseIds;
    this.status = status;
  }
}