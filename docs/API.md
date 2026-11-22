# BugiCare API reference

Base path: `/api/v1`. 35 application endpoints; Swagger UI and OpenAPI JSON are documentation routes, not counted. JSON uses camelCase. All collection GETs accept `page` (default 1) and `limit` (default 20, maximum 100). Collection response: `{data,total,page,limit}`.

| Method | Path | Access / condition |
| --- | --- | --- |
| POST | /api/v1/auth/register | Public; new profile plus Patient account |
| POST | /api/v1/auth/login | Public; OTP required if enrolled |
| GET | /api/v1/auth/me | All authenticated roles |
| POST | /api/v1/auth/mfa/setup | Authenticated self + current password |
| POST | /api/v1/auth/mfa/enable | Authenticated self + password + OTP |
| POST | /api/v1/auth/mfa/disable | Authenticated self + password + fresh OTP |
| GET | /api/v1/users | Admin |
| POST | /api/v1/users | Admin; staff roles only |
| PATCH | /api/v1/users/:id | Admin; activation only; not self |
| GET | /api/v1/patients | Admin, Receptionist |
| GET | /api/v1/patients/:id | Admin, Receptionist, Patient (own) |
| POST | /api/v1/patients | Public; profile only |
| PATCH | /api/v1/patients/:id | Receptionist only |
| DELETE | /api/v1/patients/:id | Admin, Receptionist; unreferenced only |
| GET | /api/v1/patients/:id/notifications | Patient (own) only |
| GET | /api/v1/doctors | All authenticated roles |
| GET | /api/v1/doctors/:id | All authenticated roles |
| POST | /api/v1/doctors | Admin |
| PUT | /api/v1/doctors/:id | Admin |
| DELETE | /api/v1/doctors/:id | Admin; unreferenced only |
| GET | /api/v1/appointments | Admin, Receptionist, Dentist (assigned), Patient (own) |
| GET | /api/v1/appointments/:id | Admin, Receptionist, Dentist (assigned), Patient (own) |
| POST | /api/v1/appointments | Patient (own), Receptionist |
| PATCH | /api/v1/appointments/:id | Admin, Receptionist, Dentist (assigned); Patient cancels/reschedules own |
| DELETE | /api/v1/appointments/:id | Admin, Receptionist; Cancelled with no record |
| GET | /api/v1/medical-records | Dentist (assigned) only |
| GET | /api/v1/medical-records/:id | Dentist (assigned) only |
| POST | /api/v1/medical-records | Dentist (assigned) only |
| PATCH | /api/v1/medical-records/:id | Dentist (assigned); draft only |
| DELETE | /api/v1/medical-records/:id | Dentist (assigned); draft only |
| GET | /api/v1/notifications | Receptionist; Patient (own) |
| GET | /api/v1/notifications/:id | Receptionist; Patient (own) |
| POST | /api/v1/notifications | Receptionist; InApp delivery |
| PATCH | /api/v1/notifications/:id | Patient (own); isRead=true only |
| DELETE | /api/v1/notifications/:id | Receptionist |

## Request bodies

- Register: patient profile fields below plus password. Role is never accepted.
- Login: email, password, optional six-digit otp (required when MFA is enabled). Result: accessToken, tokenType=Bearer, expiresIn=3600.
- Patient POST: firstName (50), lastName (50), dateOfBirth (YYYY-MM-DD, not future), gender (Male/Female/Other), phoneNumber (7–15 phone characters), email (100), address (255). PATCH permits any subset; null required values are rejected. Contact email changes do not change login email.
- Doctor POST/PUT: firstName (50), lastName (50), specialization (100), phoneNumber (15), email (100). PUT requires all fields.
- Appointment POST: patientId, doctorId (positive JSON integers), appointmentDate (valid YYYY-MM-DD), appointmentTime (HH:mm:00), reason (255). Optional status=Scheduled is accepted, matching Lab 05; other creation statuses are rejected. Omission defaults to Scheduled. Creation and rescheduling require a future Asia/Manila instant. PATCH supports status (Scheduled, Completed, Cancelled, CancelRequested) or action (reschedule, approveCancellation, rejectCancellation), cancellationReason, emergency, and rescheduling date/time. GET list accepts all four statuses. See APPOINTMENT-POLICY.md for exact state and role rules.
- Medical record POST: patientId, doctorId, appointmentId, visitDate (matches appointment), diagnosis (255), treatment (255), optional notes (max 10000). PATCH accepts diagnosis, treatment, notes only. A linked appointment has at most one record.
- Notification POST: patientId, appointmentId, message (255), notificationType (InApp). Server stores sentDate and delivery status Sent. IsRead is initially false; PATCH accepts isRead=true only. No SMS/Email sending is implemented.
- Staff POST /users: email, password, role (Admin/Receptionist/Dentist); doctorId required only for Dentist. PATCH /users/:id: isActive boolean. No role changes or password reset endpoint.

## Success and error codes

POST returns 201 except login and MFA operations (200). GET, PUT, PATCH return 200. DELETE returns 204 with an empty body. Validation errors use 400; missing/invalid/expired/inactive authentication 401; insufficient role/ownership 403; missing records 404; uniqueness, reference, transition and history conflicts 409; rate limits 429. Unexpected failures return a generic 500 without SQL, stack or credential details.

```json
{"success":false,"statusCode":404,"message":"Patient not found.","errors":["Patient not found."],"timestamp":"2026-11-21T10:00:00.000Z"}
```

Guard checks run before service lookups. A route role failure can return 403 even when the ID does not exist. Patient profile ownership is checked before lookup. Other record ownership requires loading the record.

## Authentication

Header: Authorization: Bearer <accessToken>. JWT uses HS256, issuer bugicare, audience bugicare-api and one-hour expiry. Public routes are explicitly marked; other application routes deny by default. Login, registration and public patient profile creation allow 10 requests per client IP per route per 60 seconds. MFA setup/enable/disable allow 5; other routes allow 300. Passwords are 12–72 ASCII characters with upper/lowercase and a digit. Swagger/OpenAPI documentation is public, contains no patient data, and accepts a bearer token for Try it out.

## MFA and HTTPS

MFA setup requires password and a bearer token; it returns a private secret/otpauthUrl. Enable and disable require password and otp. Login requires a fresh otp once enrolled. Successful verification consumes the time counter; activation/deactivation revokes old tokens through AuthVersion. Ordinary account results omit MfaSecret and MfaLastCounter. See SECURITY-SETUP.md for key configuration, safe enrollment and HTTPS certificate setup.

## State and deletion rules

Creation and status changes store a notification atomically. Scheduled appointments can be completed, cancelled, or enter CancelRequested. Pending requests hold their slot until approved, and may be rejected back to Scheduled. Completing requires a clinical record; cancelling requires none and must be future. Late patient cancellations require review; staff decisions/cancellations require a reason. Patient and Receptionist rescheduling uses the existing PATCH endpoint with future-time validation; late patient rescheduling cannot bypass review. Draft medical records can be edited/deleted; completed history is immutable. Only cancelled appointments without a record can be deleted; dependent reminders are removed in that transaction. The new AppointmentAction audit uses SET NULL for its appointment link, retaining original ID and action details after permitted deletion. Other original foreign keys use RESTRICT and conflicts return 409.
