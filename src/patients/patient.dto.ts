import {ApiProperty,ApiPropertyOptional} from '@nestjs/swagger';
import {IsString, IsNotEmpty, MaxLength, IsEmail, IsInt, Min, IsOptional, IsIn, Matches, IsBoolean, ValidateIf, IsDateString, MaxDate} from 'class-validator';
import {PartialType} from '@nestjs/swagger';
export class PatientDto {@ApiProperty({type:String}) @IsString() @IsNotEmpty() @MaxLength(50) firstName:string;
@ApiProperty({type:String}) @IsString() @IsNotEmpty() @MaxLength(50) lastName:string;
@ApiProperty({type:String}) @Matches(/^\d{4}-\d{2}-\d{2}$/) @IsDateString({strict:true}) dateOfBirth:string;
@ApiProperty({type:String}) @IsIn(['Male','Female','Other']) gender:string;
@ApiProperty({type:String}) @Matches(/^[+0-9 ()-]{7,15}$/) phoneNumber:string;
@ApiProperty({type:String}) @IsEmail() @MaxLength(100) email:string;
@ApiProperty({type:String}) @IsString() @IsNotEmpty() @MaxLength(255) address:string;}
export class UpdatePatientDto extends PartialType(PatientDto,{skipNullProperties:false}) {}
