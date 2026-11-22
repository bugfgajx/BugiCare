import 'reflect-metadata';
import { DataSource, DataSourceOptions } from 'typeorm';
import { required } from './environment';
import {Patient} from '../patients/patient.entity';
import {Doctor} from '../doctors/doctor.entity';
import {Appointment} from '../appointments/appointment.entity';
import {MedicalRecord} from '../medical-records/medical-record.entity';
import {Notification} from '../notifications/notification.entity';
import {UserAccount} from '../users/user-account.entity';
import { InitialSchema1795219200000 } from '../../database/migrations/1795219200000-initial-schema';
import { LabAlignment1795305600000 } from '../../database/migrations/1795305600000-lab-alignment';
import {AppointmentPolicy1795392000000} from '../../database/migrations/1795392000000-appointment-policy';
import {AppointmentAction} from '../appointments/appointment-action.entity';
export const entities = [Patient, Doctor, Appointment, MedicalRecord, Notification, UserAccount,AppointmentAction];
export function databaseOptions(): DataSourceOptions {
 return {type:'mysql', host: process.env.DB_HOST || '127.0.0.1', port:Number(process.env.DB_PORT || 3306),
 username:required('DB_USERNAME'), password:required('DB_PASSWORD'), database:required('DB_DATABASE'),
 entities, migrations:[InitialSchema1795219200000,LabAlignment1795305600000,AppointmentPolicy1795392000000], synchronize:false, migrationsRun:false,
 charset:'utf8mb4', timezone:'Z', dateStrings:['DATE'], logging:false, migrationsTransactionMode:'none'};
}
export const createDataSource = () => new DataSource(databaseOptions());
