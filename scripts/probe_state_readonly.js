// NIGHTCAMP read-only state probe. Paste into F12 Console in-game.
// Reads primitive values only. Calls no game function. Does not move, pick up, or touch AUTO.
(()=>{try{
const prim=(o,max=60)=>{const r={};if(!o||typeof o!=='object')return r;let n=0;
for(const k of Object.keys(o)){if(n++>=max)break;let v;
try{v=o[k]}catch(e){r[k]='<err>';continue}
const t=typeof v;
if(v===null||t==='number'||t==='boolean')r[k]=v;
else if(t==='string')r[k]=v.slice(0,40);
else if(t==='function')r[k]='fn';
else if(Array.isArray(v))r[k]='arr['+v.length+']';
else r[k]='obj';}
return r};
const NC=window.NC;const out={t:new Date().toISOString(),hasNC:!!NC};
if(NC){
const g=NC.game;
out.ncKeys=Object.keys(NC).slice(0,80);
out.gameKeys=g?Object.keys(g).slice(0,100):null;
out.player=prim(g&&g.player);
out.auto=prim(NC.Auto);
out.travel=prim(NC.Travel);
out.dash=prim(NC.DASH);
out.online=prim(NC.Online);
out.snapKeys=NC.Online&&NC.Online.snap?Object.keys(NC.Online.snap).slice(0,60):null;
out.self=prim(NC.Online&&NC.Online.snap&&NC.Online.snap.self);
out.lootLen=Array.isArray(g&&g.loot)?g.loot.length:null;
}
const s=JSON.stringify(out,null,1);copy(s);console.log(s);
}catch(e){console.log('ERR',e&&e.message)}})();
