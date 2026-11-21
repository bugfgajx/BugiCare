import {Entity, Column, PrimaryGeneratedColumn, ManyToOne, OneToMany, OneToOne, JoinColumn, Relation} from 'typeorm';
import { Doctor } from '../doctors/doctor.entity';
import { Appointment } from '../appointments/appointment.entity';
import { MedicalRecord } from '../medical-records/medical-record.entity';
import { Notification } from '../notifications/notification.entity';
import { UserAccount } from '../users/user-account.entity';
@Entity('Patient')
export class Patient {
 @PrimaryGeneratedColumn({name:'PatientID'}) patientId: number;
 @Column({ name:'FirstName', type:'varchar', length:50 }) firstName: string;
 @Column({ name:'LastName', type:'varchar', length:50 }) lastName: string;
 @Column({ name:'DateOfBirth', type:'date' }) dateOfBirth: string;
 @Column({ name:'Gender', type:'varchar', length:10 }) gender: string;
 @Column({ name:'PhoneNumber', type:'varchar', length:15 }) phoneNumber: string;
 @Column({ name:'Email', type:'varchar', length:100, unique:true }) email: string;
 @Column({ name:'Address', type:'varchar', length:255 }) address: string;
 @OneToMany(() => Appointment, a => a.patient) appointments: Relation<Appointment[]>;
 @OneToMany(() => MedicalRecord, r => r.patient) medicalRecords: Relation<MedicalRecord[]>;
 @OneToMany(() => Notification, n => n.patient) notifications: Relation<Notification[]>;
}
