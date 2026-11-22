import { Entity, Column, PrimaryGeneratedColumn } from "typeorm";
@Entity("AppointmentAction")
export class AppointmentAction {
  @PrimaryGeneratedColumn({ name: "ActionID" }) actionId: number;
  @Column({ name: "AppointmentID", type: "int", nullable: true })
  appointmentId: number | null;
  @Column({ name: "OriginalAppointmentID", type: "int" })
  originalAppointmentId: number;
  @Column({ name: "ActorUserID", type: "int" }) actorUserId: number;
  @Column({ name: "Action", type: "varchar", length: 30 }) action: string;
  @Column({ name: "Reason", type: "varchar", length: 255 }) reason: string;
  @Column({ name: "IsEmergency", type: "boolean" }) isEmergency: boolean;
  @Column({ name: "PerformedAt", type: "datetime", precision: 3 })
  performedAt: Date;
  @Column({ name: "Details", type: "json" }) details: Record<string, unknown>;
}
