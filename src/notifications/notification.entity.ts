import {Entity, Column, PrimaryGeneratedColumn, ManyToOne, OneToMany, OneToOne, JoinColumn, Relation} from 'typeorm';
import { Patient } from '../patients/patient.entity';
import { Doctor } from '../doctors/doctor.entity';
import { Appointment } from '../appointments/appointment.entity';
import { MedicalRecord } from '../medical-records/medical-record.entity';
import { UserAccount } from '../users/user-account.entity';
@Entity('Notification')
export class Notification {
 @PrimaryGeneratedColumn({name:'NotificationID'}) notificationId: number;
 @Column({ name:'PatientID', type:'int' }) patientId: number;
 @Column({ name:'AppointmentID', type:'int' }) appointmentId: number;
 @Column({ name:'Message', type:'varchar', length:255 }) message: string;
 @Column({ name:'NotificationType', type:'varchar', length:20 }) notificationType: string;
 @Column({ name:'SentDate', type:'datetime' }) sentDate: Date;
 @Column({name:'IsRead',type:'boolean',default:false}) isRead:boolean;
 @Column({ name:'Status', type:'varchar', length:20 }) status: string;
 @ManyToOne(() => Patient, p => p.notifications, {onDelete:'RESTRICT'}) @JoinColumn({name:'PatientID'}) patient: Relation<Patient>;
 @ManyToOne(() => Appointment, a => a.notifications, {onDelete:'RESTRICT'}) @JoinColumn({name:'AppointmentID'}) appointment: Relation<Appointment>;
}
