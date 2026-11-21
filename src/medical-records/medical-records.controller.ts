import {Body, Controller, Get, Post, Patch, Put, Delete, Param, ParseIntPipe, Query, Req, HttpCode} from '@nestjs/common';
import {ApiTags, ApiBearerAuth} from '@nestjs/swagger';
import {Roles,Role} from '../common/decorators/access';
import {PageDto,AppointmentQueryDto} from '../common/pagination.dto';
import {MedicalRecordsService} from './medical-records.service';
import {MedicalRecordDto,UpdateMedicalRecordDto} from './medical-record.dto';

@ApiTags('MedicalRecords') @ApiBearerAuth() @Controller('medical-records')
export class MedicalRecordsController {
 constructor(private service:MedicalRecordsService) {}
 @Roles(Role.Doctor,Role.Patient) @Get() list(@Query() q:PageDto,@Req() req:any) {return this.service.list(q,req.user);}
 
 @Roles(Role.Doctor,Role.Patient) @Get(':id') get(@Param('id',ParseIntPipe) id:number,@Req() req:any) {return this.service.get(id,req.user);}
 @Roles(Role.Doctor) @Post() create(@Body() dto:MedicalRecordDto,@Req() req:any) {return this.service.create(dto,req.user);}
 @Roles(Role.Doctor) @Patch(':id') update(@Param('id',ParseIntPipe) id:number,@Body() dto:UpdateMedicalRecordDto,@Req() req:any) {return this.service.update(id,dto,req.user);}
 @Roles(Role.Doctor) @HttpCode(204) @Delete(':id') async remove(@Param('id',ParseIntPipe) id:number,@Req() req:any) {await this.service.remove(id,req.user);}
}
