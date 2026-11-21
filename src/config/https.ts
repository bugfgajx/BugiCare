import {readFileSync} from 'node:fs';
export function httpsOptions() {
 const key=process.env.TLS_KEY_PATH,cert=process.env.TLS_CERT_PATH;
 if(!!key!==!!cert) throw new Error('Configure both TLS_KEY_PATH and TLS_CERT_PATH.');
 if(!key || !cert) {
  if(process.env.NODE_ENV==='production') throw new Error('Production requires TLS_KEY_PATH and TLS_CERT_PATH.');
  return undefined;
 }
 return {key:readFileSync(key),cert:readFileSync(cert),minVersion:'TLSv1.2' as const};
}
