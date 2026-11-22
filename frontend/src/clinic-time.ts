export const CLINIC_TIME_ZONE = "Asia/Manila";
export const DAY_MS = 86400000;
export function clinicNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const part = (key: string) => parts.find((p) => p.type === key)!.value;
  return {
    date: `${part("year")}-${part("month")}-${part("day")}`,
    time: `${part("hour")}:${part("minute")}`,
  };
}
export const clinicInstant = (date: string, time: string) =>
  Date.parse(`${date}T${time.length === 5 ? time + ":00" : time}+08:00`);
export function validateBooking(date: string, time: string) {
  if (
    !date ||
    !time ||
    !Number.isFinite(clinicInstant(date, time)) ||
    clinicInstant(date, time) <= Date.now()
  )
    throw new Error(
      "Choose a future appointment date and time in Asia/Manila. For today, select a time later than the current clinic time.",
    );
}
