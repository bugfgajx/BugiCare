import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Notification } from './notification.entity';
import { Appointment } from '../appointments/appointment.entity';
import { Patient } from '../patients/patient.entity';
import { NotificationDto, UpdateNotificationDto } from './notification.dto';
import { PageDto } from '../common/pagination.dto';
import { Actor, Role } from '../common/decorators/access';
import { ownPatient } from '../common/policy';
@Injectable()
export class NotificationsService {
 constructor(private db:DataSource) {}
 async list(q:PageDto,u:Actor,patientId?:number) {
  if(patientId) {ownPatient(u,patientId);if(!await this.db.getRepository(Patient).existsBy({patientId})) throw new NotFoundException('Patient not found.');}
  const scope=u.role===Role.Patient?u.patientId:patientId;
  const [data,total]=await this.db.getRepository(Notification).findAndCount({where:scope?{patientId:scope}:{},skip:(q.page-1)*q.limit,take:q.limit,order:{notificationId:'DESC'}});
  return {data,total,page:q.page,limit:q.limit};
 }
 async get(id:number,u:Actor) {const row=await this.db.getRepository(Notification).findOneBy({notificationId:id});if(!row) throw new NotFoundException('Notification not found.');ownPatient(u,row.patientId);return row;}
 async create(dto:NotificationDto) {
  const a=await this.db.getRepository(Appointment).findOneBy({appointmentId:dto.appointmentId});
  if(!a) throw new NotFoundException('Appointment not found.');
  if(a.patientId!==dto.patientId) throw new BadRequestException('Patient must match the appointment.');
  return this.db.getRepository(Notification).save({...dto,sentDate:new Date(),status:'Sent',isRead:false});
 }
 async update(id:number,dto:UpdateNotificationDto,u:Actor) {const row=await this.get(id,u);return this.db.getRepository(Notification).save({...row,...dto});}
 async remove(id:number,u:Actor) {await this.get(id,u);await this.db.getRepository(Notification).delete(id);}
}
