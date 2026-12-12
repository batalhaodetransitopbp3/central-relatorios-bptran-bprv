'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const files=['relatorio_cpu.html','relatorio_cpu_ios.html'];
(async()=>{
 for(const file of files){
  const s=fs.readFileSync(path.join(__dirname,'..',file),'utf8');
  const start=s.indexOf('async function syncRcoDraft(');
  const end=s.indexOf('\n  }',start)+4;
  assert(start>=0&&end>start);
  const calls=[],notices=[];
  let response={ok:true,outcome:'EXISTING',existing:true,reportId:'rco-server',revision:7,data:'2026-12-11',batalhao:'BPRv',companhia:'1ª CPRv'};
  const ctx={window:{collectState:()=>({state:{reportId:'local'},unidade:{batalhao:'BPTran',companhia:'2ª CPTran'},periodo:{inicio:'2026-12-12'}})},navigator:{onLine:true},rcoWorkflowToken:()=> 'fixture-token',rcoKnownRevisionFor:()=>null,rcoRememberRevision:()=>{},rcoDeviceId:'fixture',rcoConflictNotified:false,rcoRevisionNotified:false,CentralCloud:{submitForm:async()=>response,unitParams:u=>({batalhao:u.batalhao,companhia:u.companhia,companhiaNumero:String(u.companhia.match(/\d+/)[0])})},alert:x=>notices.push(x)};
  vm.createContext(ctx);
  const h=s.indexOf('function rcoClaimScopeFromItem_('),he=s.indexOf('async function claimRcoDraft(',h);
  assert(h>=0&&he>h);
  vm.runInContext(s.slice(h,he),ctx);
  ctx.claimRcoDraft=async(item,force,receive,token,opts)=>{ctx.rcoClaimScopeFromItem_(item);calls.push({item,force,receive,token,opts});return true};
  vm.runInContext(s.slice(start,end),ctx);
  assert.equal(await ctx.syncRcoDraft(false),true,file);
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0])),{item:{reportId:'rco-server',batalhao:'BPRv',companhia:'1ª CPRv',data:'2026-12-11'},force:false,receive:false,token:'fixture-token',opts:{uniqueness:true}});
  response={...response,data:''};
  assert.equal(await ctx.syncRcoDraft(false),false);
  assert.equal(calls.length,1,'missing date must not claim');
  response={...response,data:'2026-12-11',batalhao:''};
  assert.equal(await ctx.syncRcoDraft(false),false);
  assert.equal(calls.length,1,'missing battalion must not claim');
  response={...response,batalhao:'BPTran',companhia:'1ª CPRv'};
  assert.equal(await ctx.syncRcoDraft(false),false);
  assert.equal(calls.length,1,'cross-battalion mismatch must not claim');
  console.log('PASS '+file+' existing RCO scope and date from server');
 }
})().catch(e=>{console.error(e);process.exitCode=1});
