export type UserRole = "PATIENT" | "DOCTOR" | "RECEPTIONIST" | "ADMIN";
export interface User { id: string; fullName: string; email: string; role: UserRole; }
export interface Department { _id: string; name: string; description?: string; }
export interface Doctor { _id: string; fullName: string; email: string; }
export interface Appointment {
  _id: string; scheduledAt: string; status: string; reason?: string;
  patient?: { _id?: string; fullName: string; email?: string };
  doctor?: { _id?: string; fullName: string };
  department?: { _id?: string; name: string };
}
export interface QueueEntry {
  _id: string; queueNumber: number; priority: "EMERGENCY" | "HIGH" | "NORMAL";
  status: "WAITING" | "IN_CONSULTATION" | "SERVED" | "SKIPPED";
  checkedInAt: string; patient?: { fullName: string }; doctor?: { fullName: string };
  department?: { name: string };
}
