import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserAccount } from '../../users/user-account.entity';
import { Role } from '../decorators/access';

@Injectable()
export class AccessGuard implements CanActivate {
 constructor(private reflector:Reflector, private jwt:JwtService,
  @InjectRepository(UserAccount) private users:Repository<UserAccount>) {}
 async canActivate(context:ExecutionContext):Promise<boolean> {
  const targets=[context.getHandler(),context.getClass()];
  if(this.reflector.getAllAndOverride<boolean>('public',targets)) return true;
  const req=context.switchToHttp().getRequest();
  const match=/^Bearer ([^ ]+)$/.exec(req.headers.authorization || '');
  if(!match) throw new UnauthorizedException('A bearer token is required.');
  let payload: {sub:number; av?:number; mfa?:boolean};
  try { payload=await this.jwt.verifyAsync(match[1], {algorithms:['HS256'],issuer:'bugicare',audience:'bugicare-api'}); }
  catch { throw new UnauthorizedException('Invalid or expired token.'); }
  if(!Number.isInteger(payload.sub)) throw new UnauthorizedException('Invalid token.');
  // Re-read role and activation on EVERY request: revocation works immediately.
  const user=await this.users.findOneBy({userId:payload.sub,isActive:true});
  if(!user) throw new UnauthorizedException('Account is inactive or unavailable.');
  if((payload.av ?? 0)!==user.authVersion || (user.mfaEnabled && payload.mfa!==true)) throw new UnauthorizedException('Account security changed; please log in again.');
  const roles=this.reflector.getAllAndOverride<Role[]>('roles',targets);
  if(!roles || !roles.includes(user.role as Role)) throw new ForbiddenException('You do not have permission for this operation.');
  req.user=user;
  return true;
 }
}
