import {ApiProperty} from '@nestjs/swagger';
import {IsString,Matches,MinLength,MaxLength} from 'class-validator';
export class MfaSetupDto {
 @ApiProperty() @IsString() @MinLength(1) @MaxLength(72) password:string;
}
export class MfaCodeDto extends MfaSetupDto {
 @ApiProperty({description:'A fresh six-digit authenticator code.'}) @Matches(/^\d{6}$/) otp:string;
}
