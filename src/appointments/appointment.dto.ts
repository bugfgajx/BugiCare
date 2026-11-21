import {IsString, IsNotEmpty, MaxLength, IsEmail, IsInt, Min, IsOptional, IsIn, Matches, IsBoolean, ValidateIf, IsDateString, MaxDate} from 'class-validator';
import {PartialType} from '@nestjs/swagger';
export class AppointmentDto {
 @IsInt() @Min(1) patientId:number; @IsInt() @Min(1) doctorId:number; @Matches(/^\d{4}-\d{2}-\d{2}$/) @IsDateString({strict:true}) appointmentDate:string;
 @Matches(/^([01][0-9]|2[0-3]):[0-5][0-9]:00$/, {message:'appointmentTime must be HH:mm:00 (24-hour clinic time).'}) appointmentTime:string;
 @IsString() @IsNotEmpty() @MaxLength(255) reason:string;
}
export class UpdateAppointmentDto {
 @IsIn(['Scheduled','Completed','Cancelled']) status:string;
}
