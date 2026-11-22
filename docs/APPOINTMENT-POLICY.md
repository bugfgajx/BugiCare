# Appointment validation and cancellation policy

Implemented and verified on 22 November 2026. The 35 REST route/method combinations and Lab 06 role guards remain intact. Booking, rescheduling and review all use the existing appointment endpoints. No operating hours, fees or penalties were introduced.

## Time and state rules

Clinic appointment dates and minute slots are interpreted in **Asia/Manila (UTC+08:00)**, independent of the computer/server timezone. Creation and rescheduling require a strictly future instant: a past date, an earlier time today, or the current instant returns HTTP 400 in the existing error envelope. A future time today is permitted. The frontend date picker excludes past Manila dates and the form validates the combined date/time; the backend independently validates it again.

| Action | Rule and result |
| --- | --- |
| Patient cancellation, at least 24 hours away | Immediate `Cancelled`; exactly 24 hours qualifies |
| Patient cancellation, less than 24 hours away | Nonblank reason required; becomes `CancelRequested`, including when an older client sends status `Cancelled` |
| Emergency patient request | `emergency: true` is stored and displayed; staff reviews it; no automatic penalty or fee |
| Staff approval | Admin, Receptionist, or assigned Dentist; reason required; future appointment with no clinical record becomes `Cancelled` |
| Staff rejection | Same staff permissions; reason required; returns to `Scheduled` and keeps the slot |
| Direct staff cancellation | Reason required; future Scheduled appointment with no medical record only; notifies patient |
| Completed or past appointment | Cannot be cancelled normally; no automatic rewriting of old records |
| Pending request | Keeps the doctor slot reserved; cannot be completed or rescheduled before review |
| Rescheduling | Patient (own) or Receptionist, matching booking permissions; Scheduled and future, no medical record, both new date/time and reason required |
| Patient rescheduling within 24 hours | Rejected: request cancellation or contact Receptionist. Moving a late visit into the future must not bypass review |

A pending request that becomes past cannot be approved as a normal cancellation. Staff may reject it to restore Scheduled for follow-up; this does not silently mark the appointment completed or cancelled. Completed medical records remain immutable. A medical record continues to block cancellation as before.

Doctor conflicts still use the database unique index and return **409 Conflict**. Both `Scheduled` and `CancelRequested` participate in that index. Cancellation decisions use a row lock; two reviewers cannot both decide the same pending request. Schedule changes, audit rows and patient notifications commit atomically. A failed conflicting reschedule preserves the old reservation.

## Migration

`database/migrations/1795392000000-appointment-policy.ts` is the third forward-only TypeORM migration. It is registered in `src/config/data-source.ts`; the original two migrations are unchanged.

- Adds nullable JSON columns `Appointment.CancellationRequest` and `CancellationDecision`. They contain the reason, emergency flag (request), actor user ID and UTC ISO timestamp. Existing rows receive null; no historical decision is fabricated.
- Extends the existing status CHECK to include `CancelRequested` (15 characters), keeping `Status VARCHAR(20)` unchanged.
- Updates the generated `ActiveSlot` expression to reserve both Scheduled and CancelRequested slots while retaining `UQ_Doctor_ActiveSlot`.
- Adds `AppointmentAction`, an append-only application audit table storing original appointment ID, actor user ID, action, reason, emergency flag, UTC timestamp and before/after details. No API permits editing or deleting these audit rows.
- The audit row's nullable AppointmentID uses `ON DELETE SET NULL`, so the existing permitted appointment DELETE endpoint still works while `OriginalAppointmentID`, actor and action history survive. Original clinical relationships remain unchanged. Notifications belonging to an explicitly deleted cancelled appointment follow the existing dependent-reminder deletion behavior.

**Already applied to this workspace's current MySQL database.** Fingerprints of all pre-existing columns and rows matched before/after migration; accounts/password hashes, patients, doctors, appointments, medical records and notifications were unchanged. A second migration run was a no-op. Evidence: `appointment-migration-results.json`. Never import `schema.sql` over an existing database; it is a schema-only alternative for a new empty database.

For another existing installation, stop the API during the schema change, retain a reviewed database backup, then run from the backend directory:

```powershell
npm.cmd run build
npm.cmd run db:migrate
npm.cmd run start:dev
```

Keep the configured MySQL connection and `.env`; do not reseed or reset. Refresh the frontend after restarting the API. A rollback that discards cancellation history is intentionally not provided.

## API examples

Use `Authorization: Bearer <token>`. `POST /api/v1/appointments` retains its existing body. Use a future Manila date and `HH:mm:00` time. HTTP 400 errors retain `{success:false,statusCode,message,errors,timestamp}`; doctor-slot conflicts remain 409.

Patient cancellation, using the existing PATCH route:

```http
PATCH /api/v1/appointments/123
Content-Type: application/json

{"status":"Cancelled","cancellationReason":"Family emergency","emergency":true}
```

The server decides immediate versus pending based on the appointment time. Explicit `status: "CancelRequested"` also submits a patient request. All frontend cancellation forms require a reason. For compatibility, the API accepts an early patient cancellation without one and records that no reason was provided; late requests and all staff cancellation/review actions require a nonblank reason of at most 255 characters.

Staff approval or rejection (send one action, without status):

```json
{"action":"approveCancellation","cancellationReason":"Emergency request approved"}
```

```json
{"action":"rejectCancellation","cancellationReason":"Please contact the clinic to discuss the request"}
```

Direct staff cancellation:

```json
{"status":"Cancelled","cancellationReason":"Doctor unavailable; please arrange a new visit"}
```

Reschedule (replace the example date with a future Manila date):

```json
{"action":"reschedule","appointmentDate":"2030-05-20","appointmentTime":"10:30:00","cancellationReason":"Patient requested a different date"}
```

The existing Completed transition remains `{"status":"Completed"}` and requires a medical record. `GET /appointments?status=CancelRequested` lists pending requests within the caller's existing authorization scope. Patients cannot approve/reject; an unrelated Patient or Dentist receives 403. No new REST endpoints were needed.

## Frontend demonstration

1. Open http://127.0.0.1:5173 and sign in as Patient. Use fictional data. Add an appointment: selecting January 1, 2001 must fail; today with a future time succeeds.
2. For a visit more than 24 hours away, use Cancel, enter a reason and confirm. Its status becomes Cancelled immediately. Reschedule is available while eligible; past/new occupied slots fail without losing the old slot.
3. For a future visit within 24 hours, use Request cancellation, enter a reason, optionally select Emergency, and submit. The status becomes CancelRequested. Refresh: the request remains saved. Another booking for that doctor/date/time still fails with 409.
4. Sign in as Receptionist, Admin, or the assigned Dentist. Select the CancelRequested status filter and Review request. Enter a decision reason, then approve or reject. Approval cancels and releases the slot; rejection restores Scheduled and retains it.
5. Sign in as the affected Patient and open Notifications. Request receipts, staff decisions, direct staff cancellations and rescheduling notifications are stored in MySQL. Full reasons and actor/time information are available in appointment cancellation details; notification text is limited to the original 255-character field.

The browser demonstration used a newly created fictional appointment (#39), submitted an emergency request, and verified receptionist approval. Its cancellation audit remains retained even though the cancelled appointment row is no longer present. A second new fictional appointment (#40) was also requested and approved in the final browser check; its details show both actors and timestamps. Existing clinical history was not automatically modified or deleted by the implementation.

## Postman

Import `postman/BugiCare-appointment-policy.postman_collection.json`. Set `baseUrl` to your test API, `demoPassword` locally to the existing seed password, and `policyDoctorId` to the seed doctor's ID (default 1). It uses `patient@bugicare.test` and `receptionist@bugicare.test`; email variables are editable. Run **all 18 requests in order using Collection Runner** so generated IDs, tokens and future Manila slots remain in run scope. The collection ships without credentials.

It demonstrates past-date rejection, future booking, duplicate-slot conflict, emergency request, pending slot retention, forbidden patient approval, staff approval, slot reuse, staff reason validation, rescheduling validation, early cancellation and notifications. It creates only new fictional appointments and retains their cancellation/audit history. Prefer the isolated test database. The original collection is retained, with a reason added to its staff cancellation request.

## Automated tests and evidence

```powershell
npm.cmd run build
npm.cmd test
npm.cmd --prefix frontend run build
npm.cmd run test:frontend
```

The first three commands compile and run unit tests. `test:frontend` is read-only against the current running system. For mutation suites, configure an **isolated** MySQL database named `bugicare_policy_<suffix>` using environment overrides, run migrations and seed in that database, and start a separate API port. The original `.env` need not change. Set `TEST_BASE_URL` to that API, then run:

```powershell
npm.cmd run test:appointments
npm.cmd run test:e2e
npm.cmd run test:permissions
npm.cmd run test:mfa
```

Wait at least a minute between login-heavy suites, or restart the isolated test server between them. The appointment suite refuses a database name without the `bugicare_policy_` prefix. It adjusts only a newly created fictional appointment in that database to test a legacy past appointment; it never updates an existing clinical appointment. TLS verification uses the existing `test:https` configuration described in SECURITY-SETUP.md.

Verified results:

| Check | Passed |
| --- | --- |
| Backend and frontend builds | Both |
| Unit tests | 9, including all 6 previous security/validation tests |
| Appointment policy integration | 51 checks; all 10 requested cases plus rescheduling, rejection, emergency, concurrent decisions and audit retention |
| Original core API suite | 97 checks; 35 routes retained, with 3 MFA routes tested separately |
| Original Lab 06 matrix | 50 checks |
| Original MFA suite | 21 checks |
| Original HTTPS suite | 4 checks with certificate validation enabled |
| Current-system read-only smoke | 35 checks |
| Original Postman collection | 54 requests / 59 assertions / 0 failures |
| Appointment Postman collection | 18 requests / 27 assertions / 0 failures |
| Existing-data migration | All original row values unchanged; rerun no-op |
| Fresh migration versus independent SQL import | Schema definitions match |

Evidence JSON files are in `docs/`, including `appointment-policy-results.json`, `appointment-postman-results.json`, `appointment-migration-results.json`, and the existing security-suite result files. All mutation-heavy automated suites ran in an isolated fictional database. Browser checks verified native past-date rejection, late emergency request, refresh persistence, pending filtering and staff approval.

## Changed source files

- `src/appointments/clinic-time.ts`: Manila-time parsing and future/24-hour rules.
- `src/appointments/appointments.service.ts`: transactional cancellation review, reasons, notifications, audit writes and rescheduling.
- `src/appointments/appointment.dto.ts`, `appointment.entity.ts`, `appointment-action.entity.ts`: validated action bodies, current cancellation metadata and audit mapping.
- `src/common/pagination.dto.ts`: CancelRequested list filter.
- `src/config/data-source.ts` and the new migration: registered audit entity and safe schema extension.
- `frontend/src/clinic-time.ts`, `appointment-actions.tsx`, `main.tsx`, `types.ts`: date restrictions, combined-time validation, role-aware action forms, pending review and accountability display. Only a basic checkbox CSS rule was added.
- `test/appointment-policy.test.cjs`, `appointment-policy.e2e.cjs`, `package.json`: new tests and test command. Existing security tests were not weakened or rewritten.
- `postman/`, schema/OpenAPI snapshots and related guides: updated reproducible examples and documentation.

No known blocking errors remain. Operating hours remain unrestricted because none were supplied. Existing old appointments are preserved as historical rows; the new validation applies to new bookings and rescheduling rather than retroactively deleting them.
