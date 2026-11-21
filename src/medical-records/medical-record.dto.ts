import {IsString, IsNotEmpty, MaxLength, IsEmail, IsInt, Min, IsOptional, IsIn, Matches, IsBoolean, ValidateIf, IsDateString, MaxDate} from 'class-validator';
import {PartialType} from '@nestjs/swagger';
export class MedicalRecordDto {
 @IsInt() @Min(1) patientId:number; @IsInt() @Min(1) doctorId:number; @IsInt() @Min(1) appointmentId:number; @Matches(/^\d{4}-\d{2}-\d{2}$/) @IsDateString({strict:true}) visitDate:string;
 @IsString() @IsNotEmpty() @MaxLength(255) diagnosis:string; @IsString() @IsNotEmpty() @MaxLength(255) treatment:string;
 @IsOptional() @IsString() @MaxLength(10000) notes?:string;
}
export class RecordContentDto {
 @IsString() @IsNotEmpty() @MaxLength(255) diagnosis:string; @IsString() @IsNotEmpty() @MaxLength(255) treatment:string;
 @IsOptional() @IsString() @MaxLength(10000) notes?:string;
}
export class UpdateMedicalRecordDto extends PartialType(RecordContentDto,{skipNullProperties:false}) {}
