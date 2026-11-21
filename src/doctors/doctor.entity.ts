import {Entity, Column, PrimaryGeneratedColumn, ManyToOne, OneToMany, OneToOne, JoinColumn, Relation} from 'typeorm';
import { Patient } from '../patients/patient.entity';
import { Appointment } from '../appointments/appointment.entity';
import { MedicalRecord } from '../medical-records/medical-record.entity';
import { Notification } from '../notifications/notification.entity';
import { UserAccount } from '../users/user-account.entity';
@Entity('Doctor')
export class Doctor {
 @PrimaryGeneratedColumn({name:'DoctorID'}) doctorId: number;
 @Column({ name:'FirstName', type:'varchar', length:50 }) firstName: string;
 @Column({ name:'LastName', type:'varchar', length:50 }) lastName: string;
 @Column({ name:'Specialization', type:'varchar', length:100 }) specialization: string;
 @Column({ name:'PhoneNumber', type:'varchar', length:15 }) phoneNumber: string;
 @Column({ name:'Email', type:'varchar', length:100, unique:true }) email: string;
 @OneToMany(() => Appointment, a => a.doctor) appointments: Relation<Appointment[]>;
 @OneToMany(() => MedicalRecord, r => r.doctor) medicalRecords: Relation<MedicalRecord[]>;
}
