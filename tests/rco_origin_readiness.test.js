'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),{test}=require('node:test');
for(const f of ['relatorio_cpu.html','relatorio_cpu_ios.html']){
 const s=fs.readFileSync(f,'utf8'),a=s.indexOf('  function rcoOriginReadiness('),b=s.indexOf('  window.rcoOriginReadiness=',a);
 const ctx={};vm.createContext(ctx);vm.runInContext(s.slice(a,b),ctx);
 const origin=(id)=>({rsdReportId:id,guarnicao:'BST 01'});
 const row=(id,status,extra={})=>({reportId:id,status,guarnicao:'BST 01',...extra});
 const check=(items,origins)=>Array.from(ctx.rcoOriginReadiness(items,origins,'cpu-test'));
 test(f+' accepts separately included segments',()=>assert.deepEqual(check([row('a','ENCERRADO_PASSAGEM'),row('b','DEFERIDO',{segmento:2})],[origin('a'),origin('b')]),[]));
 test(f+' missing prior segment blocks',()=>assert.match(check([row('a','ENCERRADO_PASSAGEM'),row('b','DEFERIDO',{segmento:2})],[origin('b')]).join(),/não incluído/));
 test(f+' deferred but not included blocks',()=>assert.match(check([row('a','DEFERIDO')],[]).join(),/não incluído/));
 test(f+' included open or returned RSD blocks',()=>{for(const status of ['EM_SERVICO','PASSAGEM_DISPONIVEL','AGUARDANDO_ANALISE','RETIFICACAO_SOLICITADA','INDEFERIDO'])assert.ok(check([row('a',status)],[origin('a')]).length)});
 test(f+' unknown origin blocks',()=>assert.ok(check([],[origin('a')]).length));
 test(f+' cancelled absent origin does not block',()=>assert.deepEqual(check([row('a','CANCELADO')],[]),[]));
 test(f+' cancelled included origin blocks',()=>assert.ok(check([row('a','CANCELADO')],[origin('a')]).length));
 test(f+' foreign RCO and duplicates block',()=>{assert.ok(check([row('a','INCLUIDO_RCO',{rcoReportId:'cpu-other'})],[origin('a')]).length);assert.ok(check([row('a','DEFERIDO',{possibleDuplicate:true})],[origin('a')]).length);assert.ok(check([row('a','DEFERIDO')],[origin('a'),origin('a')]).length)});
}
