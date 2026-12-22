'use strict';
const SYNC_KEY='betlog-sync-v1', RECOVERY_KEY='betlog-sync-recovery-v1';
let syncState=null,syncBusy=false,syncTimer=null,syncConflictState=null;
try{const s=JSON.parse(localStorage.getItem(SYNC_KEY));if(s&&/^[a-f0-9]{32}$/.test(s.code)&&Number.isSafeInteger(s.revision)&&typeof s.base==='string')syncState=s}catch{}
function currentSyncPayload(){return {version:1,bets:data.bets,cycles:data.cycles}}
function syncSnapshot(){return JSON.stringify(currentSyncPayload())}
function normalizeCode(s){return String(s||'').replace(/[\s-]/g,'').toLowerCase()}
function formatCode(s){return s.toUpperCase().match(/.{1,8}/g).join('-')}
function makeSyncCode(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')}
function syncMessage(message){$('syncStatus').textContent=message}
function syncRender(){const connected=!!syncState;$('syncDisconnected').hidden=connected;$('syncConnected').hidden=!connected;$('syncConflict').hidden=!syncConflictState;$('syncCreate').disabled=syncBusy;$('syncJoin').disabled=syncBusy;$('syncNow').disabled=syncBusy;$('syncDisconnect').disabled=syncBusy;$('syncUseCloud').disabled=syncBusy;$('syncUseLocal').disabled=syncBusy;if(connected)$('syncCode').value=formatCode(syncState.code);try{$('syncRecovery').hidden=!localStorage.getItem(RECOVERY_KEY)}catch{}}
function saveSyncState(next){localStorage.setItem(SYNC_KEY,JSON.stringify(next));syncState=next}
function syncMark(code,revision,base,updated){saveSyncState({code,revision,base,updated});syncConflictState=null;syncMessage('Ultima sincronizzazione: '+new Date(updated||Date.now()).toLocaleString('it-IT'));syncRender()}
function protectLocal(){localStorage.setItem(RECOVERY_KEY,JSON.stringify(backupPayload()));syncRender()}
function applyCloud(payload){if(!validBackup(payload))throw Error('Dati cloud non validi.');const old=data;data=migrate(payload);if(!persist()){data=old;throw Error('Salvataggio locale non riuscito.')}lastCycle=null;$('cycleResult').innerHTML='';renderAll()}
async function syncApi(code,method='GET',body,path='/api/sync'){
 const res=await fetch(path,{method,headers:{Authorization:'Bearer '+code,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',signal:AbortSignal.timeout(15000)});
 let json;try{json=await res.json()}catch{throw Error('Servizio di sincronizzazione non ancora disponibile.')}
 if(res.status===409&&json.payload)return {conflict:true,...json};
 if(!res.ok)throw Error(json.error||'Sincronizzazione non riuscita.');
 return json;
}
function syncRemoteValid(remote){if(!Number.isSafeInteger(remote.revision)||remote.revision<1||!validBackup(remote.payload))throw Error('Dati cloud non validi.')}
function setSyncConflict(remote){syncRemoteValid(remote);syncConflictState=remote;syncMessage('Modifiche su più dispositivi: scegli quale copia mantenere. Nessun dato è stato sovrascritto.');syncRender()}
function scheduleSync(){if(!syncState||syncConflictState)return;clearTimeout(syncTimer);syncMessage('Modifiche in attesa di sincronizzazione…');syncTimer=setTimeout(()=>runSync(),350)}
async function runSync(force=false){
 if(!syncState||syncBusy||syncConflictState||$('betDialog').open)return;
 if(!navigator.onLine){syncMessage('Offline: le modifiche sono salvate sul dispositivo.');return}
 syncBusy=true;syncRender();const state=syncState;
 try{
  const remote=await syncApi(state.code);syncRemoteValid(remote);
  if($('betDialog').open)return;
  const local=syncSnapshot(),remoteSnapshot=JSON.stringify(remote.payload);
  if(local===remoteSnapshot){syncMark(state.code,remote.revision,local,remote.updated);return}
  const dirty=local!==state.base;
  if(!dirty){if(remote.revision!==state.revision){applyCloud(remote.payload)}syncMark(state.code,remote.revision,syncSnapshot(),remote.updated);return}
  if(remote.revision!==state.revision&&remoteSnapshot!==state.base){setSyncConflict(remote);return}
  const sent=local;const result=await syncApi(state.code,'PUT',{revision:remote.revision,payload:JSON.parse(sent)});
  if(result.conflict){setSyncConflict(result);return}
  syncMark(state.code,result.revision,sent,result.updated);
 }catch(e){syncMessage('Non sincronizzato: '+(e.message||'Riprova quando torna Internet.'))}
 finally{syncBusy=false;syncRender();if(syncState&&!syncConflictState&&syncSnapshot()!==syncState.base&&navigator.onLine&&syncState.revision!==state.revision)scheduleSync()}
}
$('syncCreate').onclick=async()=>{
 if(syncBusy||syncState)return;
 syncBusy=true;syncRender();syncMessage('Creazione codice…');
 try{const code=makeSyncCode(),snapshot=syncSnapshot(),result=await syncApi(code,'POST',{payload:JSON.parse(snapshot)},'/api/sync/create');syncMark(code,result.revision,snapshot,result.updated);notify('Codice creato');}
 catch(e){syncMessage(e.message||'Creazione non riuscita.')}
 finally{syncBusy=false;syncRender();if(syncState&&syncSnapshot()!==syncState.base)scheduleSync()}
};
$('syncJoin').onclick=async()=>{
 if(syncBusy||syncState)return;const code=normalizeCode($('syncJoinCode').value);
 if(!/^[a-f0-9]{32}$/.test(code)){syncMessage('Inserisci il codice completo.');return}
 syncBusy=true;syncRender();syncMessage('Collegamento…');
 try{const remote=await syncApi(code);syncRemoteValid(remote);
 if((data.bets.length||data.cycles.length)&&syncSnapshot()!==JSON.stringify(remote.payload)){if(!confirm('Questo dispositivo contiene già dati. Vuoi usare quelli del cloud? Una copia dei dati attuali verrà conservata per l’esportazione.')){syncMessage('Collegamento annullato.');return}protectLocal()}
 applyCloud(remote.payload);syncMark(code,remote.revision,syncSnapshot(),remote.updated);$('syncJoinCode').value='';notify('Dispositivo collegato');
 }catch(e){syncMessage(e.message||'Collegamento non riuscito.')}
 finally{syncBusy=false;syncRender()}
};
$('syncCopy').onclick=async()=>{if(!syncState)return;try{await navigator.clipboard.writeText(formatCode(syncState.code));notify('Codice copiato')}catch{$('syncCode').select();notify('Seleziona e copia il codice')}};
$('syncNow').onclick=()=>runSync(true);
$('syncDisconnect').onclick=()=>{if(syncBusy||!syncState)return;if(!confirm('Scollegare questo dispositivo? I dati locali e il backup online restano disponibili. Conserva il codice per ricollegarti.'))return;localStorage.removeItem(SYNC_KEY);syncState=null;syncConflictState=null;clearTimeout(syncTimer);syncMessage('Dispositivo scollegato.');syncRender()};
$('syncUseCloud').onclick=async()=>{if(syncBusy||!syncState||!syncConflictState)return;if(!confirm('Usare la copia cloud? Conserverò una copia esportabile dei dati attuali.'))return;syncBusy=true;syncRender();try{const remote=await syncApi(syncState.code);syncRemoteValid(remote);protectLocal();applyCloud(remote.payload);syncMark(syncState.code,remote.revision,syncSnapshot(),remote.updated)}catch(e){syncMessage(e.message)}finally{syncBusy=false;syncRender()}};
$('syncUseLocal').onclick=async()=>{if(syncBusy||!syncState||!syncConflictState)return;if(!confirm('Sostituire la copia cloud con i dati di questo dispositivo? I dispositivi collegati riceveranno questa copia.'))return;syncBusy=true;syncRender();try{const revision=syncConflictState.revision,sent=syncSnapshot(),result=await syncApi(syncState.code,'PUT',{revision,payload:JSON.parse(sent)});if(result.conflict){setSyncConflict(result);return}syncMark(syncState.code,result.revision,sent,result.updated)}catch(e){syncMessage(e.message)}finally{syncBusy=false;syncRender();if(syncState&&!syncConflictState&&syncSnapshot()!==syncState.base)scheduleSync()}};
$('syncRecovery').onclick=()=>{const raw=localStorage.getItem(RECOVERY_KEY);if(!raw)return;const url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='betlog-copia-precedente-'+dateLocal()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
syncRender();if(syncState){syncMessage('Collegato · verifica sincronizzazione…');runSync()}
window.addEventListener('online',()=>runSync());window.addEventListener('focus',()=>runSync());document.addEventListener('visibilitychange',()=>{if(!document.hidden)runSync()});$('betDialog').addEventListener('close',()=>{if(syncState)runSync()});setInterval(()=>{if(!document.hidden)runSync()},30000);
