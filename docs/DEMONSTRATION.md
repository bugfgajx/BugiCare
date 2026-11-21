# BugiCare demonstration and defense guide

## Preparation

Run `npm run db:migrate`, `npm run db:seed`, then `npm run start:dev`. Leave the terminal visible. Import the Postman collection/environment and set demoPassword from your local SEED_PASSWORD. Do not display `.env`, password hashes or token values in the recording.

Open MySQL Workbench, MySQL CLI or phpMyAdmin connected to the same server/database. This prepared workspace uses port 3307; standard setup defaults to 3306.

## Live walkthrough

1. Describe the manual-record and double-booking problems.
2. Start NestJS with `npm run start:dev`; show Swagger at `/api/v1/docs`.
3. Run Authentication. Login returns accessToken/tokenType/expiresIn; collection tests save tokens automatically.
4. Show a protected request's Bearer Token setting and its token variable. Login uses No Auth.
5. Run Patients CRUD: POST 201, GET 200, PATCH address 200, GET updated value 200, DELETE 204, final GET 404.
6. Between create/update/delete steps, SELECT the returned patient ID in MySQL to demonstrate persistence.
7. Create an appointment, then duplicate the slot to demonstrate 409. Explain the database uniqueness rule.
8. As the assigned Dentist, create/edit/read a draft record. Show that both Patient and Receptionist receive 403 for clinical records.
9. The collection deletes its draft before cancelling/deleting its appointment. Separately demonstrate history retention: create another appointment and record, complete it as Dentist, then attempt record editing/deletion and show 409.
10. Show no JWT -> 401; wrong role or another patient's ID -> 403; malformed input -> 400.
11. Trace one request through the code files below.

## SQL evidence

Replace 123 with your returned patient ID. Avoid selecting PasswordHash.

```sql
SELECT DATABASE(), VERSION();
SELECT PatientID, FirstName, LastName, Address FROM Patient WHERE PatientID=123;
SELECT AppointmentID, PatientID, DoctorID, AppointmentDate, AppointmentTime, Status FROM Appointment;
SELECT RecordID, PatientID, DoctorID, AppointmentID, VisitDate FROM MedicalRecord;
SELECT NotificationID, PatientID, AppointmentID, Status FROM Notification;
SELECT UserID, Email, Role, IsActive FROM UserAccount;
SHOW CREATE TABLE Appointment;
```

## Explain the request flow

POST `/api/v1/patients` first passes AccessGuard: verify JWT, load active account, check route roles. ValidationPipe validates PatientDto and rejects extra fields. PatientsController.create calls PatientsService.create. The service checks birth date and invokes the injected TypeORM repository. TypeORM binds values to a MySQL INSERT. The saved entity returns through service/controller as JSON with status 201. ApiErrorFilter formats failures.

| File | Explain |
| --- | --- |
| src/patients/patients.controller.ts | HTTP routes and role decorators |
| src/patients/patients.service.ts | Business rules and repository calls |
| src/patients/patient.entity.ts | TypeScript properties mapped to SQL columns |
| src/patients/patient.dto.ts | Validation decorators |
| src/auth/auth.service.ts | bcrypt comparison and JWT creation |
| src/common/guards/access.guard.ts | Signature, expiry, activation and role checks |
| src/common/policy.ts | Ownership and provider assignment |
| src/appointments/appointments.service.ts | Transactions and status rules |
| database/migrations/1795219200000-initial-schema.ts | Real SQL constraints |

## Eight-minute video script

**0:00–0:45 Introduction:** “I developed BugiCare for ITEC 116. It manages patients, doctors, appointments, clinical records and notifications. My focus is a working integrated backend.”

**0:45–1:30 Architecture:** “Postman sends HTTP requests to NestJS controllers. Services apply rules; TypeORM repositories access MySQL; responses return as JSON.” Show the architecture diagram and original five tables plus UserAccount.

**1:30–2:15 Startup/login:** Start the server and log in as Receptionist. “Passwords are bcrypt hashes. Signed JWTs expire after one hour.” Avoid showing credential values.

**2:15–4:00 CRUD:** Create a fictional patient, read it, change its address, and SELECT it in MySQL. Delete it; show 204, then 404 and an empty SQL result.

**4:00–5:00 Scheduling:** Book an appointment and repeat the same slot. “The 409 comes from a database uniqueness constraint that also works under concurrent requests.”

**5:00–6:00 Records:** Use Dentist to create a draft record. Show Receptionist receives 403. Explain draft changes and completed-history protection.

**6:00–7:00 Security:** Demonstrate missing JWT, wrong role, cross-patient access and invalid input. Show the exact Lab 06 matrix in LAB-ALIGNMENT.md. Explain authentication versus authorization and 401 versus 403.

**7:00–8:00 Code/conclusion:** Trace one request in the controller/service/repository. State verified results and limitations. GitHub/video links remain placeholders until published.

## Twelve-minute presentation outline

| Time | Topic | Evidence |
| --- | --- | --- |
| 0–1 | Problem, objectives, users | Overview |
| 1–3 | Architecture and database | Diagrams, original tables |
| 3–4 | Authentication/authorization | JWT flow and permission matrix |
| 4–7 | Live CRUD | Postman plus MySQL SELECT |
| 7–9 | Booking and records | Conflict, assignment, retention |
| 9–10 | Security tests | 401, 403, 400 |
| 10–11 | Implementation and test evidence | Verification report |
| 11–12 | Limits and future work | Design decisions |

Allow 2–3 minutes for questions to fill a 15-minute slot.

## Optional Lab 06 security demonstration

Follow SECURITY-SETUP.md to show authenticator enrollment, login requiring otp, and rejection of a reused code. Use a disposable account. HTTPS can be demonstrated with a trusted local certificate and Postman certificate verification enabled. Do not display the enrollment secret or encryption key in the video.

## Likely questions

**Why UserAccount?** Staff need credentials without being patients. Credentials should be separate from patient contact profiles.

**Authentication vs authorization?** Identity verification versus permission for the operation and resource.

**Why not just check an empty slot before insertion?** Two requests can both see an empty slot. MySQL's unique constraint resolves the race.

**Why transactions?** Profile/account and appointment/notification pairs should save completely or roll back completely.

**Why 409 on deletion?** Foreign keys and business rules preserve referenced records and completed history.

**How are injection attacks reduced?** TypeORM binds data as parameters; validation limits accepted fields. User values are not concatenated into SQL.

**What is missing?** The separate final-project PDF review, password/MFA recovery, real SMS, appointment duration and a production clinical audit trail. All sample data is fictional.
