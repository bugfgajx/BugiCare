require('dotenv/config');
const fs=require('node:fs'),https=require('node:https'),{spawn}=require('node:child_process'),assert=require('node:assert/strict');
async function main(){
 const key=process.env.TEST_TLS_KEY_PATH,cert=process.env.TEST_TLS_CERT_PATH,caPath=process.env.TEST_TLS_CA_PATH;
 assert.ok(key&&cert&&caPath,'Set TEST_TLS_KEY_PATH, TEST_TLS_CERT_PATH and TEST_TLS_CA_PATH to your test certificate files.');
 const bad=spawn(process.execPath,['dist/src/main.js'],{env:{...process.env,NODE_ENV:'production',TLS_KEY_PATH:'',TLS_CERT_PATH:''},stdio:['ignore','pipe','pipe']});
 let failure='';bad.stderr.on('data',b=>failure+=b);const exit=await new Promise(resolve=>bad.on('exit',resolve));assert.equal(exit,1);assert.ok(failure.includes('Production requires'));
 const port=3443,child=spawn(process.execPath,['dist/src/main.js'],{env:{...process.env,NODE_ENV:'production',PORT:String(port),TLS_KEY_PATH:key,TLS_CERT_PATH:cert},stdio:['ignore','pipe','pipe']});
 let log='';child.stdout.on('data',b=>log+=b);child.stderr.on('data',b=>log+=b);
 function call(path,body){return new Promise((resolve,reject)=>{const req=https.request({host:'127.0.0.1',port,path:'/api/v1'+path,method:body?'POST':'GET',ca:fs.readFileSync(caPath),rejectUnauthorized:true,headers:body?{'Content-Type':'application/json'}:{}},res=>{let text='';res.on('data',b=>text+=b);res.on('end',()=>resolve({status:res.statusCode,data:JSON.parse(text),authorized:res.socket?.authorized}));});req.on('error',reject);req.end(body?JSON.stringify(body):undefined);});}
 try {
  let ready=false;for(let i=0;i<80;i++){if(log.includes('successfully started')){ready=true;break;}await new Promise(r=>setTimeout(r,100));}assert.ok(ready,'HTTPS server did not start');
  const spec=await call('/openapi.json');assert.equal(spec.status,200);assert.equal(spec.data.info.title,'BugiCare API');
  const noToken=await call('/patients');assert.equal(noToken.status,401);
  const login=await call('/auth/login',{email:'admin@bugicare.test',password:process.env.SEED_PASSWORD});assert.equal(login.status,200);assert.ok(login.data.accessToken);
  fs.writeFileSync('docs/https-results.json',JSON.stringify({executedAt:new Date().toISOString(),passed:true,checks:4,certificateValidation:true,productionHttpRejected:true,httpsOpenApi:200,httpsProtectedWithoutToken:401,httpsLogin:200},null,2));
  console.log('PASS: 4 HTTPS checks with certificate validation; production refuses missing TLS.');
 } finally {
  if(child.exitCode===null && child.signalCode===null) {
   await new Promise(resolve=>{child.once('exit',resolve);child.kill();});
  }
 }
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
