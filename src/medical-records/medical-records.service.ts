import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { MedicalRecord } from './medical-record.entity';
import { Appointment } from '../appointments/appointment.entity';
import { MedicalRecordDto, UpdateMedicalRecordDto } from './medical-record.dto';
import { PageDto } from '../common/pagination.dto';
import { Actor, Role } from '../common/decorators/access';
import { ownDoctor, ownPatient } from '../common/policy';
@Injectable()
export class MedicalRecordsService {
 constructor(private db:DataSource) {}
 async list(q:PageDto,u:Actor) {
  const where=u.role===Role.Patient?{patientId:u.patientId!}:{doctorId:u.doctorId!};
  const [data,total]=await this.db.getRepository(MedicalRecord).findAndCount({where,skip:(q.page-1)*q.limit,take:q.limit,order:{recordId:'ASC'}});
  return {data,total,page:q.page,limit:q.limit};
 }
 async get(id:number,u:Actor) {const row=await this.db.getRepository(MedicalRecord).findOneBy({recordId:id});if(!row) throw new NotFoundException('Medical record not found.');ownPatient(u,row.patientId);ownDoctor(u,row.doctorId);return row;}
 async create(dto:MedicalRecordDto,u:Actor) {
  ownDoctor(u,dto.doctorId);
  return this.db.transaction(async m=>{
   const a=await m.findOne(Appointment,{where:{appointmentId:dto.appointmentId},lock:{mode:'pessimistic_write'}});
   if(!a) throw new NotFoundException('Appointment not found.');
   ownDoctor(u,a.doctorId);
   if(a.patientId!==dto.patientId || a.doctorId!==dto.doctorId) throw new BadRequestException('Patient and doctor must match the appointment.');
   if(a.status!=='Scheduled') throw new ConflictException('Records can only be created for Scheduled appointments.');
   if(dto.visitDate!==a.appointmentDate) throw new BadRequestException('Visit date must match the appointment date.');
   return m.save(MedicalRecord,m.create(MedicalRecord,dto));
  });
 }
 async update(id:number,dto:UpdateMedicalRecordDto,u:Actor) {
  const record=await this.get(id,u);
  return this.db.transaction(async m=>{
   const a=await m.findOne(Appointment,{where:{appointmentId:record.appointmentId},lock:{mode:'pessimistic_write'}});
   if(!a || a.status!=='Scheduled') throw new ConflictException('Completed clinical history is read-only.');
   const current=await m.findOneBy(MedicalRecord,{recordId:id});if(!current) throw new NotFoundException('Medical record not found.');
   return m.save(MedicalRecord,{...current,...dto});
  });
 }
 async remove(id:number,u:Actor) {
  const record=await this.get(id,u);
  await this.db.transaction(async m=>{
   const a=await m.findOne(Appointment,{where:{appointmentId:record.appointmentId},lock:{mode:'pessimistic_write'}});
   if(!a || a.status!=='Scheduled') throw new ConflictException('Completed clinical history cannot be deleted.');
   await m.delete(MedicalRecord,id);
  });
 }
}
