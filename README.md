# BugiCare

Patient Appointment and Record Management Information System for ITEC 116.

NestJS, TypeScript, TypeORM, MySQL, JWT, bcrypt, class-validator and Postman. **32 application endpoints** under `/api/v1`, plus Swagger. No frontend or SMS subscription is needed.

## Verified delivery

- Real MySQL 8.4.13 migration, seed, connection and persistence verified.
- All 32 endpoints exercised in 87 HTTP/scenario checks; six policy/validation tests passed.
- Postman collection: 45 requests, 50 assertions, zero failures.
- TypeScript compilation passed. Dependency audit reported zero vulnerabilities at verification time.
- Five original domain tables retained, plus UserAccount. Completed clinical records are protected from editing/deletion.
- Final guidelines and submitted Labs 03–06 were not attached. The supplied brief is the design source; exact lab compliance remains unverified. See `docs/DESIGN-DECISIONS.md`.

## Standard local setup

Requirements: Node.js 22.22+ or 24 LTS with npm; MySQL 8.0.16+ (8.4 recommended); Postman. XAMPP commonly bundles MariaDB, which is not the verified target.

Open a terminal in this folder:

```powershell
npm ci
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Edit `.env`: use the generated value for JWT_SECRET; configure your database credentials; choose a SEED_PASSWORD with 12–72 ASCII characters including uppercase, lowercase and a digit. Never commit `.env`.

Connect as your local MySQL administrator and run, replacing the password placeholder:

```sql
CREATE DATABASE bugicare CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'bugicare'@'127.0.0.1' IDENTIFIED BY '<choose-local-db-password>';
GRANT ALL PRIVILEGES ON bugicare.* TO 'bugicare'@'127.0.0.1';
```

The account needs schema privileges for migration. In deployment, separate the migration account and restrict the application account to SELECT, INSERT, UPDATE and DELETE.

```powershell
npm run db:migrate
npm run db:seed
npm run build
npm test
npm run start:dev
```

Open `http://127.0.0.1:3000/api/v1/docs`. In another terminal, run `npm run test:e2e` against a disposable local database. Tests create fictional records and retain completed history. Wait 60 seconds between rapid runs because authentication is rate limited.

Production-style local start: `npm start`. `start:dev` runs TypeScript directly; restart manually after edits. The server binds only to loopback.

## Prepared workspace

This checkout already has installed dependencies and an ignored `.env` with random local secrets. Portable MySQL is in `../../work/mysql-8.4.13-winx64`, its data is in `../../work/mysql-data`, and it uses loopback port **3307**. The API uses **3000**. Binaries and local secrets are excluded from Git and the source archive.

Restart the prepared setup with:

```powershell
powershell -ExecutionPolicy Bypass -File .\start-local.ps1
```

The script runs the API in the foreground and leaves MySQL running. Press Ctrl+C to stop the API. When moving the source archive elsewhere, use the standard setup above with a normal Node/npm installation.

## Fictional accounts

All seeded accounts use the password in local SEED_PASSWORD:

| Role | Email |
| --- | --- |
| Admin | admin@bugicare.test |
| Receptionist | receptionist@bugicare.test |
| Doctor | doctor@bugicare.test |
| Patient | patient@bugicare.test |

Seed skips when accounts exist; it never resets passwords or overwrites clinic data. Registration always creates a Patient. Admins provision staff through `/users`.

## Postman

Import `postman/BugiCare.postman_collection.json` and `postman/BugiCare.local.postman_environment.json`. Select the environment and set **demoPassword** to local SEED_PASSWORD. Run all seven folders in order. Tokens and IDs are captured automatically; do not assume ID 1.

The Patients folder demonstrates full CRUD and confirms deletion with 404. Every endpoint is covered. Do not export populated token/password environments into Git. The collection passed using Newman 6.2.3; Newman is intentionally excluded from project dependencies because its audit had vulnerabilities. Use Postman's Collection Runner for demonstrations.

## Database import / export

Preferred: `npm run db:migrate`, then `npm run db:seed`.

Alternative: in phpMyAdmin connected to **MySQL**, create/select an empty bugicare database, click Import, choose `database/schema.sql`, and execute. This also records the initial migration. Configure `.env`, then run `npm run db:seed`. **Do not import into an initialized database.** This is reproducible schema SQL; the seed creates fictional data without publishing password hashes.

For a private local data export:

```powershell
mysqldump -h 127.0.0.1 -P 3306 -u bugicare -p --single-transaction --result-file=database/bugicare.private.sql bugicare
```

Use port 3307 for the prepared workspace. Private exports are ignored by Git.

## Project map

- `src/auth`, `src/users`: registration, login, staff provisioning and activation.
- `src/patients`, `doctors`, `appointments`, `medical-records`, `notifications`: module/controller/service/DTO/entity per feature.
- `src/common`: access guard, role metadata, ownership checks and safe errors.
- `src/config`: environment and MySQL DataSource; synchronize is disabled.
- `database/schema.sql`, `database/seed.ts`: schema and fictional sample data.
- `docs/TECHNICAL-DOCUMENTATION.md` and `.pdf`: report and diagrams.
- `docs/API.md`: endpoint reference.
- `docs/DEMONSTRATION.md`: defense guide, video script and presentation outline.
- `docs/VERIFICATION.md`: evidence and limitations.

GitHub repository: **[ADD YOUR GITHUB REPOSITORY URL]**  
Video: **[ADD YOUR VIDEO URL]**

No GitHub upload has been performed. Incremental local commits identify the project assistant as author. Review and understand the implementation before your individual defense.
