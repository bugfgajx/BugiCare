import {ApiProperty,ApiPropertyOptional} from '@nestjs/swagger';
import {IsString, IsNotEmpty, MaxLength, IsEmail, IsInt, Min, IsOptional, IsIn, Matches, IsBoolean, ValidateIf, IsDateString, MaxDate} from 'class-validator';
import {PartialType} from '@nestjs/swagger';
export class MedicalRecordDto {
 @ApiProperty({type:Number}) @IsInt() @Min(1) patientId:number; @ApiProperty({type:Number}) @IsInt() @Min(1) doctorId:number; @ApiProperty({type:Number}) @IsInt() @Min(1) appointmentId:number; @ApiProperty({type:String}) @Matches(/^\d{4}-\d{2}-\d{2}$/) @IsDateString({strict:true}) visitDate:string;
 @ApiProperty({type:String}) @IsString() @IsNotEmpty() @MaxLength(255) diagnosis:string; @ApiProperty({type:String}) @IsString() @IsNotEmpty() @MaxLength(255) treatment:string;
 @ApiPropertyOptional({type:String}) @IsOptional() @IsString() @MaxLength(10000) notes?:string;
}
export class RecordContentDto {
 @ApiProperty({type:String}) @IsString() @IsNotEmpty() @MaxLength(255) diagnosis:string; @ApiProperty({type:String}) @IsString() @IsNotEmpty() @MaxLength(255) treatment:string;
 @ApiPropertyOptional({type:String}) @IsOptional() @IsString() @MaxLength(10000) notes?:string;
}
export class UpdateMedicalRecordDto extends PartialType(RecordContentDto,{skipNullProperties:false}) {}
