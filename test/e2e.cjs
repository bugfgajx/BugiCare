// Run against a disposable, migrated and seeded BugiCare MySQL database.
require('dotenv/config');
const assert=require('node:assert/strict');
const mysql=require('mysql2/promise');
const fs=require('node:fs');
const base=process.env.TEST_BASE_URL || 'http://127.0.0.1:3000/api/v1';
const stamp=Date.now();
const results=[],covered=new Set(),samples={};
async function request(method,path,token,body,status=200){
 const response=await fetch(base+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
 const text=await response.text();let data;try{data=JSON.parse(text)}catch{data=text}
 assert.equal(response.status,status,`${method} ${path}: ${text}`);
 results.push({method,path,status});covered.add(method+' '+path.split('?')[0].replace(/\/\d+(?=\/|$)/g,'/:id'));
 const safe=structuredClone(data);
 if(safe && typeof safe==='object' && safe.accessToken) safe.accessToken='[REDACTED JWT - use the token from your login]';
 samples[method+' '+path.split('?')[0].replace(/\/\d+(?=\/|$)/g,'/:id')+' '+status]=safe;
 if(status>=400){assert.equal(data.success,false);assert.equal(data.statusCode,status);assert.ok(data.timestamp);assert.ok(Array.isArray(data.errors));}
 return data;
}
const profile=(tag)=>({firstName:'Fictional',lastName:tag,dateOfBirth:'2000-02-29',gender:'Other',phoneNumber:'09170000009',email:`${tag.toLowerCase()}-${stamp}@bugicare.test`,address:'Fictional test address'});
const doctorBody=(tag)=>({firstName:'Fictional',lastName:tag,specialization:'Dentistry',phoneNumber:'09170000008',email:`${tag.toLowerCase()}-${stamp}@bugicare.test`});
async function main(){
 const db=await mysql.createConnection({host:process.env.DB_HOST,port:Number(process.env.DB_PORT),user:process.env.DB_USERNAME,password:process.env.DB_PASSWORD,database:process.env.DB_DATABASE});
 try {
 const tokens={};
 for(const role of ['admin','receptionist','doctor','patient']) tokens[role]=(await request('POST','/auth/login',null,{email:role+'@bugicare.test',password:process.env.SEED_PASSWORD})).accessToken;
 const a=tokens.admin,r=tokens.receptionist,d=tokens.doctor,p=tokens.patient;
 const me=await request('GET','/auth/me',p);assert.ok(!('passwordHash' in me));assert.ok(!('mfaSecret' in me));
 const doctorMe=await request('GET','/auth/me',d);assert.equal(doctorMe.role,'Dentist');
 await request('GET','/patients',null,null,401);
 await request('GET','/patients','invalid',null,401);
 const jwt=require('jsonwebtoken');
 const expired=jwt.sign({sub:me.userId,exp:1},process.env.JWT_SECRET,{issuer:'bugicare',audience:'bugicare-api'});
 await request('GET','/auth/me',expired,null,401);
 await request('GET','/users',p,null,403);
 await request('GET','/medical-records',r,null,403);
 await request('GET','/patients?page=0',a,null,400);
 await request('GET','/patients?limit=101',a,null,400);
 await request('GET','/appointments?status=Wrong',a,null,400);
 await request('GET','/patients/nope',a,null,400);
 await request('GET','/patients/2147483647',a,null,404);
 await request('POST','/patients',r,{...profile('Bad'),role:'Admin'},400);
 await request('POST','/patients',r,{...profile('BadDate'),dateOfBirth:'2025-02-30'},400);
 await request('POST','/auth/register',null,{...profile('Weak'),password:'weak'},400);
 await request('POST','/auth/register',null,{...profile('Escalate'),password:process.env.SEED_PASSWORD,role:'Admin'},400);
 const registered=await request('POST','/auth/register',null,{...profile('Registered'),password:process.env.SEED_PASSWORD},201);
 const pt=(await request('POST','/auth/login',null,{email:registered.email,password:process.env.SEED_PASSWORD})).accessToken;
 await request('GET','/patients',pt,null,403);
 const own=await request('GET',`/patients/${registered.patientId}`,pt);assert.equal(own.patientId,registered.patientId);
 await request('PATCH',`/patients/${registered.patientId}`,pt,{address:'Forbidden'},403);
 await request('PATCH',`/patients/${registered.patientId}`,a,{address:'Forbidden'},403);
 await request('GET',`/patients/${registered.patientId}/notifications`,r,null,403);
 await request('GET',`/patients/${me.patientId}`,pt,null,403);
 await request('PATCH',`/patients/${me.patientId}`,pt,{firstName:'Intrusion'},403);
 await request('GET',`/patients/${me.patientId}/notifications`,pt,null,403);
 await request('POST','/auth/register',null,{...profile('Registered'),password:process.env.SEED_PASSWORD},409);
 await request('POST','/auth/register',null,{...profile('Rollback'),email:'admin@bugicare.test',password:process.env.SEED_PASSWORD},409);
 const [rolledBack]=await db.execute('SELECT PatientID FROM Patient WHERE Email=?',['admin@bugicare.test']);assert.equal(rolledBack.length,0);
 const patient=await request('POST','/patients',null,profile('CRUD'),201);
 await request('GET',`/patients/${patient.patientId}`,r);
 await request('PATCH',`/patients/${patient.patientId}`,r,{address:'Updated fictional address'});
 let [rows]=await db.execute('SELECT Address FROM Patient WHERE PatientID=?',[patient.patientId]);assert.equal(rows[0].Address,'Updated fictional address');
 await request('PATCH',`/patients/${patient.patientId}`,r,{firstName:null},400);
 await request('DELETE',`/patients/${patient.patientId}`,r,null,204);
 [rows]=await db.execute('SELECT PatientID FROM Patient WHERE PatientID=?',[patient.patientId]);assert.equal(rows.length,0);
 const doc=await request('POST','/doctors',a,doctorBody('CRUDDoctor'),201);
 await request('GET','/doctors',p);await request('GET',`/doctors/${doc.doctorId}`,p);
 await request('PUT',`/doctors/${doc.doctorId}`,a,{...doctorBody('CRUDDoctor'),specialization:'General Dentistry'});
 await request('PUT',`/doctors/${doc.doctorId}`,a,{specialization:'Incomplete'},400);
 await request('DELETE',`/doctors/${doc.doctorId}`,a,null,204);
 const ap={patientId:registered.patientId,doctorId:doctorMe.doctorId,appointmentDate:'2028-04-20',appointmentTime:'11:00:00',reason:'Fictional test '+stamp,status:'Scheduled'};
 // Pick a unique calendar date per run to avoid changing existing appointments.
 ap.appointmentDate=new Date(Date.UTC(2030,0,1)+(stamp%10000)*86400000).toISOString().slice(0,10);
 await request('POST','/appointments',p,ap,403);
 await request('POST','/appointments',a,ap,403);
 await request('POST','/appointments',d,ap,403);
 await request('POST','/appointments',pt,{...ap,status:'Completed'},400);
 await request('POST','/appointments',r,{...ap,doctorId:2147483647},404);
 const appt=await request('POST','/appointments',pt,ap,201);
 await request('POST','/appointments',pt,ap,409);
 await request('GET',`/appointments/${appt.appointmentId}`,pt);
 await request('GET',`/appointments/${appt.appointmentId}`,p,null,403);
 const otherDoctor=await request('POST','/doctors',a,doctorBody('OtherDoctor'),201);
 const otherAccount=await request('POST','/users',a,{email:otherDoctor.email,password:process.env.SEED_PASSWORD,role:'Dentist',doctorId:otherDoctor.doctorId},201);
 const otherToken=(await request('POST','/auth/login',null,{email:otherAccount.email,password:process.env.SEED_PASSWORD})).accessToken;
 await request('GET',`/appointments/${appt.appointmentId}`,otherToken,null,403);
 const appointments=await request('GET','/appointments?status=Scheduled&page=1',pt);assert.ok(appointments.data.every(x=>x.patientId===registered.patientId));
 await request('PATCH',`/appointments/${appt.appointmentId}`,pt,{status:'Completed'},403);
 await request('PATCH',`/appointments/${appt.appointmentId}`,d,{status:'Completed'},409);
 await request('DELETE',`/appointments/${appt.appointmentId}`,r,null,409);
 await request('DELETE',`/doctors/${doctorMe.doctorId}`,a,null,409);
 await request('DELETE',`/patients/${registered.patientId}`,r,null,409);
 const n=await request('POST','/notifications',r,{patientId:registered.patientId,appointmentId:appt.appointmentId,message:'Fictional reminder',notificationType:'InApp'},201);
 await request('GET','/notifications',pt);await request('GET',`/notifications/${n.notificationId}`,pt);
 await request('GET',`/notifications/${n.notificationId}`,p,null,403);
 await request('PATCH',`/notifications/${n.notificationId}`,pt,{isRead:true});
 await request('GET',`/patients/${registered.patientId}/notifications`,pt);
 await request('DELETE',`/notifications/${n.notificationId}`,r,null,204);
 const recordBody={patientId:registered.patientId,doctorId:doctorMe.doctorId,appointmentId:appt.appointmentId,visitDate:ap.appointmentDate,diagnosis:'Fictional checkup',treatment:'Fictional advice',notes:'Testing only'};
 await request('POST','/medical-records',r,recordBody,403);
 await request('POST','/medical-records',d,{...recordBody,patientId:me.patientId},400);
 let record=await request('POST','/medical-records',d,recordBody,201);
 await request('POST','/medical-records',d,recordBody,409);
 await request('GET',`/medical-records/${record.recordId}`,pt,null,403);
 await request('GET',`/medical-records/${record.recordId}`,d);
 await request('GET','/medical-records',pt,null,403);
 await request('GET',`/medical-records/${record.recordId}`,a,null,403);
 await request('GET',`/medical-records/${record.recordId}`,p,null,403);
 await request('GET',`/medical-records/${record.recordId}`,otherToken,null,403);
 await request('GET','/medical-records',d);
 await request('PATCH',`/medical-records/${record.recordId}`,d,{notes:'Updated fictional notes'});
 await request('PATCH',`/appointments/${appt.appointmentId}`,pt,{status:'Cancelled'},409);
 await request('DELETE',`/medical-records/${record.recordId}`,d,null,204);
 record=await request('POST','/medical-records',d,recordBody,201);
 await request('PATCH',`/appointments/${appt.appointmentId}`,d,{status:'Completed'});
 await request('DELETE',`/medical-records/${record.recordId}`,d,null,409);
 await request('PATCH',`/medical-records/${record.recordId}`,d,{notes:'Must not change history'},409);
 const cancel=await request('POST','/appointments',pt,{...ap,appointmentTime:'12:00:00'},201);
 await request('PATCH',`/appointments/${cancel.appointmentId}`,pt,{status:'Cancelled'});
 await request('DELETE',`/appointments/${cancel.appointmentId}`,r,null,204);
 // Concurrent inserts must leave exactly one scheduled slot.
 const race=await Promise.all([0,1].map(()=>fetch(base+'/appointments',{method:'POST',headers:{Authorization:'Bearer '+pt,'Content-Type':'application/json'},body:JSON.stringify({...ap,appointmentTime:'13:00:00'})})));
 assert.deepEqual(race.map(x=>x.status).sort(),[201,409]);
 results.push({check:'Concurrent booking',statuses:[201,409]});
 const user=await request('POST','/users',a,{email:`staff-${stamp}@bugicare.test`,password:process.env.SEED_PASSWORD,role:'Receptionist'},201);assert.ok(!('passwordHash' in user));
 const staffToken=(await request('POST','/auth/login',null,{email:user.email,password:process.env.SEED_PASSWORD})).accessToken;
 await request('GET','/users',a);
 await request('PATCH',`/users/${user.userId}`,a,{isActive:false});
 await request('GET','/auth/me',staffToken,null,401);
 [rows]=await db.execute('SELECT PasswordHash FROM UserAccount WHERE UserID=?',[user.userId]);assert.ok(rows[0].PasswordHash.startsWith('$2'));assert.notEqual(rows[0].PasswordHash,process.env.SEED_PASSWORD);
 const spec=await fetch(base+'/openapi.json').then(x=>x.json());
 const apiRoutes=Object.entries(spec.paths).flatMap(([p,v])=>Object.keys(v).filter(m=>['get','post','put','patch','delete'].includes(m)).map(m=>m.toUpperCase()+' '+p.replace('/api/v1','').replace(/\{id\}/g,':id')));
 assert.equal(apiRoutes.length,35);for(const route of apiRoutes.filter(r=>!r.includes('/mfa/'))) assert.ok(covered.has(route),'Missing endpoint test '+route);
 // Authentication endpoint throttling is tested last so it cannot disrupt setup.
 let limited=false;
 for(let i=0;i<12;i++){const response=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'nobody@bugicare.test',password:'wrong'})});if(response.status===429){limited=true;break;}assert.equal(response.status,401);}
 assert.ok(limited);results.push({check:'Authentication rate limiting',status:429});
 fs.mkdirSync('docs',{recursive:true});fs.writeFileSync('docs/e2e-results.json',JSON.stringify({executedAt:new Date().toISOString(),database:'MySQL',endpointCount:apiRoutes.length,coveredEndpointCount:32,checks:results.length,passed:true,results},null,2));
 if(process.env.CAPTURE_POSTMAN==='1') {
 const collection=JSON.parse(fs.readFileSync('postman/BugiCare.postman_collection.json','utf8'));
 for(const folder of collection.item) for(const item of folder.item) {
  const path=item.request.url.raw.replace('{{baseUrl}}','').split('?')[0].replace(/\{\{[^}]+\}\}/g,':id').replace(/\/\d+(?=\/|$)/g,'/:id');
  const sample=samples[item.request.method+' '+path+' '+item.response[0].code];
  if(sample!==undefined){item.response[0].name='Representative captured response (fictional test data; JWT redacted)';item.response[0].body=typeof sample==='string'?sample:JSON.stringify(sample,null,2);}
 }
 fs.writeFileSync('postman/BugiCare.postman_collection.json',JSON.stringify(collection,null,2));
 }
 console.log(`PASS: ${results.length} HTTP/scenario checks; 32 core endpoints exercised (3 MFA endpoints tested separately); direct MySQL CRUD verified.`);
 } finally {await db.end();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
