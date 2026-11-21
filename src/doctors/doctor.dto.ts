import {IsString, IsNotEmpty, MaxLength, IsEmail, IsInt, Min, IsOptional, IsIn, Matches, IsBoolean, ValidateIf, IsDateString, MaxDate} from 'class-validator';
import {PartialType} from '@nestjs/swagger';
export class DoctorDto {@IsString() @IsNotEmpty() @MaxLength(50) firstName:string;
@IsString() @IsNotEmpty() @MaxLength(50) lastName:string;
@IsString() @IsNotEmpty() @MaxLength(100) specialization:string;
@Matches(/^[+0-9 ()-]{7,15}$/) phoneNumber:string;
@IsEmail() @MaxLength(100) email:string;}
