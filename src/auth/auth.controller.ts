import { Body, Controller, Get, Post, HttpCode, Req, Header } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { LoginDto, RegisterDto } from './auth.dto';
import { Public, Roles, Role } from '../common/decorators/access';
import { MfaService } from './mfa.service';
import { MfaSetupDto,MfaCodeDto } from './mfa.dto';
@ApiTags('Authentication') @ApiBearerAuth() @Controller('auth')
export class AuthController {
 constructor(private service:AuthService,private mfa:MfaService) {}
 @Public() @ApiOperation({security:[]}) @Throttle({default:{limit:10,ttl:60000}}) @Post('register') register(@Body() dto:RegisterDto) {return this.service.register(dto);}
 @Public() @ApiOperation({security:[]}) @Header('Cache-Control','no-store') @Throttle({default:{limit:10,ttl:60000}}) @HttpCode(200) @Post('login') login(@Body() dto:LoginDto) {return this.service.login(dto);}
 @Roles(...Object.values(Role)) @Get('me') me(@Req() req:any) {return req.user;}
 @Roles(...Object.values(Role)) @Header('Cache-Control','no-store') @Throttle({default:{limit:5,ttl:60000}}) @HttpCode(200) @Post('mfa/setup') setupMfa(@Req() req:any,@Body() dto:MfaSetupDto) {return this.mfa.setup(req.user.userId,dto);}
 @Roles(...Object.values(Role)) @Throttle({default:{limit:5,ttl:60000}}) @HttpCode(200) @Post('mfa/enable') enableMfa(@Req() req:any,@Body() dto:MfaCodeDto) {return this.mfa.enable(req.user.userId,dto);}
 @Roles(...Object.values(Role)) @Throttle({default:{limit:5,ttl:60000}}) @HttpCode(200) @Post('mfa/disable') disableMfa(@Req() req:any,@Body() dto:MfaCodeDto) {return this.mfa.disable(req.user.userId,dto);}
}
