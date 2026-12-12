// NIGHTCAMP read-only probe #2 — run while FARMING on a monster map with AUTO ON.
// Takes 3 samples, 20 seconds apart (~40s total), then copies the result.
// Whitelist only: no player name, no account/user/match IDs. Calls no game function.
(()=>{try{
const NC=window.NC; if(!NC){console.log('NO NC');return;}
const P=(o,keys)=>{const r={};if(!o)return r;for(const k of keys){let v;try{v=o[k]}catch(e){r[k]='<err>';continue}
 const t=typeof v; r[k]=(v===null||t==='number'||t==='boolean')?v:t==='string'?v.slice(0,60):Array.isArray(v)?'arr['+v.length+']':t==='object'?'obj':t;}return r};
const prim=(o,max=40)=>{const r={};if(!o||typeof o!=='object')return r;let n=0;for(const k of Object.keys(o)){if(n++>=max)break;let v;try{v=o[k]}catch(e){continue}
 const t=typeof v;if(v===null||t==='number'||t==='boolean')r[k]=v;else if(t==='string')r[k]=v.slice(0,40);}return r};
const sizeOf=(v)=>Array.isArray(v)?'arr['+v.length+']':(v&&typeof v==='object')?'obj('+Object.keys(v).length+' keys)':typeof v;
const sample=()=>{const g=NC.game||{},p=g.player||{},A=NC.Auto||{},T=NC.Travel||{},O=NC.Online||{},S=O.snap||{};
 return{
  at:Date.now(),
  mapId:g.mapId, enemies:sizeOf(g.enemies), kills:(typeof g.kills==='number')?g.kills:sizeOf(g.kills),
  player:P(p,['hp','maxHp','sp','maxSp','dead','moving','x','y','lv','xp','jobLv','jobXp','coins','potions','potionsM','potionsL','spPotions','spPotionsM','spPotionsL','combat','lastFight']),
  auto:Object.assign(P(A,['on','state','note','defendOnly']),{target:sizeOf(A.target),targetKind:A.target&&A.target.kind}),
  travel:P(T,['on','note']),
  online:Object.assign(P(O,['status','rtt','lastSnapAt','snapCount','mandatoryUpdate','refusedServer']),{ageMs:O.lastSnapAt?Date.now()-O.lastSnapAt:null}),
  selfLoad:prim(S.self&&S.self.load), selfMapId:S.self&&S.self.mapId, bagInfo:sizeOf(S.bag),
  bagPrim:prim(S.bag,20), bagvType:typeof S.bagv,
  lootLen:Array.isArray(g.loot)?g.loot.length:null,
  lootSample:Array.isArray(g.loot)?g.loot.slice(0,3).map(l=>prim(l,12)):null
 }};
const out={startedAt:new Date().toISOString(),
 autoKeys:NC.Auto?Object.keys(NC.Auto):null, travelKeys:NC.Travel?Object.keys(NC.Travel):null,
 gameKeys:NC.game?Object.keys(NC.game):null, samples:[]};
const finish=()=>{const s=JSON.stringify(out,null,1);window.__ncProbe2=out;try{copy(s)}catch(e){console.log('copy() failed; run: copy(JSON.stringify(window.__ncProbe2))')}console.log(s);console.log('DONE — result copied to clipboard');};
out.samples.push(sample());console.log('sample 1/3');
setTimeout(()=>{out.samples.push(sample());console.log('sample 2/3');},20000);
setTimeout(()=>{out.samples.push(sample());finish();},40000);
console.log('probe running ~40s, keep this tab focused and the character farming...');
}catch(e){console.log('ERR',e&&e.message)}})();
