import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsString,
  IsNotEmpty,
  MaxLength,
  IsEmail,
  IsInt,
  Min,
  IsOptional,
  IsIn,
  Matches,
  IsBoolean,
  ValidateIf,
  IsDateString,
  MaxDate,
} from "class-validator";
import { PartialType } from "@nestjs/swagger";
export class AppointmentDto {
  @ApiPropertyOptional({ enum: ["Scheduled"], default: "Scheduled" })
  @ValidateIf((_, value) => value !== undefined)
  @IsIn(["Scheduled"])
  status?: string;
  @ApiProperty({ type: Number }) @IsInt() @Min(1) patientId: number;
  @ApiProperty({ type: Number }) @IsInt() @Min(1) doctorId: number;
  @ApiProperty({ type: String })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  appointmentDate: string;
  @ApiProperty({ type: String })
  @Matches(/^([01][0-9]|2[0-3]):[0-5][0-9]:00$/, {
    message: "appointmentTime must be HH:mm:00 (24-hour clinic time).",
  })
  appointmentTime: string;
  @ApiProperty({ type: String })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  reason: string;
}
export class UpdateAppointmentDto {
  @ApiPropertyOptional({
    enum: ["Scheduled", "Completed", "Cancelled", "CancelRequested"],
  })
  @ValidateIf((_, v) => v !== undefined)
  @IsIn(["Scheduled", "Completed", "Cancelled", "CancelRequested"])
  status?: string;
  @ApiPropertyOptional({
    enum: ["reschedule", "approveCancellation", "rejectCancellation"],
  })
  @ValidateIf((_, v) => v !== undefined)
  @IsIn(["reschedule", "approveCancellation", "rejectCancellation"])
  action?: string;
  @ApiPropertyOptional({ maxLength: 255 })
  @ValidateIf((_, v) => v !== undefined)
  @IsString()
  @Matches(/\S/, { message: "cancellationReason must not be blank." })
  @MaxLength(255)
  cancellationReason?: string;
  @ApiPropertyOptional()
  @ValidateIf((_, v) => v !== undefined)
  @IsBoolean()
  emergency?: boolean;
  @ApiPropertyOptional()
  @ValidateIf((_, v) => v !== undefined)
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  appointmentDate?: string;
  @ApiPropertyOptional()
  @ValidateIf((_, v) => v !== undefined)
  @Matches(/^([01][0-9]|2[0-3]):[0-5][0-9]:00$/)
  appointmentTime?: string;
}
