import { IsEmail, IsString, MinLength, MaxLength, Matches } from 'class-validator';
import { PatientDto } from '../patients/patient.dto';
export class LoginDto {
 @IsEmail() @MaxLength(100) email:string;
 @IsString() @MinLength(1) @MaxLength(72) password:string;
}
export class RegisterDto extends PatientDto {
 @IsString() @MinLength(12) @MaxLength(72) @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[\x20-\x7E]+$/, {message:'Password needs 12–72 ASCII characters, uppercase, lowercase and a digit.'}) password:string;
}
