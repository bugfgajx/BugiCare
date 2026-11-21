// Read-only checks against the existing local database. No seed/reset/mutations.
require('dotenv/config');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const mysql = require('mysql2/promise');
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000/api/v1';
const frontend = process.env.TEST_FRONTEND_URL || 'http://127.0.0.1:5173';
const checks = [];
async function request(path, token, expected = 200, options = {}) {
  const response = await fetch(base + path, { ...options, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } });
  assert.equal(response.status, expected, `${options.method || 'GET'} ${path}`);
  checks.push(`${options.method || 'GET'} ${path}: ${expected}`);
  return response.json();
}
async function main() {
  const html = await fetch(frontend); assert.equal(html.status,200); assert.match(await html.text(), /BugiCare/); checks.push('Frontend responds with BugiCare HTML');
  for (const origin of ['http://localhost:5173','http://127.0.0.1:5173','https://untrusted.example']) {
    const response = await fetch(base + '/patients', { method:'OPTIONS', headers:{Origin:origin,'Access-Control-Request-Method':'PATCH','Access-Control-Request-Headers':'authorization,content-type'} });
    assert.equal(response.headers.get('access-control-allow-origin'),origin.startsWith('https:')?null:origin); checks.push(`CORS ${origin}`);
  }
  await request('/patients',null,401);
  const accounts = {};
  for (const name of ['admin','receptionist','doctor','patient']) {
    const login = await request('/auth/login',null,200,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:`${name}@bugicare.test`,password:process.env.SEED_PASSWORD})});
    const token=login.accessToken; assert.ok(token);
    accounts[name]={token,me:await request('/auth/me',token)};
    const doctors=await request('/doctors?limit=100',token); assert.ok(Array.isArray(doctors.data));
    const appointments=await request('/appointments?limit=100',token); assert.ok(Array.isArray(appointments.data));
    if(name==='patient') assert.ok(appointments.data.every(a=>a.patientId===accounts[name].me.patientId));
    if(name==='doctor') assert.ok(appointments.data.every(a=>a.doctorId===accounts[name].me.doctorId));
  }
  assert.equal(accounts.doctor.me.role,'Dentist');
  for (const name of ['admin','receptionist']) await request('/patients?limit=10',accounts[name].token);
  await request('/patients',accounts.patient.token,403);
  await request('/patients',accounts.doctor.token,403);
  for (const name of ['admin','receptionist','patient']) await request('/medical-records',accounts[name].token,403);
  const records=await request('/medical-records?limit=100',accounts.doctor.token); assert.ok(records.data.every(r=>r.doctorId===accounts.doctor.me.doctorId));
  await request('/notifications',accounts.admin.token,403);
  await request('/notifications',accounts.doctor.token,403);
  await request('/notifications',accounts.receptionist.token);
  const notifications=await request('/notifications?limit=100',accounts.patient.token); assert.ok(notifications.data.every(n=>n.patientId===accounts.patient.me.patientId));
  const patient=await request(`/patients/${accounts.patient.me.patientId}`,accounts.patient.token);
  const db=await mysql.createConnection({host:process.env.DB_HOST,port:Number(process.env.DB_PORT),user:process.env.DB_USERNAME,password:process.env.DB_PASSWORD,database:process.env.DB_DATABASE});
  try {const [rows]=await db.execute('SELECT Email FROM Patient WHERE PatientID=?',[patient.patientId]);assert.equal(rows[0].Email,patient.email);checks.push('Existing patient API data matches MySQL');} finally {await db.end();}
  fs.writeFileSync('docs/frontend-smoke-results.json',JSON.stringify({executedAt:new Date().toISOString(),readOnly:true,passed:true,count:checks.length,checks},null,2));
  console.log(`PASS: ${checks.length} read-only frontend/API/MySQL checks.`);
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
