-- BugiCare: final Labs 03–06 aligned schema. Import into an EMPTY MySQL 8.0.16+ database.
-- Includes all three migration ledger entries. Seed separately with npm run db:seed.

CREATE TABLE `Patient` (
  `PatientID` int NOT NULL AUTO_INCREMENT,
  `FirstName` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `LastName` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `DateOfBirth` date NOT NULL,
  `Gender` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `PhoneNumber` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Address` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`PatientID`),
  UNIQUE KEY `Email` (`Email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Doctor` (
  `DoctorID` int NOT NULL AUTO_INCREMENT,
  `FirstName` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `LastName` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Specialization` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `PhoneNumber` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`DoctorID`),
  UNIQUE KEY `Email` (`Email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Appointment` (
  `AppointmentID` int NOT NULL AUTO_INCREMENT,
  `PatientID` int NOT NULL,
  `DoctorID` int NOT NULL,
  `AppointmentDate` date NOT NULL,
  `AppointmentTime` time NOT NULL,
  `Reason` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ActiveSlot` tinyint GENERATED ALWAYS AS ((case when (`Status` in (_utf8mb4'Scheduled',_utf8mb4'CancelRequested')) then 1 else NULL end)) STORED,
  `CancellationRequest` json DEFAULT NULL,
  `CancellationDecision` json DEFAULT NULL,
  PRIMARY KEY (`AppointmentID`),
  UNIQUE KEY `UQ_Doctor_ActiveSlot` (`DoctorID`,`AppointmentDate`,`AppointmentTime`,`ActiveSlot`),
  KEY `FK_Appointment_PatientID` (`PatientID`),
  CONSTRAINT `FK_Appointment_DoctorID` FOREIGN KEY (`DoctorID`) REFERENCES `Doctor` (`DoctorID`) ON DELETE RESTRICT,
  CONSTRAINT `FK_Appointment_PatientID` FOREIGN KEY (`PatientID`) REFERENCES `Patient` (`PatientID`) ON DELETE RESTRICT,
  CONSTRAINT `CK_Appointment_Status` CHECK ((`Status` in (_utf8mb4'Scheduled',_utf8mb4'CancelRequested',_utf8mb4'Cancelled',_utf8mb4'Completed')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `MedicalRecord` (
  `RecordID` int NOT NULL AUTO_INCREMENT,
  `PatientID` int NOT NULL,
  `DoctorID` int NOT NULL,
  `AppointmentID` int NOT NULL,
  `VisitDate` date NOT NULL,
  `Diagnosis` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Treatment` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Notes` text COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`RecordID`),
  UNIQUE KEY `AppointmentID` (`AppointmentID`),
  KEY `FK_MedicalRecord_PatientID` (`PatientID`),
  KEY `FK_MedicalRecord_DoctorID` (`DoctorID`),
  CONSTRAINT `FK_MedicalRecord_AppointmentID` FOREIGN KEY (`AppointmentID`) REFERENCES `Appointment` (`AppointmentID`) ON DELETE RESTRICT,
  CONSTRAINT `FK_MedicalRecord_DoctorID` FOREIGN KEY (`DoctorID`) REFERENCES `Doctor` (`DoctorID`) ON DELETE RESTRICT,
  CONSTRAINT `FK_MedicalRecord_PatientID` FOREIGN KEY (`PatientID`) REFERENCES `Patient` (`PatientID`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Notification` (
  `NotificationID` int NOT NULL AUTO_INCREMENT,
  `PatientID` int NOT NULL,
  `AppointmentID` int NOT NULL,
  `Message` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `NotificationType` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `SentDate` datetime NOT NULL,
  `Status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `IsRead` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`NotificationID`),
  KEY `FK_Notification_PatientID` (`PatientID`),
  KEY `FK_Notification_AppointmentID` (`AppointmentID`),
  CONSTRAINT `FK_Notification_AppointmentID` FOREIGN KEY (`AppointmentID`) REFERENCES `Appointment` (`AppointmentID`) ON DELETE RESTRICT,
  CONSTRAINT `FK_Notification_PatientID` FOREIGN KEY (`PatientID`) REFERENCES `Patient` (`PatientID`) ON DELETE RESTRICT,
  CONSTRAINT `CK_Notification_Status` CHECK ((`Status` in (_utf8mb4'Sent',_utf8mb4'Pending',_utf8mb4'Failed')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `UserAccount` (
  `UserID` int NOT NULL AUTO_INCREMENT,
  `Email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `PasswordHash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Role` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `IsActive` tinyint(1) NOT NULL,
  `PatientID` int DEFAULT NULL,
  `DoctorID` int DEFAULT NULL,
  `MfaSecret` text COLLATE utf8mb4_unicode_ci,
  `MfaEnabled` tinyint(1) NOT NULL DEFAULT '0',
  `MfaLastCounter` bigint DEFAULT NULL,
  `AuthVersion` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`UserID`),
  UNIQUE KEY `Email` (`Email`),
  UNIQUE KEY `PatientID` (`PatientID`),
  UNIQUE KEY `DoctorID` (`DoctorID`),
  CONSTRAINT `FK_UserAccount_DoctorID` FOREIGN KEY (`DoctorID`) REFERENCES `Doctor` (`DoctorID`) ON DELETE RESTRICT,
  CONSTRAINT `FK_UserAccount_PatientID` FOREIGN KEY (`PatientID`) REFERENCES `Patient` (`PatientID`) ON DELETE RESTRICT,
  CONSTRAINT `CK_Account_RoleLink` CHECK ((((`Role` = _utf8mb4'Patient') and (`PatientID` is not null) and (`DoctorID` is null)) or ((`Role` = _utf8mb4'Dentist') and (`DoctorID` is not null) and (`PatientID` is null)) or ((`Role` in (_utf8mb4'Admin',_utf8mb4'Receptionist')) and (`PatientID` is null) and (`DoctorID` is null))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `AppointmentAction` (
  `ActionID` int NOT NULL AUTO_INCREMENT,
  `AppointmentID` int DEFAULT NULL,
  `OriginalAppointmentID` int NOT NULL,
  `ActorUserID` int NOT NULL,
  `Action` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Reason` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `IsEmergency` tinyint(1) NOT NULL DEFAULT '0',
  `PerformedAt` datetime(3) NOT NULL,
  `Details` json NOT NULL,
  PRIMARY KEY (`ActionID`),
  KEY `IX_AppointmentAction_Original` (`OriginalAppointmentID`),
  KEY `FK_AppointmentAction_Appointment` (`AppointmentID`),
  CONSTRAINT `FK_AppointmentAction_Appointment` FOREIGN KEY (`AppointmentID`) REFERENCES `Appointment` (`AppointmentID`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `migrations` (
  `id` int NOT NULL AUTO_INCREMENT,
  `timestamp` bigint NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO migrations(timestamp,name) VALUES (1795219200000,'InitialSchema1795219200000');
INSERT INTO migrations(timestamp,name) VALUES (1795305600000,'LabAlignment1795305600000');
INSERT INTO migrations(timestamp,name) VALUES (1795392000000,'AppointmentPolicy1795392000000');
