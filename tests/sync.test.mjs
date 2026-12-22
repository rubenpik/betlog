import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import worker from '../backend/worker.js';
const db=new DatabaseSync(':memory:');
const env={DB:{prepare(q){const stmt=db.prepare(q);let params=[];return {bind(...p){params=p;return this},async run(){return {meta:stmt.run(...params)}},async first(){return stmt.get(...params)}}}},ASSETS:{fetch(){return new Response('asset')}}};
const fetcher=async(path,opt={})=>worker.fetch(new Request('https://betlog.example'+path,opt),env);
const source=readFileSync(new URL('../dist/sync.js',import.meta.url),'utf8');
function device(initial){
 const els=new Map(),storage=new Map();const get=id=>{if(!els.has(id))els.set(id,{hidden:false,value:'',textContent:'',open:false,addEventListener(){},select(){}});return els.get(id)};
 const c=vm.createContext({$:get, data:{bets:initial,cycles:[]}, crypto, AbortSignal, fetch:fetcher, navigator:{onLine:true,clipboard:{writeText:async()=>{}}}, window:{addEventListener(){}}, document:{hidden:false,addEventListener(){}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},migrate:p=>({bets:p.bets,cycles:p.cycles}),persist:()=>true,renderAll(){},notify(){},backupPayload:()=>({version:1,...c.data}),validBackup:p=>p?.version===1&&Array.isArray(p.bets)&&Array.isArray(p.cycles),confirm:()=>true,lastCycle:null,setTimeout:()=>0,clearTimeout(){},setInterval(){}});
 vm.runInContext(source,c);return {c,get,storage,execute:s=>vm.runInContext(s,c)};
}
const a=device([{id:'first'}]),b=device([]);
await a.get('syncCreate').onclick();assert.match(a.get('syncCode').value,/^[A-F0-9-]+$/);assert.equal(a.get('syncConnected').hidden,false);
b.get('syncJoinCode').value=a.get('syncCode').value;await b.get('syncJoin').onclick();assert.equal(b.c.data.bets[0].id,'first');
a.c.data.bets.push({id:'second'});await a.execute('runSync()');await b.execute('runSync()');assert.equal(b.c.data.bets.length,2);
a.c.data.bets.push({id:'third'});b.c.data.bets.push({id:'fourth'});await a.execute('runSync()');await b.execute('runSync()');assert.equal(b.get('syncConflict').hidden,false);assert.equal(b.c.data.bets.at(-1).id,'fourth');await b.get('syncUseCloud').onclick();assert.equal(b.c.data.bets.at(-1).id,'third');assert.match(b.storage.get('betlog-sync-recovery-v1'),/fourth/);
const invalid=await fetcher('/api/sync',{headers:{Authorization:'Bearer '+'0'.repeat(32)}});assert.equal(invalid.status,404);
console.log('PASS: create, join, upload, download, conflict preservation, invalid code');
