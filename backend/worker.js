const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
const MAX=750000;
function validPayload(p){return p&&p.version===1&&Array.isArray(p.bets)&&Array.isArray(p.cycles)&&p.bets.length<=20000&&p.cycles.length<=20000;}
async function codeHash(code){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code));return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')}
export default {async fetch(request,env){
 const path=new URL(request.url).pathname;
 if(!path.startsWith('/api/'))return env.ASSETS.fetch(request);
 if(!['/api/sync','/api/sync/create'].includes(path))return reply({error:'Not found'},404);
 const code=(request.headers.get('Authorization')||'').replace(/^Bearer /,'');
 if(!/^[a-f0-9]{32}$/.test(code))return reply({error:'Codice non valido'},401);
 if(!env.DB)return reply({error:'Sincronizzazione non disponibile'},503);
 try{
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS betlog_sync (code_hash TEXT PRIMARY KEY, payload TEXT NOT NULL, revision INTEGER NOT NULL, updated TEXT NOT NULL)').run();
  const key=await codeHash(code);
  if(path==='/api/sync'&&request.method==='GET'){
   const row=await env.DB.prepare('SELECT payload, revision, updated FROM betlog_sync WHERE code_hash=?').bind(key).first();
   return row?reply({payload:JSON.parse(row.payload),revision:row.revision,updated:row.updated}):reply({error:'Codice non trovato'},404);
  }
  if(request.method!=='POST'&&request.method!=='PUT')return reply({error:'Metodo non consentito'},405);
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Formato non valido'},415);
  if(Number(request.headers.get('Content-Length')||0)>MAX)return reply({error:'Dati troppo grandi'},413);
  const reader=request.body?.getReader();if(!reader)return reply({error:'Dati mancanti'},400);
  const chunks=[];let total=0;while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX){await reader.cancel();return reply({error:'Dati troppo grandi'},413)}chunks.push(value)}
  const raw=new Uint8Array(total);let offset=0;for(const chunk of chunks){raw.set(chunk,offset);offset+=chunk.byteLength}
  let body;try{body=JSON.parse(new TextDecoder().decode(raw))}catch{return reply({error:'JSON non valido'},400)}
  if(!validPayload(body.payload))return reply({error:'Dati non validi'},400);
  const payload=JSON.stringify(body.payload),updated=new Date().toISOString();
  if(path==='/api/sync/create'&&request.method==='POST'){
   const result=await env.DB.prepare('INSERT OR IGNORE INTO betlog_sync (code_hash,payload,revision,updated) VALUES (?,?,1,?)').bind(key,payload,updated).run();
   return result.meta.changes===1?reply({revision:1,updated},201):reply({error:'Codice già esistente'},409);
  }
  if(path!=='/api/sync'||request.method!=='PUT'||!Number.isSafeInteger(body.revision)||body.revision<1)return reply({error:'Richiesta non valida'},400);
  const result=await env.DB.prepare('UPDATE betlog_sync SET payload=?, revision=revision+1, updated=? WHERE code_hash=? AND revision=?').bind(payload,updated,key,body.revision).run();
  if(result.meta.changes===1)return reply({revision:body.revision+1,updated});
  const row=await env.DB.prepare('SELECT payload, revision, updated FROM betlog_sync WHERE code_hash=?').bind(key).first();
  return row?reply({payload:JSON.parse(row.payload),revision:row.revision,updated:row.updated},409):reply({error:'Codice non trovato'},404);
 }catch{return reply({error:'Sincronizzazione momentaneamente non disponibile'},503)}
}};