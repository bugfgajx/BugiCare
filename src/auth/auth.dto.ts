import {ApiProperty,ApiPropertyOptional} from '@nestjs/swagger';
import { IsEmail, IsString, MinLength, MaxLength, Matches, ValidateIf } from 'class-validator';
import { PatientDto } from '../patients/patient.dto';
export class LoginDto {
 @ApiPropertyOptional({type:String,description:'Six-digit authenticator code when MFA is enabled.'}) @ValidateIf((_,value)=>value!==undefined) @Matches(/^\d{6}$/) otp?:string;
 @ApiProperty({type:String}) @IsEmail() @MaxLength(100) email:string;
 @ApiProperty({type:String}) @IsString() @MinLength(1) @MaxLength(72) password:string;
}
export class RegisterDto extends PatientDto {
 @ApiProperty({type:String}) @IsString() @MinLength(12) @MaxLength(72) @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[\x20-\x7E]+$/, {message:'Password needs 12–72 ASCII characters, uppercase, lowercase and a digit.'}) password:string;
}
