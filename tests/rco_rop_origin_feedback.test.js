'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..');
let checks=0;
function check(name,fn){fn();checks++;console.log('PASS '+name);}
for(const file of ['relatorio_cpu.html','relatorio_cpu_ios.html']){
 const html=fs.readFileSync(path.join(root,file),'utf8');
 const a=html.indexOf('function rcoClassifyModuleOrigins('),b=html.indexOf('function rcoLinkedBlockHtml(',a);
 const api=new Function(html.slice(a,b)+'\nreturn {rcoRecordInScope,rcoPlanLinkedMerge};')();
 const scope={batalhao:'BPRv',companhia:'4 CPRv',companhiaNumero:4,operationalDate:'2026-12-01',guarnicao:'BASE 01',rcoReportId:'rco-A',rsdReportIds:['rsd-A1','rsd-A2']};
 const record=(extra={})=>({reportId:'op-test',rcoReportId:'',rsdReportId:'rsd-A1',serviceId:'svc-A',batalhao:'BPRv',companhia:'4 CPRv',data:'2026-12-01',guarnicao:'BASE 01',...extra});
 const plan=(r,ids=[])=>api.rcoPlanLinkedMerge(ids,{operacoes:[r]},scope);
 check(file+' ROP returned for imported RSD without RCO owner is accepted',()=>{const r=record();const p=plan(r);assert.equal(p.accept.length,1);assert.equal(p.accept[0].rec.rcoReportId,'');assert.equal(p.accept[0].rec.rsdReportId,'rsd-A1');assert.equal(plan(r,p.ids).accept.length,0)});
 check(file+' direct RCO operation with no RSD remains visible after RSD import',()=>{assert.equal(plan(record({rcoReportId:'rco-A',rsdReportId:''})).accept.length,1);assert.equal(plan(record({rcoReportId:'rco-A',rsdReportId:'rsd-A2'})).accept.length,1)});
 check(file+' unrelated RCO/RSD, unit, day, guarnicao and unlinked operations stay rejected',()=>{for(const extra of [{rcoReportId:'rco-B'},{rsdReportId:'rsd-other'},{rcoReportId:'rco-A',rsdReportId:'rsd-other'},{rsdReportId:''},{companhia:'3 CPRv'},{batalhao:'BPTran'},{data:'2026-12-02'},{guarnicao:'BASE 02'}])assert.equal(plan(record(extra)).accept.length,0,JSON.stringify(extra));});
 check(file+' CIRVC and BO scope unchanged',()=>{const r=record({id:'cirvc-test',referenciaId:'BO-TEST'});assert.equal(api.rcoPlanLinkedMerge([],{cirvc:[r],boletins:[r]},scope).accept.length,0)});
 check(file+' status feedback and manual cloud refresh connected',()=>{assert(html.includes('id="rcoLinkedOperationSyncStatus"'));assert(html.includes('onclick="window.centralRcoRefreshLinkedRecords?.()"'));assert(html.includes('operationErrors.push'));assert(html.includes('ok:operationErrors.length===0,added,operationErrors'));});
 const scripts=/<script\b([^>]*)>([\s\S]*?)<\/script>/gi;let m;while((m=scripts.exec(html))){if(!/\bsrc\s*=/.test(m[1])&&!/type\s*=\s*['"](?:application\/json|application\/ld\+json)/i.test(m[1]))new vm.Script(m[2],{filename:file});}
}
console.log('TOTAL '+checks+' PASS; synthetic fixtures, no production writes');

const backend=fs.readFileSync(path.join(root,'apps_script_v10.gs'),'utf8');
assert.equal(backend,fs.readFileSync(path.join(root,'gas_deploy/C\u00f3digo.js'),'utf8'));
const c={console};vm.createContext(c);vm.runInContext(backend,c);
const day='2026-12-02',unit={BATALHAO:'BPRv',COMPANHIA:'1 CPRv',DATA:day};
const draft={reportId:'rco-A',data:day,batalhao:'BPRv',companhia:'1 CPRv',status:'EM_ANDAMENTO',originRsdIds:['rsd-A'],guarnicoes:['CPU','BASE 01','BASE 02'],operationTeams:{}};
let tables={OPERACOES:[],POD_EXECUCAO:[],RSD:[]};
const operation=(id,teams,extra={})=>({...unit,REGISTRO_ID:id,RCO_REPORT_ID:'rco-A',GUARNICAO_RESPONSAVEL:teams,OPERACAO:'Randandan',STATUS_REGISTRO:'OPERACAO_FINALIZADA',...extra});
Object.assign(c,{rcoCanonicalDraft_:id=>id==='rco-A'?draft:null,sheet_:(_id,n)=>n,objects_:n=>tables[n]||[],normBattalion_:x=>String(x||''),rcoCompanyKey_:x=>String(x||''),strictYmdDate_:x=>String(x||''),dateText_:x=>String(x||''),resolveExistingOperationalDate_:x=>String(x||''),operationPodFingerprint_:()=> 'fixture-fp'});
const read=gu=>Array.from(c.operationList_({rcoReportId:'rco-A',includeRsdOrigins:'1',guarnicao:gu}));
check('actual backend joint CPU/Base 01 and CPU/BASE 01 returned once to CPU, original participants preserved',()=>{
 tables.OPERACOES=[operation('op-a','CPU/Base 01'),operation('op-b','CPU/BASE 01'),operation('op-c','CPU')];tables.RSD=[];
 assert.deepEqual(read('CPU').map(x=>x.reportId),['op-a','op-b','op-c']);
 assert.equal(read('BASE 01').length,0);assert.equal(read('BASE 02').length,0);
 const a=read('CPU')[0];assert.equal(a.rcoGuarnicao,'CPU');assert.equal(a.operacao.guarnicoes,'CPU/Base 01');
 assert.equal(tables.OPERACOES[0].GUARNICAO_RESPONSAVEL,'CPU/Base 01');
});
check('backend no cross-unit, date, RCO or partial-token matches',()=>{
 tables.OPERACOES=[operation('foreign-unit','CPU/BASE 01',{COMPANHIA:'2 CPRv'}),operation('foreign-day','CPU/BASE 01',{DATA:'2026-12-01'}),operation('foreign-rco','CPU/BASE 01',{RCO_REPORT_ID:'rco-B'}),operation('different','BASE 010'),operation('no-match','CPU EXTRA/BASE 09')];
 assert.equal(read('CPU').length,0);assert.equal(read('BASE 01').length,0);
});
check('backend exact canonical RSD selects source team for multi-team ROP',()=>{
 tables.RSD=[{...unit,REPORT_ID:'rsd-A',DATA_SERVICO:day,GUARNICAO:'BASE 01',SERVICE_ID:'svc-A',STATUS:'DEFERIDO'}];
 tables.OPERACOES=[operation('origin','CPU/BASE 01',{RCO_REPORT_ID:'',RSD_REPORT_ID:'rsd-A',SERVICE_ID:'svc-A'}),operation('unrelated','CPU/BASE 01',{RCO_REPORT_ID:'',RSD_REPORT_ID:'rsd-B',SERVICE_ID:'svc-B'})];
 assert.equal(read('CPU').length,0);assert.deepEqual(read('BASE 01').map(x=>x.reportId),['origin']);assert.equal(read('BASE 02').length,0);
});
check('backend preserves saved valid team; ambiguous joint patrol without CPU not assigned arbitrarily',()=>{
 tables.OPERACOES=[operation('previous','CPU/BASE 01'),operation('ambiguous','BASE 01/BASE 02'),operation('unique','BASE 01/BASE 03')];
 draft.operationTeams={previous:'BASE 01'};
 assert.deepEqual(read('BASE 01').map(x=>x.reportId),['previous','unique']);assert.equal(read('CPU').length,0);assert.equal(read('BASE 02').length,0);draft.operationTeams={};
});
for(const file of ['relatorio_cpu.html','relatorio_cpu_ios.html']){
 const h=fs.readFileSync(path.join(root,file),'utf8'),a=h.indexOf('function rcoFlatOperation('),b=h.indexOf('\n',a);
 const flatten=new Function(h.slice(a,b)+'\nreturn rcoFlatOperation;')();
 tables.OPERACOES=[operation('joint','CPU/BASE 01')];const raw=read('CPU')[0],flat=flatten(raw);
 check(file+' consumes canonical display team without discarding original participants',()=>{assert.equal(flat.guarnicao,'CPU');assert.equal(flat.raw.operacao.guarnicoes,'CPU/BASE 01');assert.equal(flat.raw.rcoReportId,'rco-A');});
}
console.log('JOINT ROP checks complete; TOTAL '+checks);
