'use strict';
const $=id=>document.getElementById(id);
const money=n=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'}).format(n);
const fmt=(n,d=2)=>Number(n).toLocaleString('it-IT',{minimumFractionDigits:d,maximumFractionDigits:d});
const pct=n=>fmt(n,1)+'%';
const dateLocal=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const dateDisplay=d=>d.split('-').reverse().join('/');
const validEventTime=t=>typeof t==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t);
const compareEventTime=(a,b,direction=1)=>{const at=validEventTime(a.time)?a.time:null,bt=validEventTime(b.time)?b.time:null;if(at===null||bt===null)return at===bt?0:at===null?1:-1;return direction*at.localeCompare(bt)};
const journalOrder=(a,b)=>{const ap=a.status==='pending',bp=b.status==='pending';if(ap!==bp)return ap?-1:1;const direction=ap?1:-1;return direction*a.date.localeCompare(b.date)||compareEventTime(a,b,direction)||direction*(a.created-b.created)};
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const round=n=>Math.round((n+Number.EPSILON)*100)/100;
const up=n=>Math.ceil(n*100-1e-8)/100;
const id=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const statusNames={pending:'In attesa',win:'Vinta',loss:'Persa',void:'Rimborsata'};
const sports=['Calcio','Tennis','Tennis tavolo','Basket','Baseball','Hockey','Altro'];
const sportEmoji={Calcio:'⚽',Tennis:'🎾','Tennis tavolo':'🏓',Basket:'🏀',Baseball:'⚾',Hockey:'🏒',Altro:'🏅'};
const sportLabel=s=>(sportEmoji[s]||'🏅')+' '+s;
const statusSymbol={pending:'◷',win:'✓',loss:'✕',void:'↺'};
const markets=['Doppia chance','Esito finale','Over/Under','Gol/No goal','Risultato esatto','Multipla','Altro'];
// ISO 3166-1 alpha-2, plus football home nations and international competitions.
const countryCodes='AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW XK GB-ENG GB-SCT GB-WLS GB-NIR INT'.split(' ');
const countrySet=new Set(countryCodes);
const footballNames={'GB-ENG':'Inghilterra','GB-SCT':'Scozia','GB-WLS':'Galles','GB-NIR':'Irlanda del Nord',INT:'Internazionale',XK:'Kosovo',GB:'Regno Unito',KR:'Corea del Sud',KP:'Corea del Nord',CI:'Costa d’Avorio',CD:'RD del Congo',CG:'Repubblica del Congo',CZ:'Repubblica Ceca',TW:'Taiwan',SZ:'Eswatini',MK:'Macedonia del Nord',CV:'Capo Verde',US:'Stati Uniti'};
let countryDisplay;try{countryDisplay=new Intl.DisplayNames(['it'],{type:'region'})}catch{}
function countryName(code){if(!countrySet.has(code))return '';return footballNames[code]||countryDisplay?.of(code)||code}
function countryFlag(code){if(code==='INT')return '🌐';if(code.startsWith('GB-')){const t=code.replace('-','').toLowerCase();return String.fromCodePoint(0x1f3f4,...Array.from(t,c=>0xe0000+c.charCodeAt(0)),0xe007f)}return countrySet.has(code)?String.fromCodePoint(...Array.from(code,c=>127397+c.charCodeAt(0))):''}
function countryText(code){return countrySet.has(code)?countryFlag(code)+' '+countryName(code):''}
const normalizeCountry=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,' ');
const countryAliases={US:'usa stati uniti america',GB:'gran bretagna uk','GB-ENG':'england inghilterra',KR:'sud corea south korea',KP:'nord corea north korea',CI:'ivory coast costa avorio',CD:'congo kinshasa repubblica democratica congo',CG:'congo brazzaville',SZ:'swaziland',CV:'cape verde',TZ:'tanzania',INT:'internazionale coppe mondiali nazionali'};
const countryList=countryCodes.map(code=>({code,name:countryName(code),flag:countryFlag(code)})).sort((a,b)=>a.name.localeCompare(b.name,'it'));
function setBetCountry(code){const valid=countrySet.has(code)?code:'';$('bCountry').value=valid;$('bCountryLabel').textContent=valid?countryText(valid):'Seleziona';$('bCountryButton').setAttribute('aria-label',valid?'Paese: '+countryName(valid):'Seleziona paese')}
function updateCountryField(){const football=$('bSport').value==='Calcio';$('countryField').hidden=!football;$('sportCountryRow').classList.toggle('football',football)}
function renderCountryOptions(){const query=normalizeCountry($('countrySearch').value.trim()),selected=$('bCountry').value,match=countryList.filter(c=>!query||normalizeCountry(c.name+' '+c.code+' '+(countryAliases[c.code]||'')).includes(query));const clear='<button type="button" class="country-option" data-country="" aria-pressed="'+(!selected)+'"><span class="country-flag">—</span><span class="country-name">Non specificato</span>'+(!selected?'<span class="country-check">✓</span>':'')+'</button>';const recent=[...new Set(sorted(data.bets).reverse().filter(b=>b.sport==='Calcio'&&countrySet.has(b.country)).map(b=>b.country))].slice(0,6);const display=query?match:[...recent.map(code=>countryList.find(c=>c.code===code)),...match.filter(c=>!recent.includes(c.code))];$('countryOptions').innerHTML=(!query?clear:'')+display.map(c=>'<button type="button" class="country-option" data-country="'+c.code+'" aria-pressed="'+(selected===c.code)+'"><span class="country-flag" aria-hidden="true">'+c.flag+'</span><span class="country-name">'+esc(c.name)+'</span>'+(selected===c.code?'<span class="country-check">✓</span>':'')+'</button>').join('')+(display.length?'':'<p class="empty">Nessun paese trovato.</p>')}
const legacySports=[...sports,'Multipla'];
function marketCategory(value){const raw=String(value||'').trim();if(markets.includes(raw))return raw;const t=raw.toLowerCase();if(/multipla|accumulatore/.test(t))return 'Multipla';if(/doppia|double chance|(^|\s)(1x|x2|12)(\s|$)/.test(t))return 'Doppia chance';if(/over|under|totale gol|^o\s?\d|^u\s?\d/.test(t))return 'Over/Under';if(/no.?gol|no.?goal|btts|^gol\s*\/|^goal$|^gol$/.test(t))return 'Gol/No goal';if(/1x2|esito finale|vincente incontro|moneyline|^[12x]$/.test(t))return 'Esito finale';if(/risultato esatto/.test(t))return 'Risultato esatto';return 'Altro'}
function cycleName(odds){return 'Simulazione a quota '+fmt(odds)}
function migrate(d){return {bets:d.bets.map(b=>{const market=b.sport==='Multipla'?'Multipla':marketCategory(b.market);const oldDetail=b.marketDetail||'';const oldMarket=String(b.market||'');const detail=oldMarket&&market!==oldMarket&&!markets.includes(oldMarket)&&market==='Altro'?[oldMarket,oldDetail].filter(Boolean).join(' · '):oldDetail||(!markets.includes(oldMarket)&&oldMarket!==market?oldMarket:'');return {...b,sport:b.sport==='Multipla'?'Altro':b.sport,market,marketDetail:detail}}),cycles:d.cycles.map(c=>({id:c.id,name:cycleName(c.odds),method:c.method==='fixed'?'fixed':'martingale',odds:c.odds,stake:c.stake}))}}
const decimal=s=>Number(String(s).replace(',','.'));
const oddsText=n=>Number(n).toFixed(2).replace('.',',');
function changeOdds(field,delta,min,max){const el=$(field),parsed=decimal(el.value||el.dataset.previous||'2'),cents=Number.isFinite(parsed)&&parsed>=1.01?Math.round(parsed*100):200;if(delta<0&&cents<min)return;el.value=oddsText(Math.max(min,Math.min(max,cents+delta))/100);el.dataset.previous=el.value}
$('bOddsMinus').onclick=()=>changeOdds('bOdds',-1,101,100000000);
$('bOddsPlus').onclick=()=>changeOdds('bOdds',1,101,100000000);
$('cOddsMinus').onclick=()=>changeOdds('cOdds',-10,110,100000);
$('cOddsPlus').onclick=()=>changeOdds('cOdds',10,110,100000);
const stakeText=n=>Number(n).toFixed(2).replace(/\.00$/,'').replace(/(\.\d)0$/,'$1').replace('.',',');
function stakeCents(){const el=$('bStake'),v=decimal(el.value||el.dataset.previous||'5');return Number.isFinite(v)&&v>0?Math.min(100000000,Math.round(v*100)):500}
function stakeNext(cents,direction){
 if(direction>0)return cents<1000?Math.min(1000,cents+100):Math.min(100000000,cents+500);
 if(cents>1000)return Math.max(1000,cents-500);
 return cents<=100?cents:Math.max(100,cents-100);
}
function adjustStake(direction){const el=$('bStake'),cents=stakeCents(),next=stakeNext(cents,direction);if(next===cents)return;el.value=stakeText(next/100);el.dataset.previous=el.value;updateStakeButtons()}
function updateStakeButtons(){const cents=stakeCents();for(const [id,direction,label] of [['bStakeMinus',-1,'Diminuisci'],['bStakePlus',1,'Aumenta']]){const btn=$(id),next=stakeNext(cents,direction);btn.disabled=next===cents;btn.setAttribute('aria-label',label+' importo di '+stakeText(Math.abs(next-cents)/100)+' euro')}}
$('bStakeMinus').onclick=()=>adjustStake(-1);
$('bStakePlus').onclick=()=>adjustStake(1);
function editableNumber(field,min){const el=$(field);el.onfocus=()=>{el.dataset.previous=el.value;el.value=''};el.onblur=()=>{if(!el.value.trim())el.value=el.dataset.previous||'';const v=decimal(el.value);if(Number.isFinite(v)&&v>=min&&v<=1000000)el.value=field==='bStake'?stakeText(v):oddsText(v);el.dataset.previous=el.value;if(field==='bStake')updateStakeButtons()};}
editableNumber('bOdds',1.01);editableNumber('bStake',.01);
$('bStake').oninput=updateStakeButtons;
$('todayBtn').onclick=()=>$('bDate').value=dateLocal();
$('clearTimeBtn').onclick=()=>$('bTime').value='';


let data={bets:[],cycles:[]};
try{const stored=JSON.parse(localStorage.getItem('betlog-v1'));if(stored&&Array.isArray(stored.bets)&&Array.isArray(stored.cycles))data=migrate(stored)}catch(e){}
let editing=null,lastCycle=null,timer;
function notify(msg){$('toast').textContent=msg;$('toast').style.display='block';clearTimeout(timer);timer=setTimeout(()=>$('toast').style.display='none',2600)}
function persist(){try{localStorage.setItem('betlog-v1',JSON.stringify(data));return true}catch(e){notify('Salvataggio non riuscito: esporta un backup.');return false}}
function save(msg){const ok=persist();renderAll();if(ok&&msg)notify(msg);if(ok&&typeof scheduleSync==='function')scheduleSync()}
function show(tab){document.querySelectorAll('.section').forEach(e=>e.classList.toggle('active',e.id===tab));document.querySelectorAll('[data-tab]').forEach(e=>e.classList.toggle('active',e.dataset.tab===tab));$('fab').hidden=tab==='settings';window.scrollTo(0,0)}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>show(b.dataset.tab));
function placementState(b){return b.status!=='pending'||b.placed===true?'placed':b.placed===false?'planned':'unknown'}
function matchesJournalStatus(b,f){return f==='all'||(['placed','planned','unknown'].includes(f)?b.status==='pending'&&placementState(b)===f:b.status===f)}
function placementHeader(b){const state=placementState(b),on=state==='placed',label=on?'✓ PIAZZATA · IN ATTESA':state==='unknown'?'◷ DA VERIFICARE':'◷ PROGRAMMATA';return '<div class="entry-status-strip placement-strip"><span class="placement-label'+(on?' placed':'')+'">'+label+'</span><button type="button" class="placement-toggle'+(on?' on':'')+'" role="switch" aria-checked="'+on+'" aria-label="Scommessa piazzata: '+esc(b.name)+'" data-act="placement" data-id="'+esc(b.id)+'"><span aria-hidden="true"></span></button></div>'}
function updatePlacementField(){const pending=$('bStatus').value==='pending';$('bPlacementField').hidden=!pending;$('bOutcomeRow').classList.toggle('has-placement',pending)}
function togglePlacement(key){const b=data.bets.find(x=>x.id===key);if(!b||b.status!=='pending')return;b.placed=b.placed!==true;save(b.placed?'Segnata come piazzata':'Segnata come programmata')}
function openBet(b=null){editing=b?.id||null;$('modalTitle').textContent=b?'Modifica scommessa':'Nuova scommessa';$('bName').value=b?.name||'';$('bDate').value=b?.date||dateLocal();$('bTime').value=validEventTime(b?.time)?b.time:'';$('bSport').value=b?.sport||'Calcio';setBetCountry(b?.sport==='Calcio'?b.country:'');updateCountryField();$('bMarket').value=b?.market||'Doppia chance';$('bOdds').value=oddsText(b?.odds??2);$('bOdds').dataset.previous=$('bOdds').value;$('bStake').value=stakeText(b?.stake??5);$('bStake').dataset.previous=$('bStake').value;updateStakeButtons();$('bStatus').value=b?.status||'pending';$('bPlacement').value=b?placementState(b):'planned';updatePlacementField();$('betDialog').showModal()}
$('bStatus').onchange=updatePlacementField;
$('betForm').onsubmit=e=>{e.preventDefault();const b={id:editing||id(),name:$('bName').value.trim(),date:$('bDate').value,sport:$('bSport').value,market:$('bMarket').value,marketDetail:editing?(data.bets.find(x=>x.id===editing)?.marketDetail||''):'',odds:decimal($('bOdds').value),stake:decimal($('bStake').value),status:$('bStatus').value,created:Date.now()};const placement=$('bPlacement').value;if(b.status!=='pending'||placement==='placed')b.placed=true;else if(placement==='planned')b.placed=false;const eventTime=$('bTime').value;if(eventTime&&!validEventTime(eventTime))return notify('Inserisci un orario valido.');if(eventTime)b.time=eventTime;if(b.sport==='Calcio'&&countrySet.has($('bCountry').value))b.country=$('bCountry').value;if(!b.name)return notify('Inserisci il nome dell’evento');if(!num(b.odds,1.01,1000000)||!num(b.stake,.01,1000000))return notify('Inserisci una quota almeno 1,01 e un importo valido.');if(editing){const i=data.bets.findIndex(x=>x.id===editing);if(i<0){notify('La scommessa non è più presente.');$('betDialog').close();return}b.created=data.bets[i].created;data.bets[i]=b}else data.bets.push(b);$('betDialog').close();save('Scommessa salvata')};
function profit(b){return b.status==='win'?round(b.stake*(b.odds-1)):b.status==='loss'?-b.stake:0}
const sorted=bs=>[...bs].sort((a,b)=>a.date.localeCompare(b.date)||a.created-b.created);
function selectBets(){let bs=data.bets;const per=$('period').value;const sport=$('sportFilter').value;let min='';const now=new Date();if(per==='today')min=dateLocal(now);else if(per==='month')min=dateLocal(new Date(now.getFullYear(),now.getMonth(),1));else if(per!=='all'){now.setDate(now.getDate()-Number(per)+1);min=dateLocal(now)}return bs.filter(b=>(!min||(b.date>=min&&b.date<=dateLocal()))&&(sport==='all'||b.sport===sport))}
const stat=(label,value,cls='')=>'<div class="stat"><label>'+label+'</label><strong class="'+cls+'">'+value+'</strong></div>';
const cls=n=>n>0?'positive':n<0?'negative':'';
function analytics(bs){const settled=bs.filter(b=>['win','loss'].includes(b.status)),wins=settled.filter(b=>b.status==='win'),losses=settled.filter(b=>b.status==='loss'),pending=bs.filter(b=>b.status==='pending'),voids=bs.filter(b=>b.status==='void');const sum=(arr,key)=>arr.reduce((s,b)=>s+b[key],0),p=round(settled.reduce((s,b)=>s+profit(b),0)),turnover=sum(settled,'stake'),avg=arr=>arr.length?sum(arr,'odds')/arr.length:null;let w=0,l=0,mw=0,ml=0,cum=0,peak=0,dd=0;for(const b of sorted(settled)){if(b.status==='win'){w++;l=0}else{l++;w=0}mw=Math.max(mw,w);ml=Math.max(ml,l);cum=round(cum+profit(b));peak=Math.max(peak,cum);dd=Math.max(dd,peak-cum)}const days=new Set(settled.map(b=>b.date)).size;return {settled,wins,losses,pending,voids,p,turnover,avg,days,mw,ml,dd,sum}}
function chart(bs){if(!bs.length)return '<div class="empty">Il grafico comparirà dopo il primo esito.</div>';const daily={};for(const b of sorted(bs))daily[b.date]=(daily[b.date]||0)+profit(b);let v=0;const points=[0,...Object.values(daily).map(x=>v=round(v+x))],lo=Math.min(...points,0),hi=Math.max(...points,0),range=hi-lo||1;const coords=points.map((y,i)=>[12+i/(points.length-1)*576,124-(y-lo)/range*108]);const base=124-(0-lo)/range*108;return '<svg class="chart" viewBox="0 0 600 145" preserveAspectRatio="none" role="img" aria-label="Grafico profitto cumulativo"><line x1="12" x2="588" y1="'+base+'" y2="'+base+'" stroke="#748696" stroke-dasharray="4 4"/><polyline points="'+coords.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="var(--accent)" stroke-width="2.6" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/></svg><div class="row mini"><span>'+dateDisplay(Object.keys(daily)[0])+'</span><span>'+dateDisplay(Object.keys(daily).at(-1))+'</span></div>'}
let reportMode='month',reportOffset=0,calendarMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1,12);
function dateShift(d,n){const next=new Date(d);next.setDate(next.getDate()+n);return next}
function monthStart(d,n=0){return new Date(d.getFullYear(),d.getMonth()+n,1,12)}
function weekStart(d){const t=new Date(d.getFullYear(),d.getMonth(),d.getDate(),12);return dateShift(t,-((t.getDay()+6)%7))}
function periodBounds(mode,offset,now=new Date()){
 const start=mode==='week'?dateShift(weekStart(now),-7*offset):monthStart(now,-offset);
 const end=mode==='week'?dateShift(start,6):dateShift(monthStart(start,1),-1);
 return {start:dateLocal(start),end:dateLocal(end),label:mode==='week'?dateDisplay(dateLocal(start)).slice(0,5)+' – '+dateDisplay(dateLocal(end)).slice(0,5)+' · '+end.getFullYear():start.toLocaleDateString('it-IT',{month:'long',year:'numeric'})};
}
function signedMoney(value){return (value>0?'+':'')+money(value)}
function historicalSportBets(){const sport=$('sportFilter').value;return data.bets.filter(b=>sport==='all'||b.sport===sport)}
function reportHTML(bs){
 const rows=Array.from({length:4},(_,i)=>periodBounds(reportMode,reportOffset+i));
 const hasOlder=bs.some(b=>b.date<rows.at(-1).start);
 const content=rows.map(({start,end,label})=>{const group=bs.filter(b=>b.date>=start&&b.date<=end),a=analytics(group);return '<button type="button" class="report-row" data-start="'+start+'" data-end="'+end+'" '+(group.length?'':'disabled')+'><span><strong style="text-transform:capitalize">'+esc(label)+'</strong><span class="mini">'+a.settled.length+' concluse'+(a.pending.length?' · '+a.pending.length+' in attesa':'')+'</span></span><span class="report-value"><strong class="'+cls(a.p)+'">'+(a.settled.length?signedMoney(a.p):(group.length?'—':'0 €'))+'</strong><span class="mini">'+(a.turnover?'ROI '+pct(a.p/a.turnover*100):'—')+'</span></span></button>'}).join('');
 return '<h2 class="insights-heading">Rendimento per periodo</h2><div class="insights-tabs" role="group" aria-label="Tipo di periodo"><button type="button" data-report-mode="week" aria-pressed="'+(reportMode==='week')+'" class="'+(reportMode==='week'?'active':'')+'">Settimanale</button><button type="button" data-report-mode="month" aria-pressed="'+(reportMode==='month')+'" class="'+(reportMode==='month'?'active':'')+'">Mensile</button></div>'+content+'<div class="report-pager"><button type="button" class="btn secondary small" data-report-page="older" '+(hasOlder?'':'disabled')+'>‹ Precedenti</button><button type="button" class="btn secondary small" data-report-page="newer" '+(reportOffset?'':'disabled')+'>Recenti ›</button></div>';
}
function calendarAmount(value){return (value>0?'+':'')+new Intl.NumberFormat('it-IT',{useGrouping:false,maximumFractionDigits:2}).format(value)}
function calendarHTML(bs){
 const first=monthStart(calendarMonth),end=dateShift(monthStart(first,1),-1),startKey=dateLocal(first),endKey=dateLocal(end);
 const dayMap=new Map();for(const b of bs){if(b.date>=startKey&&b.date<=endKey){let m=dayMap.get(b.date);if(!m){m=[];dayMap.set(b.date,m)}m.push(b)}}
 const a=analytics(bs.filter(b=>b.date>=startKey&&b.date<=endKey)),offset=(first.getDay()+6)%7,today=dateLocal();
 let cells=['L','M','M','G','V','S','D'].map(d=>'<span class="calendar-weekday">'+d+'</span>').join('')+'<span aria-hidden="true"></span>'.repeat(offset);
 for(let i=1;i<=end.getDate();i++){const key=dateLocal(new Date(first.getFullYear(),first.getMonth(),i,12)),group=dayMap.get(key)||[],settled=group.filter(b=>b.status==='win'||b.status==='loss'),pending=group.filter(b=>b.status==='pending').length,result=round(settled.reduce((s,b)=>s+profit(b),0));const value=settled.length?calendarAmount(result):group.length?(pending?'—':'0'):'';
 const type=result>0?' gain-day':result<0?' loss-day':'';
 const description=dateDisplay(key)+(group.length?' · '+group.length+' scommesse · '+(settled.length?'netto '+signedMoney(result):'nessun esito definitivo')+(pending?' · '+pending+' in attesa':''):' · nessuna scommessa');
 cells+='<button type="button" class="calendar-day'+type+(key===today?' today-day':'')+'" data-start="'+key+'" data-end="'+key+'" aria-label="'+esc(description)+'" '+(group.length?'':'disabled')+'><span class="day-num">'+i+'</span>'+(value?'<span class="day-value" style="--day-fit:'+Math.round(150/Math.max(1,value.length))+'cqw">'+esc(value)+'</span>':'')+(pending?'<span class="pending-day">◷ '+pending+'</span>':'')+'</button>';
 }
 return '<h2 class="insights-heading">Calendario risultati</h2><div class="calendar-heading"><button type="button" class="btn secondary" data-calendar="-1" aria-label="Mese precedente">‹</button><strong>'+esc(first.toLocaleDateString('it-IT',{month:'long',year:'numeric'}))+'</strong><button type="button" class="btn secondary" data-calendar="1" aria-label="Mese successivo">›</button></div><div class="row" style="margin-bottom:10px"><span class="mini">'+a.settled.length+' concluse</span><strong class="'+cls(a.p)+'">'+signedMoney(a.p)+'</strong></div><p class="mini calendar-units">Importi giornalieri in euro (€)</p><div class="calendar-grid">'+cells+'</div><div class="calendar-legend"><span><i class="calendar-key" style="background:#00624f"></i>Utile</span><span><i class="calendar-key" style="background:#ff626b"></i>Perdita</span><span>◷ In attesa</span></div><p class="mini" style="margin:10px 0 0">Tocca un giorno per vedere le scommesse.</p>';
}
function renderInsights(){const bs=historicalSportBets();$('periodSummary').innerHTML=reportHTML(bs);$('calendarSummary').innerHTML=calendarHTML(bs)}
const advancedFilterIds=['filterFrom','filterTo','filterSport','filterMarket','filterOddsMin','filterOddsMax','filterStakeMin','filterStakeMax'];
function openJournalPeriod(start,end){clearJournalFilters(false);$('filterFrom').value=start;$('filterTo').value=end;$('filterSport').value=$('sportFilter').value;renderEntries();show('journal')}
function clearJournalFilters(render=true){$('statusFilter').value='all';$('search').value='';for(const id of advancedFilterIds)$(id).value=id==='filterSport'||id==='filterMarket'?'all':'';if(render)renderEntries()}
function readBound(id){const raw=$(id).value.trim(),n=decimal(raw);return raw&&Number.isFinite(n)&&n>=0?n:null}
function selectJournalBets(){
 const f=$('statusFilter').value,q=$('search').value.toLowerCase().trim(),from=$('filterFrom').value,to=$('filterTo').value,sport=$('filterSport').value,market=$('filterMarket').value,omin=readBound('filterOddsMin'),omax=readBound('filterOddsMax'),smin=readBound('filterStakeMin'),smax=readBound('filterStakeMax');
 const matches=data.bets.filter(b=>matchesJournalStatus(b,f)&&[b.name,b.sport,b.market,b.marketDetail,b.sport==='Calcio'?countryText(b.country):''].join(' ').toLowerCase().includes(q)&&(!from||b.date>=from)&&(!to||b.date<=to)&&(sport==='all'||sport===b.sport)&&(market==='all'||market===b.market)&&(omin===null||b.odds>=omin)&&(omax===null||b.odds<=omax)&&(smin===null||b.stake>=smin)&&(smax===null||b.stake<=smax));
 return matches.sort(journalOrder);
}
function updateJournalFilterStatus(bs){const count=advancedFilterIds.filter(id=>$(id).value&&$(id).value!=='all').length,from=$('filterFrom').value,to=$('filterTo').value;const dates=from&&from===to?' · '+dateDisplay(from):from||to?' · '+(from?dateDisplay(from):'inizio')+' – '+(to?dateDisplay(to):'oggi'):'';$('filterCount').textContent=count?count+' attivi':'';$('journalCount').textContent=bs.length+' scommess'+(bs.length===1?'a':'e')+dates;$('clearFilters').hidden=!(count||$('statusFilter').value!=='all'||$('search').value)}
const summaryIcons={performance:'<path d="M3 3v18h18M7 15l4-4 4 3 6-7M17 7h4v4"/>',bets:'<path d="M9 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M9 3h6v4H9zM8 12h8M8 16h8"/>',odds:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',money:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 9V5a2 2 0 0 1 2-2h13M21 11h-5a2 2 0 0 0 0 4h5"/>',risk:'<path d="M2 12h4l3-7 6 14 3-7h4"/>'};
function summaryIcon(type){return '<svg class="summary-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+summaryIcons[type]+'</svg>'}
function summaryMetric(label,value,color=''){return '<div class="summary-metric"><span class="summary-label">'+esc(label)+'</span><strong class="'+color+'">'+esc(value)+'</strong></div>'}
function summaryInline(label,value,color=''){return '<div class="summary-inline"><span class="summary-label">'+esc(label)+'</span><strong class="'+color+'">'+esc(value)+'</strong></div>'}
function summaryStatus(status,label,value){return '<div class="summary-status '+status+'"><span class="summary-status-label"><span aria-hidden="true">'+statusSymbol[status]+'</span> '+esc(label)+'</span><strong>'+esc(value)+'</strong></div>'}
function summaryPanel(type,title,body,extra=''){return '<section class="summary-panel"><h2 class="summary-heading">'+summaryIcon(type)+'<span>'+esc(title)+'</span>'+extra+'</h2>'+body+'</section>'}
function summaryStats(bs,a,rate,elapsed){
 const {settled,wins,losses,pending,voids,p,turnover,avg,days,mw,ml,dd,sum}=a;
 const placedPending=pending.filter(b=>placementState(b)==='placed'),planned=pending.filter(b=>placementState(b)==='planned'),unknown=pending.filter(b=>placementState(b)==='unknown'),played=bs.filter(b=>placementState(b)==='placed');
 const dash='—',odd=x=>x===null?dash:fmt(x),grid=(html,three=false)=>'<div class="summary-grid'+(three?' summary-three':'')+'">'+html+'</div>';
 return '<div class="summary-panels">'+
 summaryPanel('performance','Rendimento',grid(summaryMetric('Percentuale vincite',settled.length?pct(rate):dash)+summaryMetric('Profitto / giorno',days?money(p/elapsed):dash,cls(p)))+summaryInline('Media per giorno attivo',days?money(p/days):dash,cls(p)))+
 summaryPanel('bets','Scommesse',grid(summaryStatus('win','Vinte',wins.length)+summaryStatus('loss','Perse',losses.length)+summaryStatus('pending','Piazzate in attesa',placedPending.length))+summaryInline('Programmate',planned.length)+(unknown.length?summaryInline('Da verificare',unknown.length):''),'<strong class="summary-total" aria-label="Totale registrate: '+bs.length+'">'+bs.length+'</strong>')+
 summaryPanel('odds','Quote medie',grid(summaryMetric('Giocata',odd(avg(played)))+summaryMetric('✓ Vincente',odd(avg(wins)),'positive')+summaryMetric('× Perdente',odd(avg(losses)),'negative'),true))+
 summaryPanel('money','Importi', '<div class="summary-main">'+summaryMetric('Puntato concluso',money(turnover))+'</div>'+grid(summaryMetric('Piazzato in attesa',money(sum(placedPending,'stake')),'summary-pending')+summaryMetric('Puntata media',played.length?money(sum(played,'stake')/played.length):dash)))+
 summaryPanel('risk','Serie e rischio',grid(summaryMetric('✓ Serie max vincente',mw,'positive')+summaryMetric('× Serie max perdente',ml,'negative'))+summaryInline('Calo massimo dal picco',money(dd),'negative'))+
 '</div>';
}
function renderDash(){const bs=selectBets(),a=analytics(bs),{settled,wins,losses,pending,voids,p,turnover,avg,days,mw,ml,dd,sum}=a;const rate=settled.length?wins.length/settled.length*100:0;const dash='—';const odd=x=>x===null?dash:fmt(x);const pendingCash=sum(pending,'stake');let elapsed=0;if(settled.length){const ordered=sorted(settled);const earliest=ordered[0].date;const latest=ordered.at(-1).date;elapsed=Math.max(1,Math.round((Date.parse(latest)-Date.parse(earliest))/86400000)+1)}
$('dash').innerHTML='<div class="panel hero '+(p>0?'hero-gain':p<0?'hero-loss':'hero-flat')+'"><div class="hero-layout"><div class="hero-profit"><div class="muted">'+(p<0?'Perdita netta':'Profitto netto')+'</div><div class="value" style="--profit-fit:'+(160/((p>0?'+':'')+money(p)).length).toFixed(2)+'cqw">'+(p>0?'+':'')+money(p)+'</div></div><div class="hero-roi" aria-label="ROI sul giocato concluso"><div class="muted">ROI</div><strong>'+(turnover?pct(p/turnover*100):dash)+'</strong></div></div></div>'+summaryStats(bs,a,rate,elapsed)+'<div class="panel"><h2>Andamento netto</h2>'+chart(settled)+'</div><p class="mini" style="margin:16px 2px 0">Rendimento e calendario: storico completo per lo sport selezionato.</p><div class="panel" id="periodSummary"></div><div class="panel" id="calendarSummary"></div><div class="panel"><h2>Distribuzione risultati</h2><div class="progress"><span class="wins" style="width:'+rate+'%"></span><span class="losses" style="width:'+(settled.length?100-rate:0)+'%"></span></div><div class="row"><span class="positive">Vinte '+wins.length+'</span><span class="negative">Perse '+losses.length+'</span></div><p class="footertext">Annullate e in attesa escluse da ROI e percentuale di vincita. Media giorno calcolata sui giorni di calendario tra il primo e l’ultimo esito del periodo, mentre la media giorno attivo considera solo i giorni con esiti.</p></div><div class="panel"><h2>Risultati per sport</h2>'+sportRows(bs)+'</div><div class="panel"><h2>Risultati per mercato</h2>'+marketRows(bs)+'</div>'+(( $('sportFilter').value==='all'||$('sportFilter').value==='Calcio')?'<div class="panel"><h2>Risultati per paese · Calcio</h2><div id="countrySummary">'+countryRows(bs)+'</div></div>':'');renderInsights()}
let countrySort={key:'rate',direction:'desc'};
const countryColumns=[['country','Paese'],['count','Concluse'],['rate','Vinte %'],['net','Netto'],['roi','ROI']];
function countrySortValue(row,key){switch(key){case 'country':return countryName(row.country);case 'count':return row.a.settled.length;case 'rate':return row.rate;case 'net':return row.a.p;case 'roi':return row.a.turnover?row.a.p/row.a.turnover:null;default:return null}}
function compareCountryRows(a,b,sort=countrySort){
 const av=countrySortValue(a,sort.key),bv=countrySortValue(b,sort.key);
 if(av===null||bv===null){if(av!==bv)return av===null?1:-1}
 else{const cmp=typeof av==='string'?av.localeCompare(bv,'it'):av-bv;if(cmp)return sort.direction==='asc'?cmp:-cmp}
 return (sort.key==='rate'?b.a.settled.length-a.a.settled.length:0)||countryName(a.country).localeCompare(countryName(b.country),'it');
}
function nextCountrySort(key,current=countrySort){return {key,direction:current.key===key?(current.direction==='asc'?'desc':'asc'):(key==='country'?'asc':'desc')}}
function countryHeader(key,label){
 const active=countrySort.key===key,direction=active?(countrySort.direction==='asc'?'ascending':'descending'):'none',arrow=active?(direction==='ascending'?'▲':'▼'):'↕';
 return '<th scope="col" aria-sort="'+direction+'"><button type="button" class="country-sort-button'+(active?' active':'')+'" data-country-sort="'+key+'" aria-label="Ordina per '+esc(label)+' '+(nextCountrySort(key).direction==='asc'?'in ordine crescente':'in ordine decrescente')+'"><span>'+esc(label)+'</span><span class="country-sort-arrow" aria-hidden="true">'+arrow+'</span></button></th>';
}
function countryRows(bs){
 const football=bs.filter(b=>b.sport==='Calcio'),groups=new Map();
 for(const b of football){if(!countrySet.has(b.country))continue;if(!groups.has(b.country))groups.set(b.country,[]);groups.get(b.country).push(b)}
 const rows=[...groups].map(([country,bets])=>{const a=analytics(bets);return {country,a,rate:a.settled.length?a.wins.length/a.settled.length:null}}).sort((a,b)=>compareCountryRows(a,b));
 const unassigned=football.filter(b=>!countrySet.has(b.country)).length;
 const notes=unassigned?'<p class="mini" style="margin:10px 0 0">'+unassigned+' scommess'+(unassigned===1?'a senza paese':'e senza paese')+'. Modificale nello storico per includerle nella classifica.</p>':'';
 if(!rows.length)return '<div class="empty">Assegna il paese alle scommesse di calcio per vedere i risultati.</div>'+notes;
 return '<div class="tablewrap country-ranking"><table><thead><tr>'+countryColumns.map(([key,label])=>countryHeader(key,label)).join('')+'</tr></thead><tbody>'+rows.map(({country,a,rate})=>'<tr><td>'+esc(countryText(country))+'</td><td>'+a.settled.length+'</td><td class="country-winrate">'+(rate===null?'—':pct(rate*100))+'</td><td class="'+cls(a.p)+'">'+money(a.p)+'</td><td>'+(a.turnover?pct(a.p/a.turnover*100):'—')+'</td></tr>').join('')+'</tbody></table></div><p class="mini" style="margin:10px 0 0">Tocca un titolo per ordinare. In attesa e rimborsate escluse.</p>'+notes;
}
function sportRows(bs){const rows=sports.map(s=>({s,a:analytics(bs.filter(b=>b.sport===s)),n:bs.filter(b=>b.sport===s).length})).filter(x=>x.n);return rows.length?'<div class="tablewrap"><table><thead><tr><th>Sport</th><th>Totale</th><th>Vinte %</th><th>Netto</th><th>ROI</th></tr></thead><tbody>'+rows.map(({s,a,n})=>'<tr><td>'+esc(sportLabel(s))+'</td><td>'+n+'</td><td>'+(a.settled.length?pct(a.wins.length/a.settled.length*100):'—')+'</td><td class="'+cls(a.p)+'">'+money(a.p)+'</td><td>'+(a.turnover?pct(a.p/a.turnover*100):'—')+'</td></tr>').join('')+'</tbody></table></div>':'<div class="empty">Nessun dato ancora.</div>'}
function marketRows(bs){const rows=markets.map(s=>({s,a:analytics(bs.filter(b=>b.market===s)),n:bs.filter(b=>b.market===s).length})).filter(x=>x.n).sort((a,b)=>(b.a.settled.length?b.a.wins.length/b.a.settled.length:-1)-(a.a.settled.length?a.a.wins.length/a.a.settled.length:-1));return rows.length?'<div class="tablewrap"><table><thead><tr><th>Mercato</th><th>V / P</th><th>Vinte %</th><th>Netto</th><th>ROI</th></tr></thead><tbody>'+rows.map(({s,a})=>'<tr><td>'+esc(s)+'</td><td>'+a.wins.length+' / '+a.losses.length+'</td><td>'+(a.settled.length?pct(a.wins.length/a.settled.length*100):'—')+'</td><td class="'+cls(a.p)+'">'+money(a.p)+'</td><td>'+(a.turnover?pct(a.p/a.turnover*100):'—')+'</td></tr>').join('')+'</tbody></table></div>':'<div class="empty">Nessun dato ancora.</div>'}
function setStatus(key,status){const b=data.bets.find(x=>x.id===key);if(!b||!Object.hasOwn(statusNames,status))return;b.status=status;if(status!=='pending')b.placed=true;save('Esito aggiornato')}
function deleteBet(key){if(confirm('Eliminare questa scommessa?')){data.bets=data.bets.filter(b=>b.id!==key);save('Scommessa eliminata')}}
function countdownText(target,now=Date.now()){
 const remaining=target-now;
 if(!Number.isFinite(remaining))return '';
 if(remaining<=0)return 'Orario trascorso';
 const minutes=Math.floor(remaining/60000);
 if(minutes===0)return '< 1 min';
 if(minutes<60)return minutes+' min';
 return Math.floor(minutes/60)+'h '+String(minutes%60).padStart(2,'0')+'m';
}
function eventScheduleHTML(b,marketShort){
 const timed=validEventTime(b.time),datetime=b.date+'T'+b.time,stamp=timed?new Date(datetime).getTime():NaN,now=Date.now(),counting=b.status==='pending'&&Number.isFinite(stamp);
 const market=b.market?' · <abbr title="'+esc(b.market)+'" aria-label="'+esc(b.market)+'">'+esc(marketShort)+'</abbr>':'';
 if(counting){
  return '<span class="event-countdown'+(stamp<=now?' elapsed':'')+'" role="timer" data-countdown="'+esc(datetime)+'">'+esc(countdownText(stamp,now))+'</span><span class="entry-schedule"><time datetime="'+esc(b.date)+'">'+esc(dateDisplay(b.date).slice(0,6)+b.date.slice(2,4))+'</time> · <time datetime="'+esc(datetime)+'">'+esc(b.time)+'</time>'+market+'</span>';
 }
 return (timed?'<time class="event-time" datetime="'+esc(datetime)+'" aria-label="Orario evento: '+esc(b.time)+'"><span aria-hidden="true">◷</span>'+esc(b.time)+'</time>':'')+'<time datetime="'+esc(b.date)+'">'+esc(dateDisplay(b.date))+'</time>'+market;
}
function updateCountdowns(){
 const now=Date.now();
 for(const node of document.querySelectorAll('#entries [data-countdown]')){
  const target=new Date(node.dataset.countdown).getTime(),label=countdownText(target,now);
  if(node.textContent!==label)node.textContent=label;
  node.classList.toggle('elapsed',target<=now);
 }
}
let countdownTimer;
function scheduleCountdowns(){
 clearTimeout(countdownTimer);
 updateCountdowns();
 if(!document.hidden)countdownTimer=setTimeout(scheduleCountdowns,60000-Date.now()%60000+25);
}
function renderEntries(){
 const bs=selectJournalBets();updateJournalFilterStatus(bs);
 $('entries').innerHTML=bs.length?bs.map(b=>{
 const outcome=profit(b),canSettle=b.status==='pending'&&placementState(b)==='placed';
 const hasCountry=b.sport==='Calcio'&&countrySet.has(b.country);
 const marketShort=({ 'Doppia chance':'DC','Esito finale':'EF','Over/Under':'O/U','Gol/No goal':'G/NG','Risultato esatto':'RE' })[b.market]||b.market;
 return '<article class="entry '+esc(b.status)+'">'+(b.status==='pending'?placementHeader(b):'<div class="entry-status-strip"><span aria-hidden="true">'+statusSymbol[b.status]+'</span><span>'+esc(statusNames[b.status])+'</span></div>')+'<div class="entry-head"><div class="entry-info"><div class="entry-title"><span class="entry-sport" role="img" aria-label="'+esc(b.sport)+'">'+(sportEmoji[b.sport]||'🏅')+'</span><strong>'+esc(b.name)+'</strong></div>'+(hasCountry?'<span class="country-meta"><span class="entry-country-flag" aria-hidden="true">'+countryFlag(b.country)+'</span><strong>'+esc(countryName(b.country))+'</strong></span>':'')+'</div><div class="entry-date">'+eventScheduleHTML(b,marketShort)+'</div></div><div class="entry-finance"><span class="entry-stake">'+money(b.stake)+' · Quota '+fmt(b.odds)+'</span><strong class="entry-profit '+cls(outcome)+'">'+(b.status==='pending'?'—':(outcome>0?'+':'')+money(outcome))+'</strong></div><div class="actions '+(canSettle?'':'settled')+'">'+(canSettle?'<button class="btn small success" data-act="win" data-id="'+b.id+'">✓ Vinta</button><button class="btn small loss" data-act="loss" data-id="'+b.id+'">× Persa</button>':'')+'<button class="btn small secondary icon-action" data-act="edit" data-id="'+b.id+'" aria-label="Modifica scommessa" title="Modifica scommessa"><svg class="entry-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m15 5 4 4M4 20l5-1 11-11a2.8 2.8 0 0 0-4-4L5 15z"/></svg></button><button class="btn small danger icon-action" data-act="delete" data-id="'+b.id+'" aria-label="Elimina scommessa" title="Elimina scommessa"><svg class="entry-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 6h18M8 6V3h8v3M5 6l1 14h12l1-14M10 10v6m4-6v6"/></svg></button></div></article>'
 }).join(''):'<div class="empty">'+(data.bets.length?'Nessuna scommessa corrisponde ai filtri.':'Nessuna scommessa da mostrare. Tocca + per aggiungerne una.')+'</div>'
}
$('entries').onclick=e=>{const btn=e.target.closest('[data-act]');if(!btn)return;const {act,id:key}=btn.dataset;if(act==='edit')openBet(data.bets.find(b=>b.id===key));else if(act==='delete')deleteBet(key);else if(act==='placement')togglePlacement(key);else setStatus(key,act)};
$('period').onchange=renderDash;$('sportFilter').onchange=()=>{reportOffset=0;renderDash()};$('statusFilter').onchange=renderEntries;$('search').oninput=renderEntries;
for(const id of advancedFilterIds)$(id).addEventListener('input',renderEntries);
$('clearFilters').onclick=()=>clearJournalFilters();
$('dash').onclick=e=>{const button=e.target.closest('button');if(!button||button.disabled)return;const d=button.dataset;if(d.countrySort&&countryColumns.some(([key])=>key===d.countrySort)){countrySort=nextCountrySort(d.countrySort);const summary=$('countrySummary'),scroll=summary.querySelector('.tablewrap')?.scrollLeft||0;summary.innerHTML=countryRows(selectBets());const table=summary.querySelector('.tablewrap');if(table)table.scrollLeft=scroll;summary.querySelector('[data-country-sort="'+d.countrySort+'"]')?.focus({preventScroll:true})}else if(d.reportMode){reportMode=d.reportMode;reportOffset=0;$('periodSummary').innerHTML=reportHTML(historicalSportBets())}else if(d.reportPage){reportOffset=Math.max(0,reportOffset+(d.reportPage==='older'?4:-4));$('periodSummary').innerHTML=reportHTML(historicalSportBets())}else if(d.calendar){calendarMonth=monthStart(calendarMonth,Number(d.calendar));$('calendarSummary').innerHTML=calendarHTML(historicalSportBets())}else if(d.start&&d.end){openJournalPeriod(d.start,d.end)}};

const MAX_STAKE_CENTS=5000000,FIXED_STEPS=20;
function cycleParams(){const odds=decimal($('cOdds').value);return {id:id(),name:cycleName(odds),method:$('cMethod').value,odds,stake:decimal($('cStake').value)}}
function simulate(c){
 const oddsFactor=Math.round(c.odds*100)-100,first=Math.round(c.stake*100),target=first*oddsFactor;
 let loss=0,next=null;const rows=[];
 if(oddsFactor<=0||first<=0||!Number.isFinite(first))return {rows,limitReached:false,next:null};
 for(let i=0;c.method!=='fixed'||i<FIXED_STEPS;i++){
  const stake=i===0||c.method==='fixed'?first:Math.ceil((loss*100+target)/oddsFactor);
  if(stake>MAX_STAKE_CENTS){next=stake/100;break}
  const net=(stake*oddsFactor-loss*100)/10000;
  loss+=stake;rows.push({step:i+1,stake:stake/100,sum:loss/100,net:round(net)})
 }
 return {rows,limitReached:next!==null,next}
}
let cycleRowsShown=100;
function displayCycle(c,shown=100){lastCycle=c;cycleRowsShown=shown;const {rows,limitReached,next}=simulate(c),fixed=c.method==='fixed',target=round(c.stake*(c.odds-1));$('cycleResult').innerHTML='<div class="panel"><div class="row"><h2>'+esc(c.name)+'</h2><button class="btn secondary small" onclick="storeCycle()">Salva simulazione</button></div><p class="mini">'+(c.method==='fixed'?'Puntata fissa':'Martingala')+' · Puntata iniziale '+money(c.stake)+'</p><div class="cycle-profit"><span>'+(fixed?'Netto alla prima vincita':'Profitto netto obiettivo')+'</span><strong>'+money(target)+'</strong></div>'+(rows.length?'<div class="tablewrap"><table><thead><tr><th>Passaggio</th><th>Puntata (€)</th><th>Perdita cumulata (€)</th>' +(fixed?'<th>Netto se vinta (€)</th>':'')+'</tr></thead><tbody>'+rows.slice(0,shown).map(r=>'<tr><td>'+r.step+'</td><td>'+money(r.stake)+'</td><td class="negative">−'+money(r.sum)+'</td>'+(fixed?'<td class="'+cls(r.net)+'">'+money(r.net)+'</td>':'')+'</tr>').join('')+'</tbody></table></div>'+(rows.length>shown?'<button class="btn secondary small" style="margin-top:12px" onclick="showMoreCycle()">Mostra altri passaggi</button>':''):'')+(limitReached?'<p class="footertext" style="margin-top:14px">Simulazione interrotta: '+(rows.length?'la puntata successiva':'la puntata iniziale')+' ('+money(next)+') supera 50.000 €.</p>':'')+'</div>'}
function showMoreCycle(){if(lastCycle)displayCycle(lastCycle,cycleRowsShown+100)}
$('cycleForm').onsubmit=e=>{e.preventDefault();const c=cycleParams();if(!num(c.odds,1.01,1000)||!num(c.stake,.01,1000000))return notify('Inserisci quota da 1,01 a 1.000 e puntata da 0,01 a 1.000.000 €');displayCycle(c)};
function storeCycle(){if(!lastCycle)return;const i=data.cycles.findIndex(c=>c.id===lastCycle.id);if(i>=0)data.cycles[i]=lastCycle;else data.cycles.push(lastCycle);save('Simulazione salvata')}
function renderCycles(){$('savedCycles').innerHTML=data.cycles.length?data.cycles.map(c=>'<div class="saved"><div><strong>'+esc(c.name)+'</strong><div class="mini">'+(c.method==='fixed'?'Puntata fissa':'Martingala')+' · '+money(c.stake)+'</div></div><div class="row"><button class="btn secondary small" data-load="'+c.id+'">Apri</button><button class="btn danger small" data-remove="'+c.id+'">Elimina</button></div></div>').join(''):'<div class="empty">Nessuna simulazione salvata.</div>'}
$('savedCycles').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.remove){if(confirm('Eliminare questa simulazione?')){data.cycles=data.cycles.filter(c=>c.id!==b.dataset.remove);if(lastCycle?.id===b.dataset.remove){lastCycle=null;$('cycleResult').innerHTML=''}save('Simulazione eliminata')}}else{const c=data.cycles.find(c=>c.id===b.dataset.load);if(!c)return;$('cMethod').value=c.method;$('cOdds').value=oddsText(c.odds);$('cStake').value=String(c.stake).replace('.',',');displayCycle(c);$('cycleResult').scrollIntoView({behavior:'smooth'})}};
function exportData(){const blob=new Blob([JSON.stringify(backupPayload(),null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='betlog-backup-'+dateLocal()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
const num=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;const safeId=s=>typeof s==='string'&&/^[a-zA-Z0-9-]+$/.test(s);const safeDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&dateLocal(new Date(s+'T12:00:00'))===s;
function validBackup(d){return d&&d.version===1&&Array.isArray(d.bets)&&Array.isArray(d.cycles)&&d.bets.every(b=>safeId(b.id)&&typeof b.name==='string'&&safeDate(b.date)&&(b.placed===undefined||typeof b.placed==='boolean')&&(b.time===undefined||b.time===''||validEventTime(b.time))&&legacySports.includes(b.sport)&&typeof b.market==='string'&&(b.country===undefined||b.country===''||countrySet.has(b.country))&&(b.marketDetail===undefined||typeof b.marketDetail==='string')&&num(b.odds,1.01,1000000)&&num(b.stake,.01,1000000)&&Object.hasOwn(statusNames,b.status)&&num(b.created,0,9e15))&&d.cycles.every(c=>safeId(c.id)&&typeof c.name==='string'&&['martingale','multiplier','recovery','fixed'].includes(c.method)&&num(c.odds,1.01,1000)&&num(c.stake,.01,1e6))&&new Set(d.bets.map(b=>b.id)).size===d.bets.length&&new Set(d.cycles.map(c=>c.id)).size===d.cycles.length}
$('importFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const parsed=JSON.parse(await f.text());if(!validBackup(parsed))throw Error();if(confirm('Sostituire tutti i dati attuali con il backup?')){data=migrate(parsed);if(['light','dark'].includes(parsed.theme))applyTheme(parsed.theme);lastCycle=null;$('cycleResult').innerHTML='';save('Backup importato')}}catch(err){notify('Backup non valido. Nessun dato modificato.')}e.target.value=''};
function resetAll(){if(confirm('Eliminare definitivamente tutte le scommesse e le simulazioni? Se la sincronizzazione è attiva, la cancellazione sarà condivisa con gli altri dispositivi.')){data={bets:[],cycles:[]};lastCycle=null;$('cycleResult').innerHTML='';save('Dati eliminati')}}
function renderAll(){renderDash();renderEntries();renderCycles()}
const sportOptions=sports.map(s=>'<option value="'+esc(s)+'">'+esc(sportLabel(s))+'</option>').join('');
$('sportFilter').innerHTML+='<option disabled>────────</option>'+sportOptions;
$('bSport').innerHTML=sportOptions;$('bSport').onchange=updateCountryField;$('bCountryButton').onclick=()=>{$('countrySearch').value='';renderCountryOptions();$('countryDialog').showModal();$('countryOptions').scrollTop=0};$('countrySearch').oninput=renderCountryOptions;$('closeCountryDialog').onclick=()=>$('countryDialog').close();$('countryOptions').onclick=e=>{const button=e.target.closest('[data-country]');if(!button)return;setBetCountry(button.dataset.country);$('countryDialog').close()};updateCountryField();$('filterSport').innerHTML+=sportOptions;$('filterMarket').innerHTML+=markets.map(m=>'<option value="'+esc(m)+'">'+esc(m)+'</option>').join('');

$('bMarket').innerHTML=markets.map(m=>'<option value="'+esc(m)+'">'+esc(m)+'</option>').join('');
let theme='light';try{theme=localStorage.getItem('betlog-theme')==='dark'?'dark':'light'}catch(e){}
function applyTheme(next){theme=next;document.documentElement.dataset.theme=theme;$('themeSwitch').classList.toggle('on',theme==='dark');$('themeSwitch').setAttribute('aria-checked',String(theme==='dark'));document.querySelector('meta[name="theme-color"]').setAttribute('content',theme==='dark'?'#101714':'#f4f7f5');try{localStorage.setItem('betlog-theme',theme)}catch(e){}}
$('themeSwitch').onclick=()=>applyTheme(theme==='dark'?'light':'dark');
applyTheme(theme);
function backupPayload(){return {version:1,...data,theme,savedAt:new Date().toISOString()}}
function localBackup(){try{const b=JSON.parse(localStorage.getItem('betlog-backup-v1'));return validBackup(b)?b:null}catch(e){return null}}
function renderBackup(){const b=localBackup();$('restoreBtn').disabled=!b;$('backupInfo').textContent=b?'Ultimo backup locale: '+new Date(b.savedAt).toLocaleString('it-IT')+' · '+b.bets.length+' scommesse':'Nessun backup locale creato. Il backup locale rimane sul dispositivo; esporta il file per conservarlo altrove.'}
function createBackup(){try{localStorage.setItem('betlog-backup-v1',JSON.stringify(backupPayload()));renderBackup();notify('Backup locale creato')}catch(e){notify('Non è stato possibile creare il backup')}}
function restoreBackup(){const b=localBackup();if(!b)return;if(!confirm('Sostituire tutti i dati attuali con il backup locale?'))return;data=migrate(b);if(['light','dark'].includes(b.theme))applyTheme(b.theme);lastCycle=null;$('cycleResult').innerHTML='';save('Backup locale ripristinato')}
renderBackup();renderAll();scheduleCountdowns();document.addEventListener('visibilitychange',scheduleCountdowns);window.addEventListener('pageshow',scheduleCountdowns);
