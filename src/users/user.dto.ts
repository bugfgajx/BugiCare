import {IsString, IsNotEmpty, MaxLength, IsEmail, IsInt, Min, IsOptional, IsIn, Matches, IsBoolean, ValidateIf, IsDateString, MaxDate} from 'class-validator';
import {PartialType} from '@nestjs/swagger';
import {MinLength} from 'class-validator';
export class StaffDto {
 @IsEmail() @MaxLength(100) email:string;
 @IsString() @MinLength(12) @MaxLength(72) @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[\x20-\x7E]+$/) password:string;
 @IsIn(['Receptionist','Doctor','Admin']) role:string;
 @IsOptional() @IsInt() @Min(1) doctorId:number;
}
export class UpdateUserDto { @IsBoolean() isActive:boolean; }
