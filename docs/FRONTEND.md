# BugiCare frontend and Windows demonstration guide

The existing backend now has a React/TypeScript/Vite frontend in `frontend/`. It calls the same 35 NestJS endpoints and uses the existing JWT accounts and MySQL schema. No mock CRUD data, new migration, database reset, or credential replacement is required. The only backend runtime addition for the frontend is an exact-origin CORS allowlist.

## Start the prepared workspace

Dependencies are already installed. Use two PowerShell terminals. `npm.cmd` avoids PowerShell's npm.ps1 execution-policy issue.

Terminal 1 (existing prepared MySQL 8.4 on port 3307 plus backend):

```powershell
cd "C:\Users\bugi\Documents\Codex\2026-11-21\files-pasted-by-the-user-build\outputs\bugicare"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\start-local.ps1
```

The helper reuses `work/mysql-data`, starts MySQL only if port 3307 is closed, and starts the API only if port 3000 is free. It does not migrate, seed, or reset the database. If your MySQL instance is already running, you can instead run `npm.cmd run start:dev` in the same project directory. Keep the backend terminal open. A server already running on port 3000 should not be started twice.

Terminal 2:

```powershell
cd "C:\Users\bugi\Documents\Codex\2026-11-21\files-pasted-by-the-user-build\outputs\bugicare\frontend"
npm.cmd run dev
```

- Frontend: http://127.0.0.1:5173/
- Backend base URL: http://127.0.0.1:3000/api/v1
- Swagger: http://127.0.0.1:3000/api/v1/docs

For a fresh source checkout, install dependencies with `npm.cmd ci` in the backend and frontend folders. Node 22.22+ or 24 LTS is suitable. Preserve your existing backend `.env`. Only if the frontend `.env` is missing, run `Copy-Item .env.example .env` from `frontend/`. Its public configuration is `VITE_API_URL=http://127.0.0.1:3000/api/v1`. Restart Vite after changing it. Database passwords and JWT secrets must never be put in frontend environment variables.

## Existing fictional accounts

| Role | Email |
| --- | --- |
| Admin | admin@bugicare.test |
| Receptionist | receptionist@bugicare.test |
| Dentist / Doctor | doctor@bugicare.test |
| Patient | patient@bugicare.test |

Use the existing `SEED_PASSWORD` value in the backend `.env` for these accounts. All four were successfully authenticated during the read-only smoke check. Open the file locally to see your password; it is intentionally absent from source documentation. Leave the authenticator field empty unless you previously enabled MFA for that account. If enabled, enter its current six-digit code.

The login page also offers patient registration using `/auth/register`. Use a new fictional email and a 12–72 character ASCII password containing uppercase, lowercase and a number. Creating a patient through the staff Patients page creates a profile only, not a login account. Likewise a Doctor profile does not automatically create staff credentials; Admin can provision a linked Dentist account using the existing `/users` API in Swagger. Do not rerun the seed expecting to reset a password: the seed skips databases that already contain accounts.

## Working pages and Lab 06 permissions

| Page | Available behavior |
| --- | --- |
| Login | JWT sign-in, optional MFA code, patient registration, invalid-login errors, session expiry and sign-out |
| Dashboard | Actual API totals for resources the role can list; no unauthorized count requests |
| Patients | Admin/Receptionist list and create profiles; Receptionist edits; both delete unreferenced profiles; Patient sees only My profile |
| Doctors | All roles view the directory; Admin creates, updates and deletes unreferenced doctors |
| Appointments | Admin/Receptionist see clinic visits; Dentist sees assigned visits; Patient sees own visits. Receptionist/Patient create; Patient can cancel eligible own visits, request late cancellation, or reschedule at least 24 hours ahead. Authorized staff review pending requests. Staff can complete/cancel permitted visits. Admin/Receptionist can delete cancelled visits without medical records |
| Medical records | Dentist only, for assigned appointments; create/edit/delete draft records while Scheduled; completed records remain read-only |
| Notifications | Receptionist lists, creates and deletes in-app reminders; Patient reads own notifications and marks them read. Admin/Dentist do not have this page under the existing API rules |

The backend role remains `Dentist`; the UI labels it Dentist / Doctor. Admin does not gain access to medical records or patient-profile editing. Hiding buttons is a convenience; the existing API guards remain the authority. Direct navigation to a forbidden page displays an access message.

Tables support pagination, loading and empty states. Selectors retrieve all API pages rather than silently truncating the first page. Forms validate required fields and limits; backend validation and conflict errors are shown. Delete operations require a confirmation dialog. JWTs are stored in sessionStorage, not localStorage; sign-out clears the token. No clinical records are cached persistently by the frontend.

To demonstrate the visit workflow: sign in as Receptionist and book a patient with the linked doctor; sign in as Doctor, add a medical record for that appointment, then mark the appointment Completed. Sign in as Patient to see the visit and notifications. A completed visit is intentionally immutable. Use Reschedule on eligible Scheduled visits. Past booking times are rejected and late patient cancellations require staff review; see APPOINTMENT-POLICY.md.

## Verification

Run these from the backend directory, with both servers and the existing MySQL instance running:

```powershell
npm.cmd run build
npm.cmd test
npm.cmd --prefix frontend run build
npm.cmd run test:frontend
```

Verified on 22 November 2026:

- Backend TypeScript build and all six existing unit tests passed.
- Frontend TypeScript and Vite production build passed.
- 35 read-only frontend/API/MySQL checks passed; evidence: `frontend-smoke-results.json`. The test logs in with existing seed accounts, checks scoped reads and forbidden requests, and compares an API patient with MySQL. It never seeds, edits or deletes records.
- Browser sign-in error handling, successful sign-in, navigation, full refresh, persisted medical history and completed-record protection passed.
- Previous browser testing exercised patient/doctor creation and editing, appointment scheduling/completion, medical-record creation/editing, notification creation/read state and all four role views. The 25-check integration run in `frontend-verification.json` additionally verified protected requests, draft/deletion workflows and MySQL persistence. Those checks were performed on explicitly fictional test fixtures during the initial frontend implementation. The later appointment-policy update is verified separately in APPOINTMENT-POLICY.md.
- CORS permits only configured exact origins. Local defaults are `http://localhost:5173` and `http://127.0.0.1:5173`; production has no default origins. Bearer headers are allowed, cross-origin cookies are disabled, and arbitrary origins receive no allow-origin header.

The older backend report/PDF describes the earlier backend-only milestone; this guide documents the added frontend. Existing mutation-heavy backend suites (`test:e2e`, `test:permissions`, `test:mfa`) are intended for a disposable database and were not rerun against preserved records in this continuation. Wait a minute between rapid repeated smoke-test runs to avoid the existing login throttle.

## Limits and troubleshooting

No known blocking build or integration errors remain. This is a local classroom frontend, not a production deployment. SMS/email delivery, password recovery, a staff-account management screen, and MFA enrollment screens are outside this frontend scope; existing API capabilities remain available through Swagger.

- Cannot reach BugiCare: check both terminals, the configured API URL and exact CORS origin. Keep frontend port 5173; Vite fails rather than silently choosing another port.
- Login fails: use the original local password, not the literal text `SEED_PASSWORD`; do not overwrite `.env` or reset the database.
- 403: the role lacks permission; use the appropriate account instead of weakening guards.
- 409: follow the displayed conflict message. Linked history cannot be deleted, duplicate slots are rejected, and completing a visit requires a medical record.
- The current prepared database is MySQL on port 3307. Do not substitute XAMPP MariaDB or change DB credentials for this demo.
