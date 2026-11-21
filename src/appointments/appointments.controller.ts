import {Body, Controller, Get, Post, Patch, Put, Delete, Param, ParseIntPipe, Query, Req, HttpCode} from '@nestjs/common';
import {ApiTags, ApiBearerAuth} from '@nestjs/swagger';
import {Roles,Role} from '../common/decorators/access';
import {PageDto,AppointmentQueryDto} from '../common/pagination.dto';
import {AppointmentsService} from './appointments.service';
import {AppointmentDto,UpdateAppointmentDto} from './appointment.dto';

@ApiTags('Appointments') @ApiBearerAuth() @Controller('appointments')
export class AppointmentsController {
 constructor(private service:AppointmentsService) {}
 @Roles(Role.Admin,Role.Receptionist,Role.Doctor,Role.Patient) @Get() list(@Query() q:AppointmentQueryDto,@Req() req:any) {return this.service.list(q,req.user);}
 
 @Roles(Role.Admin,Role.Receptionist,Role.Doctor,Role.Patient) @Get(':id') get(@Param('id',ParseIntPipe) id:number,@Req() req:any) {return this.service.get(id,req.user);}
 @Roles(Role.Admin,Role.Receptionist,Role.Patient) @Post() create(@Body() dto:AppointmentDto,@Req() req:any) {return this.service.create(dto,req.user);}
 @Roles(Role.Admin,Role.Receptionist,Role.Doctor,Role.Patient) @Patch(':id') update(@Param('id',ParseIntPipe) id:number,@Body() dto:UpdateAppointmentDto,@Req() req:any) {return this.service.update(id,dto,req.user);}
 @Roles(Role.Admin,Role.Receptionist) @HttpCode(204) @Delete(':id') async remove(@Param('id',ParseIntPipe) id:number,@Req() req:any) {await this.service.remove(id,req.user);}
}
