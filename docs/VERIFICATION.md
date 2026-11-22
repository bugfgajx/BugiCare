# Verification after lab alignment

Actual local execution on 21 November 2026, Asia/Shanghai. Source: student-confirmed submitted Labs 03–06.

| Check | Result |
| --- | --- |
| TypeScript compilation / Nest startup | Passed |
| Existing-data migration | All six table row counts unchanged; password hashes unchanged; Doctor roles converted to Dentist; rerun no-op |
| Fresh database migrations | Both migrations passed |
| SQL import | Independent final schema import matches migrated column definitions |
| Core API tests | 97 HTTP/scenario checks; 32 core endpoints |
| Lab 06 permissions | 50 HTTP checks: all 10 original routes across Public/Admin/Receptionist/Dentist/Patient |
| MFA | 21 HTTP checks covering all 3 new routes, encrypted secret storage, code replay rejection and token revocation |
| HTTPS | 4 checks with certificate validation enabled, including production startup rejection without TLS |
| Unit tests | 6 passed |
| Postman | 54 requests / 59 assertions / zero failures |

## Evidence

- e2e-results.json, lab-permissions-results.json, mfa-results.json, https-results.json
- migration-results.json, schema-results.json, postman-results.json
- dependency-audit.json (audit snapshot for the delivered dependency tree)

Core checks include ownership/assignment restrictions, missing/invalid/expired tokens, account deactivation, validation, real MySQL CRUD persistence, concurrent booking, registration rollback, unique record linkage and completed-history protection. The permission matrix confirms that Admin cannot book appointments or edit patient profiles and Patient cannot list patients or access medical records.

Run npm run build and npm test; start the API; run npm run test:e2e, npm run test:permissions and npm run test:mfa in separate login-limit windows (wait 60 seconds between suites). test:https uses a separate port and requires the test certificate environment variables described in SECURITY-SETUP.md. The first rapid Postman rerun hit the real login rate limit; a rerun after the window passed with no failures. Rate limits were not disabled.

Newman is an isolated temporary verification tool outside the delivered app because its own dependencies have audit findings. Use Postman's Collection Runner for the presentation.

## Limits

The final-project PDF has not been directly reviewed. No GitHub push, recorded video, real SMS/email transport or production deployment is claimed. phpMyAdmin's GUI was not used; its import SQL was executed and verified directly in MySQL. Tests do not constitute a full security audit or load test. TLS was tested using a short-lived test CA trusted explicitly by the test client; the default delivered development server still uses loopback HTTP.

## Frontend continuation

The React/Vite frontend is now implemented. See FRONTEND.md, frontend-verification.json and frontend-smoke-results.json for browser workflows and 35 read-only integration checks. The backend and frontend compile, and all six backend unit tests pass.


## Appointment validation and cancellation

See APPOINTMENT-POLICY.md for the latest verification: 51 policy integration checks, 9 unit tests, 97 original API checks, 50 Lab 06 checks, 21 MFA checks, 4 HTTPS checks, 35 read-only smoke checks, and both Postman collections passed. Existing-data fingerprints matched across the third migration; fresh migration and schema import match. Mutation suites used an isolated fictional database.
