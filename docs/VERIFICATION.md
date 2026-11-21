# Verification report

Verified locally on 21 November 2026, Asia/Shanghai. Results are actual executions, not proposed tests.

| Check | Result |
| --- | --- |
| Dependency installation | Passed; committed package-lock.json |
| TypeScript build | Passed |
| NestJS startup | Passed on 127.0.0.1:3000 |
| Database | Real MySQL Community Server 8.4.13 on 127.0.0.1:3307 |
| Migration and seed | Passed; rerun migration no-op, seed skips existing accounts |
| Automated API scenarios | 87 passed; every one of 32 application endpoints covered |
| Direct SQL persistence | Created/updated/deleted patient rows checked through mysql2 |
| Policy/validation tests | 6 passed |
| Postman execution | 45 requests, 50 assertions; zero failures |
| Dependency audit after fixes | Zero vulnerabilities in installed project dependency tree |

## Executed security and integrity scenarios

Missing/invalid/expired tokens return 401. Patient role cannot administer staff or doctors. Receptionists cannot access clinical records. Patients cannot read/update another patient's profile or read their appointments, records or notifications. A second doctor cannot read another doctor's assigned appointment/record. Account deactivation invalidates an already-issued token. Passwords are bcrypt hashes and absent from normal API responses. Unknown body properties, invalid dates, null required fields and out-of-range pagination are rejected.

Concurrent same-slot appointment inserts produced one 201 and one 409. Duplicate emails and duplicate appointment records produce 409. Invalid references produce 404. A registration collision in UserAccount rolled back its new Patient row. Referenced patient/doctor deletion returns 409. Completed medical records reject edits/deletion. Appointment and reminder changes use database transactions.

## Evidence and reproduction

- `e2e-results.json`: timestamped HTTP outcomes and scenario count; no credentials/tokens.
- `postman-results.json`: executed collection counts and failures.
- `dependency-audit.json`: audit snapshot after fixes.
- `npm run build`, `npm test`, `npm run test:e2e` reproduce checks.
- Import collection/environment into Postman, configure demoPassword and run all folders in order.

Newman 6.2.3 was used as a temporary verification tool. Its dependency tree had audit findings, so it was removed from the delivered application's dependencies. A patched glob override resolves TypeORM 0.3's indirect audit findings; real MySQL tests passed after the update.

## Not claimed or not tested

No actual submitted Lab 03–06 or standalone final-guideline comparison was possible because those files were missing. No GitHub push, video recording, frontend, real SMS delivery or production deployment was performed. phpMyAdmin GUI import was not clicked through; the same SQL schema is supplied for import and is separately checked through MySQL. Testing is representative automated coverage, not a formal security audit or load test. Dependency-audit results describe the verification date, not a permanent guarantee.
