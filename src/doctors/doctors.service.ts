import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Doctor } from './doctor.entity';
import { DoctorDto } from './doctor.dto';
import { PageDto } from '../common/pagination.dto';
@Injectable()
export class DoctorsService {
 constructor(@InjectRepository(Doctor) private repo:Repository<Doctor>) {}
 async list(q:PageDto) {const [data,total]=await this.repo.findAndCount({skip:(q.page-1)*q.limit,take:q.limit,order:{doctorId:'ASC'}});return {data,total,page:q.page,limit:q.limit};}
 async get(id:number) {const row=await this.repo.findOneBy({doctorId:id});if(!row) throw new NotFoundException('Doctor not found.');return row;}
 create(dto:DoctorDto) {return this.repo.save(this.repo.create({...dto,email:dto.email.toLowerCase()}));}
 async update(id:number,dto:DoctorDto) {const row=await this.get(id);return this.repo.save({...row,...dto,email:dto.email.toLowerCase()});}
 async remove(id:number) {await this.get(id);await this.repo.delete(id);}
}
