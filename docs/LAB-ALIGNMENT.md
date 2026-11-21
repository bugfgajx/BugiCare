# Alignment with submitted Labs 03–06

Source: [shared laboratory conversation](https://chatgpt.com/share/6b0183f0-b26c-83ec-b4e0-b8b550357c47). The student explicitly confirmed that these are the exact submitted answers, with only the system name changed to **BugiCare**. The earlier Facebook/ConnectHub drafts were superseded by the Healthcare design and are not this project's source.

The separate final-project PDF has not been supplied directly. Its summary and the original project brief remain the available final-project requirements; this alignment does not claim a direct review of that PDF.

## Lab 03: architecture

Retains patient appointments, profiles, doctors/staff, records, notifications and administration. The browser/client is represented by Swagger and Postman for the backend demonstration. NestJS is the application server; MySQL is the database server; authentication and notifications are separate NestJS modules. Email/SMS integration was proposed in Lab 03, but the final brief explicitly allows database-backed notifications. This prototype delivers InApp inbox messages only and never claims an SMS was sent.

Lab 03 mentioned nurses/clinic staff broadly. Lab 06 specifies the concrete roles Patient, Receptionist, Dentist and Admin, which govern authorization. The database entity remains **Doctor**, including DoctorID and `/doctors`, as required by Labs 04–05. **Dentist** is the account role, not a table rename.

## Lab 04: database

All original fields, types, lengths, nullability, primary/foreign keys and seven relationships are retained. MedicalRecord.AppointmentID remains unique. The original five domain tables are unchanged in identity.

Documented extensions:

- UserAccount holds credentials and role/profile links. MFA adds encrypted MfaSecret, MfaEnabled, MfaLastCounter and AuthVersion to this authentication table.
- Appointment.ActiveSlot is a generated helper for concurrent double-booking protection.
- Notification.IsRead is a boolean extension. **Status retains its original delivery meaning**, rather than representing read/unread. Current InApp delivery produces Status=Sent; external SMS/Email is not implemented. SentDate remains the timestamp of delivery to the database-backed inbox.
- Auto-increment keys, restricted deletion and status constraints implement integrity requirements.

## Lab 05/06: exact original-route access

Lab 06's more specific access table takes precedence over Lab 05's proposed access column. Every row below is exercised as Public, Admin, Receptionist, Dentist and Patient in `test:permissions` (50 HTTP cases).

| Original endpoint | Implemented Lab 06 access |
| --- | --- |
| GET /api/v1/patients | Admin, Receptionist |
| GET /api/v1/patients/:id | Admin, Receptionist, Patient (own) |
| POST /api/v1/patients | Public |
| PATCH /api/v1/patients/:id | Receptionist only |
| GET /api/v1/doctors | All authenticated roles |
| PUT /api/v1/doctors/:id | Admin only |
| GET /api/v1/appointments | Admin, Receptionist, Dentist (assigned), Patient (own) |
| POST /api/v1/appointments | Patient (own), Receptionist |
| GET /api/v1/medical-records/:id | Dentist (authorized/assigned) only |
| GET /api/v1/patients/:id/notifications | Patient (own) only |

Lab 05 appointment POST examples include `status: "Scheduled"`; this is now accepted. Omission defaults to Scheduled. Other creation statuses are rejected; workflow transitions use PATCH.

Public POST `/patients` retains the original profile-only body and response. It does **not** issue a token or create a password. Public POST `/auth/register` is the additional atomic profile-plus-login registration flow. Both are throttled and reject extra role/account fields. An existing public profile cannot be claimed by someone merely knowing its email; such a profile has no self-service account-linking feature in this prototype.

Additional endpoints follow least privilege: only assigned Dentists read/write clinical records, Admin provisions staff, and Receptionist manages scheduling/reminders. Receptionist `/notifications` is the staff reminder-management route; the original nested patient inbox route is Patient-only. No existing Lab 06 endpoint grants additional roles silently.

## Lab 06: security measures

| Measure | Implementation and verification |
| --- | --- |
| Password hashing | bcrypt cost 12; hashes excluded from API responses |
| HTTPS | Configurable native NestJS TLS; production refuses to start without both certificate/key paths. Tested with an explicitly trusted temporary CA, without disabling certificate validation. Default loopback development remains HTTP. |
| JWT | Signed HS256, one-hour expiry, issuer/audience validation, current active account and authorization version checked each request |
| RBAC | Exact original-route matrix above; ownership/assignment checks in services |
| Input validation | DTO whitelist, unknown-field rejection, strict dates, IDs and password rules; parameterized TypeORM queries |
| Rate limiting | Login/register/public profile POST: 10 requests per IP per route per minute; MFA actions: 5; other endpoints: 300 |
| MFA | Optional authenticator-app TOTP enrollment, activation, login challenge and deactivation; encrypted secret, anti-replay counter and token revocation on activation/deactivation |

## Upgrade without deleting existing data

Stop the API, run `npm ci`, `npm run build`, and `npm run db:migrate`, then restart it. The new migration converts existing `Doctor` account roles to `Dentist`, retaining IDs, emails, password hashes and profile links. It preserves notifications, moves their previous Read/Unread state into IsRead, and marks existing stored messages as Sent/InApp. No patient, appointment or clinical record is deleted. The original applied migration is not rewritten.

Verification confirmed all six tables' row counts and account hashes unchanged across migration, and a second migration run did nothing. For a new database, both migrations run in order. For phpMyAdmin, import the final `database/schema.sql` into an empty database; it includes both ledger entries. Never import it over an existing database.

The seed login `doctor@bugicare.test` keeps its email to avoid breaking existing credentials; its **role is Dentist**. New staff provisioning uses `role: "Dentist"` with doctorId. Existing JWTs are authorized against the current database role, and new JWTs contain Dentist.
