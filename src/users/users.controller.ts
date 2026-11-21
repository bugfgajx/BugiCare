import {Body,Controller,Get,Post,Patch,Param,ParseIntPipe,Query,Req} from '@nestjs/common';
import {ApiBearerAuth,ApiTags} from '@nestjs/swagger';
import {Roles,Role} from '../common/decorators/access';
import {PageDto} from '../common/pagination.dto';
import {StaffDto,UpdateUserDto} from './user.dto';
import {UsersService} from './users.service';
@ApiTags('Users') @ApiBearerAuth() @Roles(Role.Admin) @Controller('users')
export class UsersController {
 constructor(private service:UsersService) {}
 @Get() list(@Query() q:PageDto) {return this.service.list(q);}
 @Post() create(@Body() dto:StaffDto) {return this.service.create(dto);}
 @Patch(':id') update(@Param('id',ParseIntPipe) id:number,@Body() dto:UpdateUserDto,@Req() req:any) {return this.service.update(id,dto,req.user);}
}
