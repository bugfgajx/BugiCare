import {Body, Controller, Get, Post, Patch, Put, Delete, Param, ParseIntPipe, Query, Req, HttpCode} from '@nestjs/common';
import {Throttle} from '@nestjs/throttler';
import {ApiTags, ApiBearerAuth, ApiOperation} from '@nestjs/swagger';
import {Roles,Role,Public} from '../common/decorators/access';
import {PageDto,AppointmentQueryDto} from '../common/pagination.dto';
import {PatientsService} from './patients.service';
import {PatientDto,UpdatePatientDto} from './patient.dto';
import {NotificationsService} from '../notifications/notifications.service';
@ApiTags('Patients') @ApiBearerAuth() @Controller('patients')
export class PatientsController {
 constructor(private service:PatientsService,private notificationsService:NotificationsService) {}
 @Roles(Role.Admin,Role.Receptionist) @Get() list(@Query() q:PageDto,@Req() req:any) {return this.service.list(q,req.user);}
 @Roles(Role.Patient) @Get(':id/notifications') notifications(@Param('id',ParseIntPipe) id:number,@Query() q:PageDto,@Req() req:any) {return this.notificationsService.list(q,req.user,id);}
 @Roles(Role.Admin,Role.Receptionist,Role.Patient) @Get(':id') get(@Param('id',ParseIntPipe) id:number,@Req() req:any) {return this.service.get(id,req.user);}
 @Public() @ApiOperation({security:[],summary:'Public patient profile registration (Lab 05/06); does not create login credentials.'}) @Throttle({default:{limit:10,ttl:60000}}) @Post() create(@Body() dto:PatientDto) {return this.service.create(dto);}
 @Roles(Role.Receptionist) @Patch(':id') update(@Param('id',ParseIntPipe) id:number,@Body() dto:UpdatePatientDto,@Req() req:any) {return this.service.update(id,dto,req.user);}
 @Roles(Role.Admin,Role.Receptionist) @HttpCode(204) @Delete(':id') async remove(@Param('id',ParseIntPipe) id:number,@Req() req:any) {await this.service.remove(id,req.user);}
}
