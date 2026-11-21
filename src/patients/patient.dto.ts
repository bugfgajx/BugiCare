import {IsString, IsNotEmpty, MaxLength, IsEmail, IsInt, Min, IsOptional, IsIn, Matches, IsBoolean, ValidateIf, IsDateString, MaxDate} from 'class-validator';
import {PartialType} from '@nestjs/swagger';
export class PatientDto {@IsString() @IsNotEmpty() @MaxLength(50) firstName:string;
@IsString() @IsNotEmpty() @MaxLength(50) lastName:string;
@Matches(/^\d{4}-\d{2}-\d{2}$/) @IsDateString({strict:true}) dateOfBirth:string;
@IsIn(['Male','Female','Other']) gender:string;
@Matches(/^[+0-9 ()-]{7,15}$/) phoneNumber:string;
@IsEmail() @MaxLength(100) email:string;
@IsString() @IsNotEmpty() @MaxLength(255) address:string;}
export class UpdatePatientDto extends PartialType(PatientDto,{skipNullProperties:false}) {}
