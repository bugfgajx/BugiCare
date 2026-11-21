require('dotenv/config');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.TEST_BASE_URL || 'http://127.0.0.1:3000/api/v1';
const stamp=Date.now(),results=[];
async function call(method,path,token,body,expected){
 const res=await fetch(base+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
 const data=await res.json();assert.equal(res.status,expected,`${method} ${path}: ${JSON.stringify(data)}`);return data;
}
async function main(){
 const tokens={},actors={};
 for(const [role,email] of Object.entries({Admin:'admin',Receptionist:'receptionist',Dentist:'doctor',Patient:'patient'})){
  tokens[role]=(await call('POST','/auth/login',null,{email:email+'@bugicare.test',password:process.env.SEED_PASSWORD},200)).accessToken;
  actors[role]=await call('GET','/auth/me',tokens[role],null,200);assert.equal(actors[role].role,role);
 }
 const patientId=actors.Patient.patientId,doctorId=actors.Dentist.doctorId;
 const doctor=await call('GET',`/doctors/${doctorId}`,tokens.Admin,null,200);
 const {doctorId:_,...doctorBody}=doctor;
 const date=new Date(Date.UTC(2030,0,1)+(stamp%10000)*86400000).toISOString().slice(0,10);
 const appt=await call('POST','/appointments',tokens.Patient,{patientId,doctorId,appointmentDate:date,appointmentTime:'16:00:00',reason:'Lab permission test',status:'Scheduled'},201);
 const record=await call('POST','/medical-records',tokens.Dentist,{patientId,doctorId,appointmentId:appt.appointmentId,visitDate:date,diagnosis:'Fictional',treatment:'Fictional'},201);
 const rules=[
  ['GET','/patients',['Admin','Receptionist']],
  ['GET',`/patients/${patientId}`,['Admin','Receptionist','Patient']],
  ['POST','/patients',['Public','Admin','Receptionist','Dentist','Patient']],
  ['PATCH',`/patients/${patientId}`,['Receptionist']],
  ['GET','/doctors',['Admin','Receptionist','Dentist','Patient']],
  ['PUT',`/doctors/${doctorId}`,['Admin']],
  ['GET','/appointments?status=Scheduled&page=1',['Admin','Receptionist','Dentist','Patient']],
  ['POST','/appointments',['Patient','Receptionist']],
  ['GET',`/medical-records/${record.recordId}`,['Dentist']],
  ['GET',`/patients/${patientId}/notifications`,['Patient']]
 ];
 let index=0;
 for(const [method,path,allowed] of rules) for(const role of ['Public','Admin','Receptionist','Dentist','Patient']){
  index++;let body;
  if(method==='POST' && path==='/patients') body={firstName:'Fictional',lastName:'Matrix',dateOfBirth:'2001-01-01',gender:'Other',phoneNumber:'09170000000',email:`matrix-${stamp}-${index}@bugicare.test`,address:'Test only'};
  if(method==='PATCH') body={address:'Fictional lab permission test address'};
  if(method==='PUT') body=doctorBody;
  if(method==='POST' && path==='/appointments') body={patientId,doctorId,appointmentDate:date,appointmentTime:`17:${String(index).padStart(2,'0')}:00`,reason:'Matrix fixture',status:'Scheduled'};
  const expected=allowed.includes(role)?(method==='POST'?201:200):(role==='Public'?401:403);
  await call(method,path,tokens[role],body,expected);results.push({method,path,role,expected,passed:true});
 }
 fs.writeFileSync('docs/lab-permissions-results.json',JSON.stringify({executedAt:new Date().toISOString(),passed:true,checks:results.length,source:'User-confirmed Lab 06 access table',results},null,2));
 console.log(`PASS: ${results.length} role/route checks for all 10 original laboratory endpoints.`);
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
