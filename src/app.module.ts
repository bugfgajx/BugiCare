import {Module} from '@nestjs/common';
import {APP_GUARD} from '@nestjs/core';
import {TypeOrmModule} from '@nestjs/typeorm';
import {ThrottlerModule,ThrottlerGuard} from '@nestjs/throttler';
import {databaseOptions} from './config/data-source';
import {AccessGuard} from './common/guards/access.guard';
import {AuthModule} from './auth/auth.module';
import {UsersModule} from './users/users.module';
import {PatientsModule} from './patients/patients.module';
import {DoctorsModule} from './doctors/doctors.module';
import {AppointmentsModule} from './appointments/appointments.module';
import {MedicalRecordsModule} from './medical-records/medical-records.module';
import {NotificationsModule} from './notifications/notifications.module';
@Module({imports:[TypeOrmModule.forRootAsync({useFactory:()=>({...databaseOptions(),retryAttempts:1})}),ThrottlerModule.forRoot([{ttl:60000,limit:300}]),AuthModule,UsersModule,PatientsModule,DoctorsModule,AppointmentsModule,MedicalRecordsModule,NotificationsModule],providers:[{provide:APP_GUARD,useClass:ThrottlerGuard},{provide:APP_GUARD,useClass:AccessGuard}]})
export class AppModule {}
