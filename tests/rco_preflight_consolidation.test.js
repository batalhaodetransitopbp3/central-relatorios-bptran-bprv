'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
for(const f of ['relatorio_cpu.html','relatorio_cpu_ios.html']){
 const s=fs.readFileSync(f,'utf8');
 const start=s.indexOf('  async function rcoPreflightConsolidation(){'),end=s.indexOf('  window.abrirConsolidacaoP3=',start);
 for(const scenario of ['ok','sync-fail','rsd-fail','stale','linked-fail','second-sync-fail','pending','scope-change','missing-origin']){
  test(f+' preflight '+scenario,async()=>{
   let syncs=0,linked=0,refresh=0,id='cpu-test',alerts=[];
   const w={__rcoResponsavelRegistrado:true,__rcoPendingContinueResponsible:scenario==='pending',collectState:()=>({state:{reportId:id}}),
    centralRcoSyncNow:async()=>{syncs++;return scenario!=='sync-fail'&&!(scenario==='second-sync-fail'&&syncs===2)},
    centralRcoRefreshCloud:async()=>{refresh++;if(scenario==='scope-change')id='different';return scenario!=='rsd-fail'},
    rcoStaleIncludedGuarnicoes:()=>scenario==='stale'?['BST 01']:[],
    rcoOriginReadiness:()=>scenario==='missing-origin'?['BST 02: RSD ausente']:[],
    centralRcoRefreshLinkedRecords:async()=>{linked++;return {ok:scenario!=='linked-fail'}},
    rcoResponsibleData:()=>({matricula:'123.456-7',perfil:'CPU'})};
   const ctx={window:w,rcoOpBusy:()=>false,alert:m=>alerts.push(m),document:{getElementById:()=>({checked:false})},sessionStorage:{getItem:()=> 'test-token'}};
   vm.createContext(ctx);vm.runInContext(s.slice(start,end),ctx);
   const result=await ctx.rcoPreflightConsolidation();
   assert.equal(!!result,scenario==='ok');
   assert.equal(w.__rcoPreflightBusy===true,false);
   if(scenario==='ok'){assert.equal(syncs,2);assert.equal(linked,1);assert.equal(refresh,1)}
   else assert.ok(alerts.length>0);
   if(['pending','sync-fail','rsd-fail','scope-change','stale','missing-origin'].includes(scenario))assert.equal(linked,0);
  });
 }
 test(f+' prepare action cannot submit consolidation',()=>{assert.ok(!s.slice(start,end).includes('rco-consolidate-final'));assert.match(s,/onclick="rcoPrepararConsolidacaoP3\(\)"/)});
}
