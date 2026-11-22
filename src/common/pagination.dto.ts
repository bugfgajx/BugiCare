import {ApiProperty,ApiPropertyOptional} from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min, Max, IsOptional, IsIn } from 'class-validator';
export class PageDto {
 @IsOptional() @Type(()=>Number) @IsInt() @Min(1) page=1;
 @IsOptional() @Type(()=>Number) @IsInt() @Min(1) @Max(100) limit=20;
}
export class AppointmentQueryDto extends PageDto {
 @ApiPropertyOptional({type:String}) @IsOptional() @IsIn(['Scheduled','CancelRequested','Completed','Cancelled']) status?:string;
}
