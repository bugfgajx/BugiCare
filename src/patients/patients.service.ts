import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Patient } from './patient.entity';
import { PatientDto, UpdatePatientDto } from './patient.dto';
import { PageDto } from '../common/pagination.dto';
import { Actor, Role } from '../common/decorators/access';
import { ownPatient } from '../common/policy';
@Injectable()
export class PatientsService {
 constructor(@InjectRepository(Patient) private repo:Repository<Patient>) {}
 async list(q:PageDto,u:Actor) {
  const [data,total]=await this.repo.findAndCount({where:u.role===Role.Patient?{patientId:u.patientId!}:{},skip:(q.page-1)*q.limit,take:q.limit,order:{patientId:'ASC'}});
  return {data,total,page:q.page,limit:q.limit};
 }
 async get(id:number,u:Actor) {ownPatient(u,id);const row=await this.repo.findOneBy({patientId:id});if(!row) throw new NotFoundException('Patient not found.');return row;}
 private validate(dto:Partial<PatientDto>) {if(dto.dateOfBirth && dto.dateOfBirth>new Date().toISOString().slice(0,10)) throw new BadRequestException('Date of birth cannot be in the future.');}
 create(dto:PatientDto) {this.validate(dto);return this.repo.save(this.repo.create({...dto,email:dto.email.toLowerCase()}));}
 async update(id:number,dto:UpdatePatientDto,u:Actor) {const row=await this.get(id,u);this.validate(dto);return this.repo.save({...row,...dto,...(dto.email?{email:dto.email.toLowerCase()}:{})});}
 async remove(id:number,u:Actor) {await this.get(id,u);await this.repo.delete(id);}
}
