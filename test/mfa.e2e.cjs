require('dotenv/config');
const assert=require('node:assert/strict'),fs=require('node:fs'),{TOTP,Secret}=require('otpauth'),mysql=require('mysql2/promise');
const base=process.env.TEST_BASE_URL || 'http://127.0.0.1:3000/api/v1',results=[];
async function call(method,path,token,body,status){
 const res=await fetch(base+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
 const data=await res.json();assert.equal(res.status,status,`${method} ${path}: unexpected status ${res.status}`);results.push({method,path,status});return data;
}
async function main(){
 const password=process.env.SEED_PASSWORD,email=`mfa-${Date.now()}@bugicare.test`;
 const user=await call('POST','/auth/register',null,{email,password,firstName:'MFA',lastName:'Fictional',dateOfBirth:'2000-01-01',gender:'Other',phoneNumber:'09170000001',address:'Test only'},201);
 let token=(await call('POST','/auth/login',null,{email,password},200)).accessToken;
 await call('POST','/auth/mfa/setup',null,{password},401);
 await call('POST','/auth/mfa/enable',null,{password,otp:'123456'},401);
 await call('POST','/auth/mfa/disable',null,{password,otp:'123456'},401);
 await call('POST','/auth/mfa/setup',token,{password:'wrong'},401);
 const setup=await call('POST','/auth/mfa/setup',token,{password},200);
 const totp=new TOTP({secret:Secret.fromBase32(setup.secret),algorithm:'SHA1',digits:6,period:30});
 assert.ok(setup.otpauthUrl.startsWith('otpauth://totp/'));
 const db=await mysql.createConnection({host:process.env.DB_HOST,port:Number(process.env.DB_PORT),user:process.env.DB_USERNAME,password:process.env.DB_PASSWORD,database:process.env.DB_DATABASE});
 try {
  const [rows]=await db.execute('SELECT MfaSecret FROM UserAccount WHERE UserID=?',[user.userId]);assert.notEqual(rows[0].MfaSecret,setup.secret);assert.ok(!rows[0].MfaSecret.includes(setup.secret));
  const me=await call('GET','/auth/me',token,null,200);assert.ok(!('mfaSecret' in me));assert.ok(!('mfaLastCounter' in me));
  await call('POST','/auth/mfa/enable',token,{password,otp:totp.generate({timestamp:Date.now()-120000})},401);
  // Previous interval is permitted by the documented one-step clock window.
  await call('POST','/auth/mfa/enable',token,{password,otp:totp.generate({timestamp:Date.now()-30000})},200);
  await call('GET','/auth/me',token,null,401);
  await call('POST','/auth/login',null,{email,password},401);
  await call('POST','/auth/login',null,{email,password,otp:totp.generate({timestamp:Date.now()-120000})},401);
  const otp=totp.generate();token=(await call('POST','/auth/login',null,{email,password,otp},200)).accessToken;
  await call('POST','/auth/login',null,{email,password,otp},401);
  const enabled=await call('GET','/auth/me',token,null,200);assert.equal(enabled.mfaEnabled,true);
  await call('POST','/auth/mfa/setup',token,{password},400);
  await call('POST','/auth/mfa/disable',token,{password,otp},401);
  await call('POST','/auth/mfa/disable',token,{password,otp:totp.generate({timestamp:Date.now()+30000})},200);
  await call('GET','/auth/me',token,null,401);
  await call('POST','/auth/login',null,{email,password},200);
  const [cleared]=await db.execute('SELECT MfaSecret,MfaEnabled FROM UserAccount WHERE UserID=?',[user.userId]);assert.equal(cleared[0].MfaSecret,null);assert.equal(cleared[0].MfaEnabled,0);
 } finally {await db.end();}
 fs.writeFileSync('docs/mfa-results.json',JSON.stringify({executedAt:new Date().toISOString(),passed:true,checks:results.length,encryptedSecretVerified:true,secretNotReturnedInProfile:true,results},null,2));
 console.log(`PASS: ${results.length} MFA HTTP checks; encrypted storage, replay prevention and token revocation verified.`);
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
