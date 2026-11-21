import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { UserAccount } from './user-account.entity';
import { Doctor } from '../doctors/doctor.entity';
import { StaffDto, UpdateUserDto } from './user.dto';
import { Actor } from '../common/decorators/access';
import { PageDto } from '../common/pagination.dto';
@Injectable()
export class UsersService {
 constructor(private db:DataSource) {}
 async list(q:PageDto) {const [data,total]=await this.db.getRepository(UserAccount).findAndCount({skip:(q.page-1)*q.limit,take:q.limit,order:{userId:'ASC'}});return {data,total,page:q.page,limit:q.limit};}
 async create(dto:StaffDto) {
  if((dto.role==='Dentist')!==!!dto.doctorId) throw new BadRequestException('Only Dentist accounts require a doctorId.');
  if(dto.doctorId && !await this.db.getRepository(Doctor).existsBy({doctorId:dto.doctorId})) throw new NotFoundException('Doctor not found.');
  const user=await this.db.getRepository(UserAccount).save({email:dto.email.toLowerCase(),passwordHash:await bcrypt.hash(dto.password,12),role:dto.role,isActive:true,patientId:null,doctorId:dto.doctorId || null});
  const {passwordHash,...safe}=user;return safe;
 }
 async update(id:number,dto:UpdateUserDto,u:Actor) {
  if(id===u.userId) throw new BadRequestException('You cannot deactivate your own administrative account.');
  const row=await this.db.getRepository(UserAccount).findOneBy({userId:id});if(!row) throw new NotFoundException('Account not found.');
  return this.db.getRepository(UserAccount).save({...row,...dto});
 }
}
