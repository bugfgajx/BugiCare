import {Entity, Column, PrimaryGeneratedColumn, ManyToOne, OneToMany, OneToOne, JoinColumn, Relation} from 'typeorm';
import { Patient } from '../patients/patient.entity';
import { Doctor } from '../doctors/doctor.entity';
import { Appointment } from '../appointments/appointment.entity';
import { MedicalRecord } from '../medical-records/medical-record.entity';
import { Notification } from '../notifications/notification.entity';
@Entity('UserAccount')
export class UserAccount {
 @PrimaryGeneratedColumn({name:'UserID'}) userId: number;
 @Column({ name:'Email', type:'varchar', length:100, unique:true }) email: string;
 @Column({ name:'PasswordHash', type:'varchar', length:255, select:false }) passwordHash: string;
 @Column({ name:'Role', type:'varchar', length:20 }) role: string;
 @Column({ name:'IsActive', type:'boolean' }) isActive: boolean;
 @Column({ name:'PatientID', type:'int', unique:true, nullable:true }) patientId: number | null;
 @Column({ name:'DoctorID', type:'int', unique:true, nullable:true }) doctorId: number | null;
 @OneToOne(() => Patient, {nullable:true,onDelete:'RESTRICT'}) @JoinColumn({name:'PatientID'}) patient: Relation<Patient>;
 @OneToOne(() => Doctor, {nullable:true,onDelete:'RESTRICT'}) @JoinColumn({name:'DoctorID'}) doctor: Relation<Doctor>;
}
