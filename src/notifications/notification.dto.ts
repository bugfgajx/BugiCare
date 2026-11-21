import {ApiProperty,ApiPropertyOptional} from '@nestjs/swagger';
import {IsString, IsNotEmpty, MaxLength, IsEmail, IsInt, Min, IsOptional, IsIn, Matches, IsBoolean, ValidateIf, IsDateString, MaxDate} from 'class-validator';
import {PartialType} from '@nestjs/swagger';
export class NotificationDto {
 @ApiProperty({type:Number}) @IsInt() @Min(1) patientId:number; @ApiProperty({type:Number}) @IsInt() @Min(1) appointmentId:number; @ApiProperty({type:String}) @IsString() @IsNotEmpty() @MaxLength(255) message:string;
 @ApiProperty({type:String}) @IsIn(['Appointment','Reminder']) notificationType:string;
}
export class UpdateNotificationDto { @ApiProperty({type:String}) @IsIn(['Read']) status:string; }
