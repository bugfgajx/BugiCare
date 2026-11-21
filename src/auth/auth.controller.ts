import { Body, Controller, Get, Post, HttpCode, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { LoginDto, RegisterDto } from './auth.dto';
import { Public, Roles, Role } from '../common/decorators/access';
@ApiTags('Authentication') @ApiBearerAuth() @Controller('auth')
export class AuthController {
 constructor(private service:AuthService) {}
 @Public() @Throttle({default:{limit:10,ttl:60000}}) @Post('register') register(@Body() dto:RegisterDto) {return this.service.register(dto);}
 @Public() @Throttle({default:{limit:10,ttl:60000}}) @HttpCode(200) @Post('login') login(@Body() dto:LoginDto) {return this.service.login(dto);}
 @Roles(...Object.values(Role)) @Get('me') me(@Req() req:any) {return req.user;}
}
