import {createDataSource} from '../src/config/data-source';
import {required} from '../src/config/environment';
import {Patient} from '../src/patients/patient.entity';
import {Doctor} from '../src/doctors/doctor.entity';
import {UserAccount} from '../src/users/user-account.entity';
import {Appointment} from '../src/appointments/appointment.entity';
import {Notification} from '../src/notifications/notification.entity';
import * as bcrypt from 'bcryptjs';
async function seed() {
 const password=required('SEED_PASSWORD');
 if(!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[\x20-\x7E]{12,72}$/.test(password)) throw new Error('SEED_PASSWORD needs 12–72 ASCII characters, uppercase, lowercase and a digit.');
 const db=createDataSource();await db.initialize();
 try {
  if(await db.getRepository(UserAccount).count()) {console.log('Seed skipped: accounts already exist.');return;}
  const passwordHash=await bcrypt.hash(password,12);
  await db.transaction(async m=>{
   const patient=await m.save(Patient,m.create(Patient,{firstName:'Maya',lastName:'Sample',dateOfBirth:'2001-05-12',gender:'Female',phoneNumber:'09170000001',email:'patient@bugicare.test',address:'Fictional Sample Street'}));
   const doctor=await m.save(Doctor,m.create(Doctor,{firstName:'Alex',lastName:'Example',specialization:'General Dentistry',phoneNumber:'09170000002',email:'doctor@bugicare.test'}));
   for(const [role,email,patientId,doctorId] of [['Admin','admin@bugicare.test',null,null],['Receptionist','receptionist@bugicare.test',null,null],['Dentist','doctor@bugicare.test',null,doctor.doctorId],['Patient','patient@bugicare.test',patient.patientId,null]] as const) {
    await m.save(UserAccount,m.create(UserAccount,{role,email,patientId,doctorId,passwordHash,isActive:true}));
   }
   const appointment=await m.save(Appointment,m.create(Appointment,{patientId:patient.patientId,doctorId:doctor.doctorId,appointmentDate:'2027-01-15',appointmentTime:'09:00:00',reason:'Fictional routine consultation',status:'Scheduled'}));
   await m.save(Notification,m.create(Notification,{patientId:patient.patientId,appointmentId:appointment.appointmentId,message:'Your fictional demonstration appointment is scheduled.',notificationType:'InApp',sentDate:new Date(),status:'Sent',isRead:false}));
  });
  console.log('Fictional BugiCare seed created. Demo account passwords come from SEED_PASSWORD.');
 } finally {await db.destroy();}
}
seed().catch(e=>{console.error(e.message);process.exitCode=1;});
