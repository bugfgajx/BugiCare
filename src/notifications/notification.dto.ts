import {IsString, IsNotEmpty, MaxLength, IsEmail, IsInt, Min, IsOptional, IsIn, Matches, IsBoolean, ValidateIf, IsDateString, MaxDate} from 'class-validator';
import {PartialType} from '@nestjs/swagger';
export class NotificationDto {
 @IsInt() @Min(1) patientId:number; @IsInt() @Min(1) appointmentId:number; @IsString() @IsNotEmpty() @MaxLength(255) message:string;
 @IsIn(['Appointment','Reminder']) notificationType:string;
}
export class UpdateNotificationDto { @IsIn(['Read']) status:string; }
