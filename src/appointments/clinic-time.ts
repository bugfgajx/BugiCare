import { BadRequestException } from "@nestjs/common";
export const CLINIC_TIME_ZONE = "Asia/Manila";
export const DAY_MS = 24 * 60 * 60 * 1000;
export const requiresCancellationReview = (instant: number, now = Date.now()) =>
  instant - now < DAY_MS;
// Manila uses UTC+08:00 without DST. Never interpret clinic input in the host timezone.
export function appointmentInstant(date: string, time: string): number {
  const instant = Date.parse(`${date}T${time}+08:00`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^([01]\d|2[0-3]):[0-5]\d:00$/.test(time) ||
    !Number.isFinite(instant) ||
    new Date(instant + 8 * 3600000).toISOString().slice(0, 10) !== date
  )
    throw new BadRequestException(
      "Enter a valid appointment date and time in Asia/Manila.",
    );
  return instant;
}
export function requireFuture(
  date: string,
  time: string,
  now = Date.now(),
): number {
  const instant = appointmentInstant(date, time);
  if (instant <= now)
    throw new BadRequestException(
      "Appointment date and time must be in the future (Asia/Manila).",
    );
  return instant;
}
