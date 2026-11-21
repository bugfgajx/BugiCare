import {BadRequestException,Injectable,ServiceUnavailableException,UnauthorizedException} from '@nestjs/common';
import {DataSource,EntityManager} from 'typeorm';
import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import * as bcrypt from 'bcryptjs';
import {Secret,TOTP} from 'otpauth';
import {UserAccount} from '../users/user-account.entity';
import {MfaSetupDto,MfaCodeDto} from './mfa.dto';

@Injectable()
export class MfaService {
 constructor(private db:DataSource) {}
 private key():Buffer {
  const key=process.env.MFA_ENCRYPTION_KEY || '';
  if(!/^[a-fA-F0-9]{64}$/.test(key)) throw new ServiceUnavailableException('Configure the server MFA encryption key before using MFA.');
  return Buffer.from(key,'hex');
 }
 private encrypt(secret:string,userId:number):string {
  const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',this.key(),iv);
  cipher.setAAD(Buffer.from(String(userId)));
  const encrypted=Buffer.concat([cipher.update(secret,'utf8'),cipher.final()]);
  return [iv,cipher.getAuthTag(),encrypted].map(b=>b.toString('base64')).join('.');
 }
 private decrypt(value:string,userId:number):string {
  const [iv,tag,data]=value.split('.').map(s=>Buffer.from(s,'base64'));
  const decipher=createDecipheriv('aes-256-gcm',this.key(),iv);
  decipher.setAAD(Buffer.from(String(userId)));decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data),decipher.final()]).toString('utf8');
 }
 async lockedAccount(m:EntityManager,userId:number):Promise<UserAccount> {
  const user=await m.getRepository(UserAccount).createQueryBuilder('u')
   .addSelect(['u.passwordHash','u.mfaSecret','u.mfaLastCounter'])
   .where('u.userId=:id',{id:userId}).setLock('pessimistic_write').getOne();
  if(!user || !user.isActive) throw new UnauthorizedException('Account unavailable.');return user;
 }
 private async verifyPassword(user:UserAccount,password:string) {
  if(!await bcrypt.compare(password,user.passwordHash)) throw new UnauthorizedException('Invalid password or verification code.');
 }
 // Caller holds the account row lock until the updated counter is committed.
 consumeCode(user:UserAccount,otp?:string):void {
  if(!otp || !user.mfaSecret) throw new UnauthorizedException('A valid fresh authenticator code is required.');
  const totp=new TOTP({secret:Secret.fromBase32(this.decrypt(user.mfaSecret,user.userId)),algorithm:'SHA1',digits:6,period:30});
  const timestamp=Date.now();
  const delta=totp.validate({token:otp,timestamp,window:1,afterCounter:user.mfaLastCounter===null?null:Number(user.mfaLastCounter)});
  if(delta===null) throw new UnauthorizedException('A valid fresh authenticator code is required.');
  user.mfaLastCounter=String(totp.counter({timestamp})+delta);
 }
 async setup(userId:number,dto:MfaSetupDto) {
  return this.db.transaction(async m=>{
   const user=await this.lockedAccount(m,userId);await this.verifyPassword(user,dto.password);
   if(user.mfaEnabled) throw new BadRequestException('Disable existing MFA before replacing its authenticator.');
   const secret=new Secret({size:20});
   const totp=new TOTP({issuer:'BugiCare',label:user.email,secret,algorithm:'SHA1',digits:6,period:30});
   user.mfaSecret=this.encrypt(secret.base32,userId);user.mfaLastCounter=null;
   await m.save(user);
   return {secret:secret.base32,otpauthUrl:totp.toString(),message:'Add this secret to your authenticator, then enable MFA with a fresh code. Keep this response private.'};
  });
 }
 async enable(userId:number,dto:MfaCodeDto) {
  return this.db.transaction(async m=>{
   const user=await this.lockedAccount(m,userId);await this.verifyPassword(user,dto.password);
   if(user.mfaEnabled) throw new BadRequestException('MFA is already enabled.');
   this.consumeCode(user,dto.otp);user.mfaEnabled=true;user.authVersion++;
   await m.save(user);return {mfaEnabled:true,message:'Log in again with the next fresh authenticator code.'};
  });
 }
 async disable(userId:number,dto:MfaCodeDto) {
  return this.db.transaction(async m=>{
   const user=await this.lockedAccount(m,userId);await this.verifyPassword(user,dto.password);
   if(!user.mfaEnabled) throw new BadRequestException('MFA is not enabled.');
   this.consumeCode(user,dto.otp);user.mfaEnabled=false;user.mfaSecret=null;user.mfaLastCounter=null;user.authVersion++;
   await m.save(user);return {mfaEnabled:false,message:'Log in again; previous tokens have been revoked.'};
  });
 }
}
