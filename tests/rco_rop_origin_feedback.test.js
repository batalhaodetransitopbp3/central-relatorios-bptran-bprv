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
