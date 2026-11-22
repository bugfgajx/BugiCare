export type Role = "Admin" | "Receptionist" | "Dentist" | "Patient";
export interface Account {
  userId: number;
  email: string;
  role: Role;
  patientId: number | null;
  doctorId: number | null;
  mfaEnabled: boolean;
}
export interface Page<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}
export interface Patient {
  patientId: number;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  phoneNumber: string;
  email: string;
  address: string;
}
export interface Doctor {
  doctorId: number;
  firstName: string;
  lastName: string;
  specialization: string;
  phoneNumber: string;
  email: string;
}
export interface Appointment {
  appointmentId: number;
  patientId: number;
  doctorId: number;
  appointmentDate: string;
  appointmentTime: string;
  reason: string;
  status: "Scheduled" | "CancelRequested" | "Completed" | "Cancelled";
  cancellationRequest: {
    reason: string;
    emergency: boolean;
    requestedBy: number;
    requestedAt: string;
  } | null;
  cancellationDecision: {
    decision: string;
    reason: string;
    performedBy: number;
    performedAt: string;
  } | null;
}
export interface MedicalRecord {
  recordId: number;
  patientId: number;
  doctorId: number;
  appointmentId: number;
  visitDate: string;
  diagnosis: string;
  treatment: string;
  notes: string | null;
}
export interface Notification {
  notificationId: number;
  patientId: number;
  appointmentId: number;
  message: string;
  notificationType: string;
  sentDate: string;
  status: string;
  isRead: boolean;
}
export const fullName = (p: { firstName: string; lastName: string }) =>
  `${p.firstName} ${p.lastName}`;
export const roleLabel = (role: Role) =>
  role === "Dentist" ? "Dentist / Doctor" : role;
