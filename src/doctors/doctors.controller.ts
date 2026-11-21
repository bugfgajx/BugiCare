import {Body, Controller, Get, Post, Patch, Put, Delete, Param, ParseIntPipe, Query, Req, HttpCode} from '@nestjs/common';
import {ApiTags, ApiBearerAuth} from '@nestjs/swagger';
import {Roles,Role} from '../common/decorators/access';
import {PageDto,AppointmentQueryDto} from '../common/pagination.dto';
import {DoctorsService} from './doctors.service';
import {DoctorDto} from './doctor.dto';

@ApiTags('Doctors') @ApiBearerAuth() @Controller('doctors')
export class DoctorsController {
 constructor(private service:DoctorsService) {}
 @Roles(Role.Admin,Role.Receptionist,Role.Dentist,Role.Patient) @Get() list(@Query() q:PageDto,@Req() req:any) {return this.service.list(q);}
 
 @Roles(Role.Admin,Role.Receptionist,Role.Dentist,Role.Patient) @Get(':id') get(@Param('id',ParseIntPipe) id:number,@Req() req:any) {return this.service.get(id);}
 @Roles(Role.Admin) @Post() create(@Body() dto:DoctorDto,@Req() req:any) {return this.service.create(dto);}
 @Roles(Role.Admin) @Put(':id') update(@Param('id',ParseIntPipe) id:number,@Body() dto:DoctorDto,@Req() req:any) {return this.service.update(id,dto);}
 @Roles(Role.Admin) @HttpCode(204) @Delete(':id') async remove(@Param('id',ParseIntPipe) id:number,@Req() req:any) {await this.service.remove(id);}
}
