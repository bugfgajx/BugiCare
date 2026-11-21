import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserAccount } from '../users/user-account.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { MfaService } from './mfa.service';
import { jwtSecret } from '../config/environment';
@Global()
@Module({imports:[TypeOrmModule.forFeature([UserAccount]),JwtModule.registerAsync({useFactory:()=>({secret:jwtSecret(),signOptions:{algorithm:'HS256',expiresIn:'1h',issuer:'bugicare',audience:'bugicare-api'}})})],controllers:[AuthController],providers:[AuthService,MfaService],exports:[JwtModule,TypeOrmModule]})
export class AuthModule {}
