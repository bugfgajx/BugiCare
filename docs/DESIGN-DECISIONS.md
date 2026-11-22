# Current design decisions

The source-of-truth is now the student-confirmed submitted Labs 03–06 in the shared conversation, with the final system name BugiCare. See [LAB-ALIGNMENT.md](LAB-ALIGNMENT.md) for the complete reconciliation and exact role matrix. The separate final-project PDF is still not directly available.

## Preserved design

Five original domain tables, their field types/lengths, seven relationships, the ten original REST endpoints, camelCase bodies and the Lab 06 roles Patient, Receptionist, Dentist and Admin are preserved. The Doctor table/doctorId and /doctors routes remain Doctor; Dentist is the authentication role. Lab 06 permissions replace the looser proposed Lab 05 access entries.

## Necessary extensions

- UserAccount separates credentials from profiles, supports staff provisioning, and includes encrypted MFA enrollment/counter fields and an authorization version.
- Appointment.ActiveSlot is a generated constraint helper for concurrent uniqueness.
- Notification.IsRead separates inbox reading from the original delivery Status. Database-backed InApp messages are Sent; no SMS/Email transport is claimed.
- Public /patients preserves profile-only registration; /auth/register is the additional atomic profile-plus-account flow. Existing profile emails cannot be used to claim an account.
- Optional TOTP MFA implements Lab 06's second-factor measure. HTTPS is configurable and required in production; local development can use loopback HTTP.
- All collection endpoints paginate. Appointment creation accepts only Scheduled as an optional initial status.
- Draft records may be corrected/deleted until the appointment is Completed. Completed history is immutable. Rescheduling now uses a validated PATCH action; late patient rescheduling is restricted to prevent bypassing cancellation review. See APPOINTMENT-POLICY.md.
- Deleting a cancelled appointment removes its dependent reminders transactionally only when it has no clinical record. Other references use RESTRICT.

## Additional conventions and limits

Gender uses Male/Female/Other within the original VARCHAR(10); clinic-local appointment times are exact minute slots. Contact email and login email are independent. Dates are validated and birth dates cannot be in the future. Passwords are 12–72 ASCII characters with upper/lowercase and a digit, hashed with bcrypt cost 12. Login/register/public patient creation allow 10 requests per IP per route per minute; MFA endpoints allow 5.

No password recovery, lost-authenticator reset, real SMS/email transport, duration-based scheduling, clinical amendment audit trail or production deployment is claimed. The original final brief explicitly prioritizes backend correctness and permits database-backed notifications.

The React/Vite frontend now uses these existing API contracts; see FRONTEND.md.
