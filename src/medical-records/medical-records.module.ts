import {Module} from '@nestjs/common';
import {TypeOrmModule} from '@nestjs/typeorm';
import {MedicalRecord} from './medical-record.entity';
import {MedicalRecordsController} from './medical-records.controller';
import {MedicalRecordsService} from './medical-records.service';

@Module({imports:[TypeOrmModule.forFeature([MedicalRecord])],controllers:[MedicalRecordsController],providers:[MedicalRecordsService],exports:[MedicalRecordsService]})
export class MedicalRecordsModule {}
