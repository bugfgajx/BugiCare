import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Patient } from '../patients/patient.entity';
import { UserAccount } from '../users/user-account.entity';
import { LoginDto, RegisterDto } from './auth.dto';
import { Role } from '../common/decorators/access';
import { MfaService } from './mfa.service';
@Injectable()
export class AuthService {
 private readonly dummyHash=bcrypt.hashSync('Dummy-comparison-only-123',12);
 constructor(private db:DataSource,private jwt:JwtService,private mfa:MfaService) {}
 async register(dto:RegisterDto) {
  if(dto.dateOfBirth>new Date().toISOString().slice(0,10)) throw new BadRequestException('Date of birth cannot be in the future.');
  const {password,...profile}=dto;
  const passwordHash=await bcrypt.hash(password,12);
  return this.db.transaction(async manager=>{
   const patient=await manager.save(Patient,manager.create(Patient,{...profile,email:profile.email.toLowerCase()}));
   const user=await manager.save(UserAccount,manager.create(UserAccount,{email:patient.email,passwordHash,role:Role.Patient,isActive:true,patientId:patient.patientId,doctorId:null}));
   return {userId:user.userId,patientId:patient.patientId,email:user.email,role:user.role};
  });
 }
 async login(dto:LoginDto) {
  const user=await this.db.getRepository(UserAccount).createQueryBuilder('u').addSelect('u.passwordHash').where('u.email = :email',{email:dto.email.toLowerCase()}).getOne();
  const valid=await bcrypt.compare(dto.password,user?.passwordHash || this.dummyHash);
  if(!user || !valid || !user.isActive) throw new UnauthorizedException('Invalid email or password.');
  return this.db.transaction(async m=>{
   const current=await this.mfa.lockedAccount(m,user.userId);
   if(current.passwordHash!==user.passwordHash) throw new UnauthorizedException('Account security changed; retry login.');
   if(current.mfaEnabled) {this.mfa.consumeCode(current,dto.otp);await m.save(current);}
   return {accessToken:await this.jwt.signAsync({sub:current.userId,email:current.email,role:current.role,av:current.authVersion,mfa:current.mfaEnabled}),tokenType:'Bearer',expiresIn:3600};
  });
 }
}
