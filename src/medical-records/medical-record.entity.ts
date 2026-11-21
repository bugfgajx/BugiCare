import {Entity, Column, PrimaryGeneratedColumn, ManyToOne, OneToMany, OneToOne, JoinColumn, Relation} from 'typeorm';
import { Patient } from '../patients/patient.entity';
import { Doctor } from '../doctors/doctor.entity';
import { Appointment } from '../appointments/appointment.entity';
import { Notification } from '../notifications/notification.entity';
import { UserAccount } from '../users/user-account.entity';
@Entity('MedicalRecord')
export class MedicalRecord {
 @PrimaryGeneratedColumn({name:'RecordID'}) recordId: number;
 @Column({ name:'PatientID', type:'int' }) patientId: number;
 @Column({ name:'DoctorID', type:'int' }) doctorId: number;
 @Column({ name:'AppointmentID', type:'int', unique:true }) appointmentId: number;
 @Column({ name:'VisitDate', type:'date' }) visitDate: string;
 @Column({ name:'Diagnosis', type:'varchar', length:255 }) diagnosis: string;
 @Column({ name:'Treatment', type:'varchar', length:255 }) treatment: string;
 @Column({ name:'Notes', type:'text', nullable:true }) notes: string | null;
 @ManyToOne(() => Patient, p => p.medicalRecords, {onDelete:'RESTRICT'}) @JoinColumn({name:'PatientID'}) patient: Relation<Patient>;
 @ManyToOne(() => Doctor, d => d.medicalRecords, {onDelete:'RESTRICT'}) @JoinColumn({name:'DoctorID'}) doctor: Relation<Doctor>;
 @OneToOne(() => Appointment, a => a.medicalRecord, {onDelete:'RESTRICT'}) @JoinColumn({name:'AppointmentID'}) appointment: Relation<Appointment>;
}
