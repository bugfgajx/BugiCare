# BugiCare API reference

Base path: `/api/v1`. 32 application endpoints; Swagger UI and OpenAPI JSON are documentation routes, not counted. JSON uses camelCase. All collection GETs accept `page` (default 1) and `limit` (default 20, maximum 100). Collection response: `{data,total,page,limit}`.

| Method | Path | Access / condition |
| --- | --- | --- |
| POST | /api/v1/auth/register | Public: new patient only |
| POST | /api/v1/auth/login | Public: rate limited |
| GET | /api/v1/auth/me | All authenticated roles |
| GET | /api/v1/users | Admin |
| POST | /api/v1/users | Admin: staff only |
| PATCH | /api/v1/users/:id | Admin: activation only; not self |
| GET | /api/v1/patients | Admin/Receptionist; Patient sees self |
| GET | /api/v1/patients/:id | Admin/Receptionist; Patient owns ID |
| POST | /api/v1/patients | Admin/Receptionist |
| PATCH | /api/v1/patients/:id | Admin/Receptionist; Patient owns ID |
| DELETE | /api/v1/patients/:id | Admin/Receptionist; unreferenced only |
| GET | /api/v1/patients/:id/notifications | Receptionist; Patient owns ID |
| GET | /api/v1/doctors | All authenticated roles |
| GET | /api/v1/doctors/:id | All authenticated roles |
| POST | /api/v1/doctors | Admin |
| PUT | /api/v1/doctors/:id | Admin: full replacement fields |
| DELETE | /api/v1/doctors/:id | Admin: unreferenced only |
| GET | /api/v1/appointments | Admin/Receptionist; Patient owns; Doctor assigned |
| GET | /api/v1/appointments/:id | Admin/Receptionist; Patient owns; Doctor assigned |
| POST | /api/v1/appointments | Admin/Receptionist; Patient owns |
| PATCH | /api/v1/appointments/:id | Admin/Receptionist; Doctor assigned; Patient cancels own |
| DELETE | /api/v1/appointments/:id | Admin/Receptionist: Cancelled, no record |
| GET | /api/v1/medical-records | Doctor assigned; Patient owns |
| GET | /api/v1/medical-records/:id | Doctor assigned; Patient owns |
| POST | /api/v1/medical-records | Doctor assigned; Scheduled appointment |
| PATCH | /api/v1/medical-records/:id | Doctor assigned; draft only |
| DELETE | /api/v1/medical-records/:id | Doctor assigned; draft only |
| GET | /api/v1/notifications | Receptionist; Patient owns |
| GET | /api/v1/notifications/:id | Receptionist; Patient owns |
| POST | /api/v1/notifications | Receptionist |
| PATCH | /api/v1/notifications/:id | Patient owns; mark Read |
| DELETE | /api/v1/notifications/:id | Receptionist |

## Request bodies

- Register: patient profile fields below plus password. Role is never accepted.
- Login: email, password. Result: accessToken, tokenType=Bearer, expiresIn=3600.
- Patient POST: firstName (50), lastName (50), dateOfBirth (YYYY-MM-DD, not future), gender (Male/Female/Other), phoneNumber (7–15 phone characters), email (100), address (255). PATCH permits any subset; null required values are rejected. Contact email changes do not change login email.
- Doctor POST/PUT: firstName (50), lastName (50), specialization (100), phoneNumber (15), email (100). PUT requires all fields.
- Appointment POST: patientId, doctorId (positive JSON integers), appointmentDate (valid YYYY-MM-DD), appointmentTime (HH:mm:00), reason (255). Server sets Scheduled. PATCH accepts only status: Scheduled, Completed or Cancelled; only Scheduled transitions to Completed/Cancelled. GET list accepts status.
- Medical record POST: patientId, doctorId, appointmentId, visitDate (matches appointment), diagnosis (255), treatment (255), optional notes (max 10000). PATCH accepts diagnosis, treatment, notes only. A linked appointment has at most one record.
- Notification POST: patientId, appointmentId, message (255), notificationType (Appointment/Reminder). Server sets sentDate and Unread. PATCH accepts status=Read only.
- Staff POST /users: email, password, role (Admin/Receptionist/Doctor); doctorId required only for Doctor. PATCH /users/:id: isActive boolean. No role changes or password reset endpoint.

## Success and error codes

POST returns 201 except login 200. GET, PUT, PATCH return 200. DELETE returns 204 with an empty body. Validation errors use 400; missing/invalid/expired/inactive authentication 401; insufficient role/ownership 403; missing records 404; uniqueness, reference, transition and history conflicts 409; rate limits 429. Unexpected failures return a generic 500 without SQL, stack or credential details.

```json
{"success":false,"statusCode":404,"message":"Patient not found.","errors":["Patient not found."],"timestamp":"2026-11-21T10:00:00.000Z"}
```

Guard checks run before service lookups. A route role failure can return 403 even when the ID does not exist. Patient profile ownership is checked before lookup. Other record ownership requires loading the record.

## Authentication

Header: Authorization: Bearer <accessToken>. JWT uses HS256, issuer bugicare, audience bugicare-api and one-hour expiry. Public routes are explicitly marked; other application routes deny by default. Login and registration allow 10 requests per client IP per route per 60 seconds. Other routes allow 300. Passwords are 12–72 ASCII characters with upper/lowercase and a digit. Swagger/OpenAPI documentation is public, contains no patient data, and accepts a bearer token for Try it out.

## State and deletion rules

Creation and status changes store a notification atomically. Only Scheduled appointments can change state. Completing requires a clinical record; cancelling requires none. Patients may only cancel. Rescheduling uses cancellation and a new POST. Draft medical records can be edited/deleted; completed history is immutable. Only cancelled appointments without a record can be deleted; dependent reminders are removed in that transaction. Other foreign keys use RESTRICT and conflicts return 409.
