# Database field dictionary

Generated from the aligned MySQL schema. Original five tables/columns retained; authentication, MFA and IsRead additions are documented in LAB-ALIGNMENT.md.

| Table | Column | SQL type | Nullable | Key |
| --- | --- | --- | --- | --- |
| appointment | AppointmentID | int | NO | PRI |
| appointment | PatientID | int | NO | MUL |
| appointment | DoctorID | int | NO | MUL |
| appointment | AppointmentDate | date | NO | - |
| appointment | AppointmentTime | time | NO | - |
| appointment | Reason | varchar(255) | NO | - |
| appointment | Status | varchar(20) | NO | - |
| appointment | ActiveSlot | tinyint | YES | - |
| doctor | DoctorID | int | NO | PRI |
| doctor | FirstName | varchar(50) | NO | - |
| doctor | LastName | varchar(50) | NO | - |
| doctor | Specialization | varchar(100) | NO | - |
| doctor | PhoneNumber | varchar(15) | NO | - |
| doctor | Email | varchar(100) | NO | UNI |
| medicalrecord | RecordID | int | NO | PRI |
| medicalrecord | PatientID | int | NO | MUL |
| medicalrecord | DoctorID | int | NO | MUL |
| medicalrecord | AppointmentID | int | NO | UNI |
| medicalrecord | VisitDate | date | NO | - |
| medicalrecord | Diagnosis | varchar(255) | NO | - |
| medicalrecord | Treatment | varchar(255) | NO | - |
| medicalrecord | Notes | text | YES | - |
| migrations | id | int | NO | PRI |
| migrations | timestamp | bigint | NO | - |
| migrations | name | varchar(255) | NO | - |
| notification | NotificationID | int | NO | PRI |
| notification | PatientID | int | NO | MUL |
| notification | AppointmentID | int | NO | MUL |
| notification | Message | varchar(255) | NO | - |
| notification | NotificationType | varchar(20) | NO | - |
| notification | SentDate | datetime | NO | - |
| notification | Status | varchar(20) | NO | - |
| notification | IsRead | tinyint(1) | NO | - |
| patient | PatientID | int | NO | PRI |
| patient | FirstName | varchar(50) | NO | - |
| patient | LastName | varchar(50) | NO | - |
| patient | DateOfBirth | date | NO | - |
| patient | Gender | varchar(10) | NO | - |
| patient | PhoneNumber | varchar(15) | NO | - |
| patient | Email | varchar(100) | NO | UNI |
| patient | Address | varchar(255) | NO | - |
| useraccount | UserID | int | NO | PRI |
| useraccount | Email | varchar(100) | NO | UNI |
| useraccount | PasswordHash | varchar(255) | NO | - |
| useraccount | Role | varchar(20) | NO | - |
| useraccount | IsActive | tinyint(1) | NO | - |
| useraccount | PatientID | int | YES | UNI |
| useraccount | DoctorID | int | YES | UNI |
| useraccount | MfaSecret | text | YES | - |
| useraccount | MfaEnabled | tinyint(1) | NO | - |
| useraccount | MfaLastCounter | bigint | YES | - |
| useraccount | AuthVersion | int | NO | - |
