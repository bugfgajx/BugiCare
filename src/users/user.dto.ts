import {ApiProperty,ApiPropertyOptional} from '@nestjs/swagger';
import {IsString, IsNotEmpty, MaxLength, IsEmail, IsInt, Min, IsOptional, IsIn, Matches, IsBoolean, ValidateIf, IsDateString, MaxDate} from 'class-validator';
import {PartialType} from '@nestjs/swagger';
import {MinLength} from 'class-validator';
export class StaffDto {
 @ApiProperty({type:String}) @IsEmail() @MaxLength(100) email:string;
 @ApiProperty({type:String}) @IsString() @MinLength(12) @MaxLength(72) @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[\x20-\x7E]+$/) password:string;
 @ApiProperty({type:String}) @IsIn(['Receptionist','Dentist','Admin']) role:string;
 @ApiPropertyOptional({type:Number}) @IsOptional() @IsInt() @Min(1) doctorId:number;
}
export class UpdateUserDto { @ApiProperty({type:Boolean}) @IsBoolean() isActive:boolean; }
