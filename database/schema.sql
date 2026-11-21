-- BugiCare: import once into an EMPTY MySQL 8.0.16+ database. No credentials.
-- Prefer npm run db:migrate; do not run both initialization methods.
CREATE TABLE Patient (
  PatientID INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  FirstName VARCHAR(50) NOT NULL,
  LastName VARCHAR(50) NOT NULL,
  DateOfBirth DATE NOT NULL,
  Gender VARCHAR(10) NOT NULL,
  PhoneNumber VARCHAR(15) NOT NULL,
  Email VARCHAR(100) NOT NULL UNIQUE,
  Address VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE Doctor (
  DoctorID INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  FirstName VARCHAR(50) NOT NULL,
  LastName VARCHAR(50) NOT NULL,
  Specialization VARCHAR(100) NOT NULL,
  PhoneNumber VARCHAR(15) NOT NULL,
  Email VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE Appointment (
  AppointmentID INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  PatientID INT NOT NULL,
  DoctorID INT NOT NULL,
  AppointmentDate DATE NOT NULL,
  AppointmentTime TIME NOT NULL,
  Reason VARCHAR(255) NOT NULL,
  Status VARCHAR(20) NOT NULL,
  CONSTRAINT FK_Appointment_PatientID FOREIGN KEY (PatientID) REFERENCES Patient (PatientID) ON DELETE RESTRICT,
  CONSTRAINT FK_Appointment_DoctorID FOREIGN KEY (DoctorID) REFERENCES Doctor (DoctorID) ON DELETE RESTRICT,
  ActiveSlot TINYINT GENERATED ALWAYS AS (CASE WHEN Status = 'Scheduled' THEN 1 ELSE NULL END) STORED,
  UNIQUE KEY UQ_Doctor_ActiveSlot (DoctorID, AppointmentDate, AppointmentTime, ActiveSlot),
  CONSTRAINT CK_Appointment_Status CHECK (Status IN ('Scheduled','Completed','Cancelled'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE MedicalRecord (
  RecordID INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  PatientID INT NOT NULL,
  DoctorID INT NOT NULL,
  AppointmentID INT NOT NULL UNIQUE,
  VisitDate DATE NOT NULL,
  Diagnosis VARCHAR(255) NOT NULL,
  Treatment VARCHAR(255) NOT NULL,
  Notes TEXT NULL,
  CONSTRAINT FK_MedicalRecord_PatientID FOREIGN KEY (PatientID) REFERENCES Patient (PatientID) ON DELETE RESTRICT,
  CONSTRAINT FK_MedicalRecord_DoctorID FOREIGN KEY (DoctorID) REFERENCES Doctor (DoctorID) ON DELETE RESTRICT,
  CONSTRAINT FK_MedicalRecord_AppointmentID FOREIGN KEY (AppointmentID) REFERENCES Appointment (AppointmentID) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE Notification (
  NotificationID INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  PatientID INT NOT NULL,
  AppointmentID INT NOT NULL,
  Message VARCHAR(255) NOT NULL,
  NotificationType VARCHAR(20) NOT NULL,
  SentDate DATETIME NOT NULL,
  Status VARCHAR(20) NOT NULL,
  CONSTRAINT FK_Notification_PatientID FOREIGN KEY (PatientID) REFERENCES Patient (PatientID) ON DELETE RESTRICT,
  CONSTRAINT FK_Notification_AppointmentID FOREIGN KEY (AppointmentID) REFERENCES Appointment (AppointmentID) ON DELETE RESTRICT,
  CONSTRAINT CK_Notification_Status CHECK (Status IN ('Unread','Read'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE UserAccount (
  UserID INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  Email VARCHAR(100) NOT NULL UNIQUE,
  PasswordHash VARCHAR(255) NOT NULL,
  Role VARCHAR(20) NOT NULL,
  IsActive BOOLEAN NOT NULL,
  PatientID INT NULL UNIQUE,
  DoctorID INT NULL UNIQUE,
  CONSTRAINT FK_UserAccount_PatientID FOREIGN KEY (PatientID) REFERENCES Patient (PatientID) ON DELETE RESTRICT,
  CONSTRAINT FK_UserAccount_DoctorID FOREIGN KEY (DoctorID) REFERENCES Doctor (DoctorID) ON DELETE RESTRICT,
  CONSTRAINT CK_Account_RoleLink CHECK ((Role='Patient' AND PatientID IS NOT NULL AND DoctorID IS NULL) OR (Role='Doctor' AND DoctorID IS NOT NULL AND PatientID IS NULL) OR (Role IN ('Admin','Receptionist') AND PatientID IS NULL AND DoctorID IS NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE migrations (id INT AUTO_INCREMENT PRIMARY KEY, timestamp BIGINT NOT NULL, name VARCHAR(255) NOT NULL);
INSERT INTO migrations(timestamp,name) VALUES (1795219200000,'InitialSchema1795219200000');
