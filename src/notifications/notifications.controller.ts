import {Body, Controller, Get, Post, Patch, Put, Delete, Param, ParseIntPipe, Query, Req, HttpCode} from '@nestjs/common';
import {ApiTags, ApiBearerAuth} from '@nestjs/swagger';
import {Roles,Role} from '../common/decorators/access';
import {PageDto,AppointmentQueryDto} from '../common/pagination.dto';
import {NotificationsService} from './notifications.service';
import {NotificationDto,UpdateNotificationDto} from './notification.dto';

@ApiTags('Notifications') @ApiBearerAuth() @Controller('notifications')
export class NotificationsController {
 constructor(private service:NotificationsService) {}
 @Roles(Role.Receptionist,Role.Patient) @Get() list(@Query() q:PageDto,@Req() req:any) {return this.service.list(q,req.user);}
 
 @Roles(Role.Receptionist,Role.Patient) @Get(':id') get(@Param('id',ParseIntPipe) id:number,@Req() req:any) {return this.service.get(id,req.user);}
 @Roles(Role.Receptionist) @Post() create(@Body() dto:NotificationDto,@Req() req:any) {return this.service.create(dto);}
 @Roles(Role.Patient) @Patch(':id') update(@Param('id',ParseIntPipe) id:number,@Body() dto:UpdateNotificationDto,@Req() req:any) {return this.service.update(id,dto,req.user);}
 @Roles(Role.Receptionist) @HttpCode(204) @Delete(':id') async remove(@Param('id',ParseIntPipe) id:number,@Req() req:any) {await this.service.remove(id,req.user);}
}
