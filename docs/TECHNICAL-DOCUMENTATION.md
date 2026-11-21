# BugiCare

Patient Appointment and Record Management Information System

ITEC 116 - Systems Integration and Architecture 2

Prepared by: [STUDENT NAME]
Program/Section: [BSIT / SECTION]
Instructor: [INSTRUCTOR NAME]
Date: 21 November 2026
GitHub: [ADD REPOSITORY URL]
Video: [ADD VIDEO URL]

## Table of contents

1. Project Overview
2. System Analysis
3. System Architecture
4. Database Design and ERD
5. REST API Design
6. Authentication and Security
7. Backend Implementation
8. API Testing and Validation
9. Conclusion
10. References
11. Appendix

## 1. Project Overview

BugiCare organizes clinic patient information, doctors, appointments, medical records and appointment notifications. The objective is a functional, locally runnable backend that demonstrates systems integration: HTTP clients communicate with NestJS, services apply business rules, and TypeORM persists related data in MySQL. The interface for demonstrations is Postman and Swagger.

The project continues the five-entity design described in the supplied brief. Earlier drafts used a different name; this implementation consistently uses BugiCare. The student supplied the shared conversation containing Labs 03-06 and confirmed that these are the exact submitted answers, except for the final name BugiCare. The backend is now reconciled to those answers. The separate final-project PDF remains unavailable for direct review; its summary and the initial brief are the available final requirements.

## 2. System Analysis

Manual clinic workflows can duplicate appointments and scatter patient information across paper records. BugiCare centralizes records, uses foreign keys to maintain relationships, and restricts private data by role and ownership. The main actors are Patient, Receptionist, Dentist and Admin.

Patients register, log in, read their own profile, book/cancel their appointments, view their notifications and mark inbox messages read. They cannot list patients, edit profiles or read clinical records. Receptionists manage patient profiles, scheduling and reminders. Dentists access assigned appointments and clinical records. Admins manage doctor profiles, staff and administrative scheduling, but cannot create appointments or PATCH patient profiles. The exact ten-route Lab 06 access table is reproduced in LAB-ALIGNMENT.md and tested for every role.

Functional requirements include validated patient/doctor CRUD, appointment booking, status transitions, one record per appointment, stored notifications and secure login. Non-functional priorities are readable code, referential integrity, safe errors and reproducible testing. All demonstration identities and medical statements are fictional.

## 3. System Architecture

NestJS modules group each feature's controller, service, DTO and entity. Controllers define HTTP routes and permission metadata. Services implement decisions and invoke repositories. TypeORM converts entity operations to parameterized MySQL statements. A global guard authenticates and authorizes, and a global validation pipe rejects malformed or extra input.

```mermaid
flowchart LR
 Users[Patient / Receptionist / Dentist / Admin] --> Client[Postman / Swagger client]
 Client --> App[NestJS application: controllers and services]
 App --> Auth[Authentication: JWT / RBAC / optional MFA]
 App --> Notify[Notification service: database inbox]
 App --> Repository[TypeORM repository]
 Repository --> DB[(MySQL BugiCare)]
 Notify --> DB
```

Successful data returns through repository, service and controller as JSON. Exceptions are converted to consistent safe error objects. Appointment and registration transactions ensure related writes commit together. Database schema changes use a versioned migration; synchronize is false.

## 4. Database Design and ERD

The original five tables are Patient, Doctor, Appointment, MedicalRecord and Notification. Dentist is the account role; Doctor and DoctorID remain the original table/field names. UserAccount is added only for authentication and staff access. PascalCase database column names are explicitly mapped to camelCase TypeScript/JSON properties. All primary keys are generated integers. Email is unique within Patient, Doctor and UserAccount separately.

```mermaid
erDiagram
 Patient ||--o{ Appointment : books
 Doctor ||--o{ Appointment : receives
 Patient ||--o{ MedicalRecord : owns
 Doctor ||--o{ MedicalRecord : authors
 Appointment ||--o| MedicalRecord : documents
 Patient ||--o{ Notification : receives
 Appointment ||--o{ Notification : triggers
 Patient o|--o| UserAccount : login
 Doctor o|--o| UserAccount : login
```

An account is linked to one Patient for the Patient role or one Doctor for the Dentist role; Admin/Receptionist accounts have neither profile link. Each profile can have at most one account. A database CHECK constraint enforces this rule. Foreign keys use RESTRICT; an appointment's record reference is unique.

The Appointment table adds a generated nullable ActiveSlot column. It is 1 only for Scheduled rows. A composite unique index on DoctorID, AppointmentDate, AppointmentTime and ActiveSlot rejects concurrent active duplicates, while NULL permits historical cancelled/completed rows. TypeORM does not write this generated field. Dates/times are clinic-local; SentDate is a UTC timestamp.

The full importable field definitions and constraints are in database/schema.sql. The versioned migration creates the same schema. The seed creates fictional profiles, four roles, one scheduled appointment and a reminder without committing hashes or secrets.

## 5. REST API Design

All 35 application routes use /api/v1 and plural lowercase resource names. The ten routes listed in the prior laboratory summary are preserved. Public registration/login, account identity, additional CRUD and staff provisioning extend them. Swagger UI is /api/v1/docs; OpenAPI JSON is /api/v1/openapi.json. The exact route/permission table is maintained in API.md.

Collection reads support page and limit (maximum 100). Appointments also support status. POST normally returns 201, login 200, reads/updates 200, and deletes 204. Invalid input is 400, authentication failure 401, permission failure 403, missing resource 404, conflicts 409, and rate limiting 429. Error JSON includes success=false, statusCode, message, errors and timestamp.

Input and output use camelCase. Unknown fields are rejected, so a patient cannot submit role=Admin. Dates are strictly validated; identifiers must be positive JSON integers. Doctor PUT requires the full profile, whereas patient PATCH accepts a validated subset. Appointment POST accepts the Lab 05 status=Scheduled example (or defaults to Scheduled). Appointment PATCH changes status only; rescheduling creates a new booking after cancellation.

## 6. Authentication and Security

Authentication verifies identity. Authorization decides whether that identity can use a route and access the particular record. Public /patients creates a profile only as required by Lab 05/06. Additional /auth/register atomically creates a profile and a Patient login account. It cannot claim an existing profile by email. Admin provisions staff; Dentist accounts must link to an existing doctor profile. bcrypt cost 12 hashes passwords. Passwords require 12-72 ASCII characters including uppercase, lowercase and a digit, avoiding silent bcrypt byte truncation.

```mermaid
sequenceDiagram
 participant C as Client
 participant A as AuthService
 participant D as MySQL
 C->>A: Email and password
 A->>D: Load account and hash
 D-->>A: Account
 A->>A: bcrypt compare and active check
 A->>A: If enrolled, verify fresh OTP and consume counter
 A-->>C: Signed JWT or 401
 C->>A: Protected request + Bearer JWT
 A->>A: Verify signature, expiry, issuer, audience
 A->>D: Reload current active account
 A->>A: Role and ownership/assignment checks
 A-->>C: Authorized response or 401/403
```

JWT claims include sub, email, role, iat and exp. Tokens use HS256 with issuer bugicare, audience bugicare-api and one-hour expiry. JWT_SECRET is an environment value of at least 32 characters. On every request the server reloads account activation and role, making deactivation effective immediately. The database role, not an old token role, governs permission.

The global guard denies application routes without explicit public or role metadata. Services additionally check patient ownership or doctor assignment. TypeORM binds values, DTOs constrain input, Helmet supplies HTTP security headers, and database errors are sanitized. Login, registration and public profile creation allow 10 requests per IP per route per minute; MFA routes allow 5 and other routes 300. Native HTTPS is configured through certificate/key paths and mandatory in production. Local HTTP remains loopback-only. HTTPS login was separately verified with certificate validation enabled.

Optional authenticator-app TOTP MFA implements the additional Lab 06 measure. Setup verifies the current password, stores a user-bound AES-256-GCM encrypted secret and returns enrollment details privately. Enabling MFA requires a valid code; future logins require a fresh code. Successful codes cannot be replayed because their counters are consumed under a row lock. Enabling/disabling increments AuthVersion and revokes older JWTs. No lost-authenticator recovery workflow is included.

## 7. Backend Implementation

Patient registration creates Patient and UserAccount in one transaction. A duplicate credential email rolls back the patient insert. Login compares a bcrypt hash and issues a token; it returns a generic failure for unknown/incorrect/inactive credentials. PasswordHash is excluded from ordinary entity selection and API responses.

Appointment creation validates existing profiles and writes a Scheduled appointment plus notification in one transaction. A database unique constraint, rather than a race-prone preliminary lookup, prevents duplicate slots. Status changes lock the appointment row. Only Scheduled can become Completed or Cancelled. A medical record is required for completion and prevents cancellation.

Dentists create records only for their assigned Scheduled appointment, with matching patient/doctor IDs and visit date. A unique AppointmentID enforces at most one record. Records remain editable drafts while Scheduled. Once Completed, record edits and deletion return 409. This prototype does not implement later clinical amendments.

Cancelled appointments with no record may be deleted transactionally along with reminder notifications. Patients, doctors and accounts referenced elsewhere remain protected by RESTRICT constraints. The original nested notification route is Patient-only and ownership-scoped. Staff manage reminders through the additional /notifications routes. Status has its original delivery meaning: stored InApp messages are Sent. The added IsRead boolean separately tracks reading. SMS/Email sample channels are not sent by this prototype.

For a concrete request trace, PatientsController.create accepts PatientDto and calls PatientsService.create. The service validates birth date, normalizes the email and calls the injected repository's save method. MySQL inserts the row; TypeORM returns the generated patientId; Nest returns JSON with 201.

## 8. API Testing and Validation

The implementation was compiled and started against real MySQL Community Server 8.4.13. The initial migration and seed succeeded. Migration rerun did not duplicate the schema; seed rerun skipped existing accounts. Six automated policy/validation tests passed. The core end-to-end run executed 97 HTTP/scenario checks covering the original 32 application endpoints. The three added MFA endpoints were exercised through 21 lifecycle checks, including replay rejection, encrypted storage and token revocation. A separate 50-case permission suite verified every original Lab 05 endpoint for all four roles and public access. Four HTTPS checks verified startup rules and encrypted requests. Direct SQL checks verified patient updates and deletion.

Security tests covered missing, invalid and expired JWTs; wrong roles; cross-patient access; cross-doctor access; deactivated tokens; invalid dates; null required fields; extra fields and pagination limits. Integrity tests covered duplicate booking, concurrent booking, one-record-per-appointment, missing references, registration rollback and completed-history protection.

The importable Postman collection contains 54 requests in the required seven folders. Its executed run passed 59 assertions with no failures. It demonstrates full patient CRUD and stores runtime tokens/IDs in environment variables. Representative responses were captured from the automated API tests using fictional data; JWTs are redacted. Machine-readable results are saved in e2e-results.json and postman-results.json.

A dependency audit after fixes found zero vulnerabilities in the delivered dependency tree. Newman was used temporarily for collection verification but removed because its dependency audit had findings. The TypeORM indirect glob dependency was updated and integration tests repeated. See VERIFICATION.md for reproducible commands and limits.

## 9. Conclusion

BugiCare demonstrates a working NestJS-to-MySQL backend integration with modular request handling, relational constraints, authenticated access and tested clinic workflows. The emphasis is backend correctness and explainable code. The project now includes a simple React/Vite frontend (see FRONTEND.md). It has no paid SMS integration, GitHub publication or recorded video. Those items are not misrepresented as completed.

Future work includes directly checking the separate final-project PDF, password and MFA recovery, email verification, provider availability and appointment durations, an audited clinical-amendment workflow and deployment controls. Real healthcare data should not be used in this coursework prototype.

## 10. References

- User-supplied BugiCare implementation brief, received 21 November 2026. Submitted Labs 03-06 were subsequently reviewed in the shared conversation and confirmed by the student; the separate final-project PDF has not been directly supplied.
- Submitted lab conversation: https://chatgpt.com/share/6b0183f0-b26c-83ec-b4e0-b8b550357c47
- OTPAuth library: https://github.com/hectorm/otpauth
- NestJS documentation: https://docs.nestjs.com/ (modules, validation and authorization).
- NestJS JWT package: https://github.com/nestjs/jwt
- TypeORM migrations: https://typeorm.io/docs/migrations/setup/
- TypeORM transactions: https://typeorm.io/docs/transactions/
- MySQL 8.4 manual: https://dev.mysql.com/doc/refman/8.4/en/
- Postman collection format: https://schema.getpostman.com/collection/json/v2.1.0/draft-04/collection.json

## 11. Appendix

API.md contains all routes and body fields. DATABASE-FIELDS.md lists every SQL column, type and key from an independently imported MySQL schema. LAB-ALIGNMENT.md records source reconciliation and the exact permissions; SECURITY-SETUP.md covers MFA and TLS. DESIGN-DECISIONS.md records scope extensions and security assumptions. DEMONSTRATION.md contains exact startup/login/CRUD steps, SQL queries, an eight-minute video script and a twelve-minute presentation outline. README.md covers setup, credentials, database import and local restart. database/schema.sql is the reproducible export; database/seed.ts supplies fictional records.

Submission placeholders: Student name, section, instructor, GitHub URL and video URL must be filled by the student. Review the local incremental Git history and understand the source before defense. No upload to a GitHub account was performed.
