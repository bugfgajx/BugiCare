import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { Appointment } from './appointment.entity';
import { Patient } from '../patients/patient.entity';
import { Doctor } from '../doctors/doctor.entity';
import { MedicalRecord } from '../medical-records/medical-record.entity';
import { Notification } from '../notifications/notification.entity';
import { AppointmentDto, UpdateAppointmentDto } from './appointment.dto';
import { AppointmentQueryDto } from '../common/pagination.dto';
import { Actor, Role } from '../common/decorators/access';
import { ownDoctor, ownPatient } from '../common/policy';
@Injectable()
export class AppointmentsService {
 constructor(private db:DataSource) {}
 async list(q:AppointmentQueryDto,u:Actor) {
  const where:any={};if(q.status) where.status=q.status;
  if(u.role===Role.Patient) where.patientId=u.patientId;
  if(u.role===Role.Dentist) where.doctorId=u.doctorId;
  const [data,total]=await this.db.getRepository(Appointment).findAndCount({where,skip:(q.page-1)*q.limit,take:q.limit,order:{appointmentDate:'ASC',appointmentTime:'ASC',appointmentId:'ASC'}});
  return {data,total,page:q.page,limit:q.limit};
 }
 async get(id:number,u:Actor,manager=this.db.manager,lock=false) {
  const row=await manager.findOne(Appointment,{where:{appointmentId:id},...(lock?{lock:{mode:'pessimistic_write' as const}}:{})});
  if(!row) throw new NotFoundException('Appointment not found.');
  ownPatient(u,row.patientId);ownDoctor(u,row.doctorId);return row;
 }
 private notify(manager:EntityManager,row:Appointment,message:string) {return manager.save(Notification,manager.create(Notification,{patientId:row.patientId,appointmentId:row.appointmentId,message,notificationType:'InApp',sentDate:new Date(),status:'Sent',isRead:false}));}
 async create(dto:AppointmentDto,u:Actor) {
  ownPatient(u,dto.patientId);
  return this.db.transaction(async m=>{
   if(!await m.existsBy(Patient,{patientId:dto.patientId})) throw new NotFoundException('Patient not found.');
   if(!await m.existsBy(Doctor,{doctorId:dto.doctorId})) throw new NotFoundException('Doctor not found.');
   const row=await m.save(Appointment,m.create(Appointment,{...dto,status:'Scheduled'}));
   await this.notify(m,row,`Appointment scheduled for ${row.appointmentDate} at ${row.appointmentTime}.`);return row;
  });
 }
 async update(id:number,dto:UpdateAppointmentDto,u:Actor) {
  return this.db.transaction(async m=>{
   const row=await this.get(id,u,m,true);
   if(u.role===Role.Patient && dto.status!=='Cancelled') throw new ForbiddenException('Patients may only cancel their appointment.');
   if(row.status===dto.status) return row;
   if(row.status!=='Scheduled' || dto.status==='Scheduled') throw new BadRequestException('Only Scheduled appointments may become Completed or Cancelled.');
   const hasRecord=await m.existsBy(MedicalRecord,{appointmentId:id});
   if(dto.status==='Completed' && !hasRecord) throw new ConflictException('Create a medical record before completing the appointment.');
   if(dto.status==='Cancelled' && hasRecord) throw new ConflictException('An appointment with a medical record cannot be cancelled.');
   row.status=dto.status;await m.save(row);await this.notify(m,row,`Appointment status changed to ${row.status}.`);return row;
  });
 }
 async remove(id:number,u:Actor) {
  await this.db.transaction(async m=>{
   const row=await this.get(id,u,m,true);
   if(row.status!=='Cancelled' || await m.existsBy(MedicalRecord,{appointmentId:id})) throw new ConflictException('Only cancelled appointments without medical history may be deleted.');
   // Notification messages are dependent reminders, not clinical records.
   await m.delete(Notification,{appointmentId:id});await m.delete(Appointment,id);
  });
 }
}
