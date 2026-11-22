import { MigrationInterface, QueryRunner } from "typeorm";
export class AppointmentPolicy1795392000000 implements MigrationInterface {
  name = "AppointmentPolicy1795392000000";
  async up(q: QueryRunner): Promise<void> {
    // Each ALTER is atomic in MySQL 8. No row rewrites or removal of existing history.
    for (const column of ["CancellationRequest", "CancellationDecision"]) {
      if (!(await q.hasColumn("Appointment", column)))
        await q.query(`ALTER TABLE Appointment ADD ${column} JSON NULL`);
    }
    await q.query(`ALTER TABLE Appointment
   DROP CHECK CK_Appointment_Status,
   ADD CONSTRAINT CK_Appointment_Status CHECK (Status IN ('Scheduled','CancelRequested','Cancelled','Completed')),
   DROP INDEX UQ_Doctor_ActiveSlot,
   MODIFY ActiveSlot TINYINT GENERATED ALWAYS AS (CASE WHEN Status IN ('Scheduled','CancelRequested') THEN 1 ELSE NULL END) STORED,
   ADD UNIQUE KEY UQ_Doctor_ActiveSlot (DoctorID,AppointmentDate,AppointmentTime,ActiveSlot)`);
    await q.query(`CREATE TABLE IF NOT EXISTS AppointmentAction (
   ActionID INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
   AppointmentID INT NULL,
   OriginalAppointmentID INT NOT NULL,
   ActorUserID INT NOT NULL,
   Action VARCHAR(30) NOT NULL,
   Reason VARCHAR(255) NOT NULL,
   IsEmergency BOOLEAN NOT NULL DEFAULT FALSE,
   PerformedAt DATETIME(3) NOT NULL,
   Details JSON NOT NULL,
   INDEX IX_AppointmentAction_Original (OriginalAppointmentID),
   CONSTRAINT FK_AppointmentAction_Appointment FOREIGN KEY (AppointmentID) REFERENCES Appointment(AppointmentID) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  }
  async down(): Promise<void> {
    throw new Error(
      "Forward-only migration: preserve cancellation accountability; restore a reviewed backup if required.",
    );
  }
}
