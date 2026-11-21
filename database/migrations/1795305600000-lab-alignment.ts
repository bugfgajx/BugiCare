import {MigrationInterface, QueryRunner} from 'typeorm';

// Forward-only, data-preserving alignment with the submitted Labs 03–06.
export class LabAlignment1795305600000 implements MigrationInterface {
 name='LabAlignment1795305600000';
 async up(q:QueryRunner):Promise<void> {
  const accountRule=(roles:string)=>`(Role='Patient' AND PatientID IS NOT NULL AND DoctorID IS NULL) OR (Role IN (${roles}) AND DoctorID IS NOT NULL AND PatientID IS NULL) OR (Role IN ('Admin','Receptionist') AND PatientID IS NULL AND DoctorID IS NULL)`;
  await q.query(`ALTER TABLE UserAccount DROP CHECK CK_Account_RoleLink, ADD CONSTRAINT CK_Account_RoleLink CHECK (${accountRule("'Doctor','Dentist'")})`);
  await q.query("UPDATE UserAccount SET Role='Dentist' WHERE Role='Doctor'");
  await q.query(`ALTER TABLE UserAccount DROP CHECK CK_Account_RoleLink, ADD CONSTRAINT CK_Account_RoleLink CHECK (${accountRule("'Dentist'")})`);
  if(!await q.hasColumn('Notification','IsRead')) await q.query('ALTER TABLE Notification ADD IsRead BOOLEAN NOT NULL DEFAULT FALSE');
  await q.query("ALTER TABLE Notification DROP CHECK CK_Notification_Status, ADD CONSTRAINT CK_Notification_Status CHECK (Status IN ('Unread','Read','Sent','Pending','Failed'))");
  await q.query("UPDATE Notification SET IsRead=(Status='Read'), Status='Sent', NotificationType='InApp' WHERE Status IN ('Unread','Read')");
  await q.query("ALTER TABLE Notification DROP CHECK CK_Notification_Status, ADD CONSTRAINT CK_Notification_Status CHECK (Status IN ('Sent','Pending','Failed'))");
  for(const [name,definition] of [['MfaSecret','TEXT NULL'],['MfaEnabled','BOOLEAN NOT NULL DEFAULT FALSE'],['MfaLastCounter','BIGINT NULL'],['AuthVersion','INT NOT NULL DEFAULT 0']]) {
   if(!await q.hasColumn('UserAccount',name)) await q.query(`ALTER TABLE UserAccount ADD ${name} ${definition}`);
  }
 }
 async down():Promise<void> {throw new Error('Restore a reviewed backup rather than discard MFA state or rewrite clinical history.');}
}
