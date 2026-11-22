import {Entity, Column, PrimaryGeneratedColumn, ManyToOne, OneToMany, OneToOne, JoinColumn, Relation} from 'typeorm';
import { Patient } from '../patients/patient.entity';
import { Doctor } from '../doctors/doctor.entity';
import { MedicalRecord } from '../medical-records/medical-record.entity';
import { Notification } from '../notifications/notification.entity';
import { UserAccount } from '../users/user-account.entity';
@Entity('Appointment')
export class Appointment {
 @PrimaryGeneratedColumn({name:'AppointmentID'}) appointmentId: number;
 @Column({ name:'PatientID', type:'int' }) patientId: number;
 @Column({ name:'DoctorID', type:'int' }) doctorId: number;
 @Column({ name:'AppointmentDate', type:'date' }) appointmentDate: string;
 @Column({ name:'AppointmentTime', type:'time' }) appointmentTime: string;
 @Column({ name:'Reason', type:'varchar', length:255 }) reason: string;
 @Column({ name:'Status', type:'varchar', length:20 }) status: string;
 @Column({name:'CancellationRequest',type:'json',nullable:true}) cancellationRequest:{reason:string;emergency:boolean;requestedBy:number;requestedAt:string}|null;
 @Column({name:'CancellationDecision',type:'json',nullable:true}) cancellationDecision:{decision:string;reason:string;performedBy:number;performedAt:string}|null;
 @ManyToOne(() => Patient, p => p.appointments, {onDelete:'RESTRICT'}) @JoinColumn({name:'PatientID'}) patient: Relation<Patient>;
 @ManyToOne(() => Doctor, d => d.appointments, {onDelete:'RESTRICT'}) @JoinColumn({name:'DoctorID'}) doctor: Relation<Doctor>;
 @OneToOne(() => MedicalRecord, r => r.appointment) medicalRecord: Relation<MedicalRecord>;
 @OneToMany(() => Notification, n => n.appointment) notifications: Relation<Notification[]>;
}
