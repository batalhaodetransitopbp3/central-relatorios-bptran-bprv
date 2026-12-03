
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const src=read('apps_script_v10.gs');
assert.equal(src,read('gas_deploy/C\u00f3digo.js'));
const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return s.slice(i,j)};
const proof=slice(src,'function passageStableJson_(','function passagemPublicar_(');
const ctx={sha256Hex_:v=>crypto.createHash('sha256').update(v).digest('hex')};vm.createContext(ctx);vm.runInContext(proof+'\n'+slice(src,'function rcoGuardPreviousPassages_(','function rcoDraftUpsert_('),ctx);
let n=0;function check(name,fn){fn();n++;console.log('PASS '+name)}
const source={reportId:'rsd-1',producao:{abordagens:{pessoas:12}},ocorrencias:[{id:'bo-1',tipo:'BO',numero:'FICTICIO'}],operacoes:[{id:'op-1',nome:'TESTE'}],operacoesAcumuladas:[],observacoes:'observação fictícia',alteracoes:{materialCarga:'teste'},viaturas:[{prefixo:'0000'}],fisco:{ativo:false}};
check('hash binds all operational fields and exact source id',()=>{const h=ctx.rsdPassageContentHash_(source);assert.equal(h.length,64);for(const k of ['producao','ocorrencias','operacoes','observacoes','alteracoes','viaturas','fisco'])assert.notEqual(ctx.rsdPassageContentHash_({...source,[k]:k==='producao'?{}:null}),h,k);assert.notEqual(ctx.rsdPassageContentHash_({...source,reportId:'rsd-2'}),h);assert.throws(()=>ctx.rsdPassageContentHash_({reportId:'rsd-1'}),/PASSAGEM_CONTENT_CONFLICT/);assert.equal(ctx.rsdPassageContentHash_({...source,generatedAt:'different',centralStatus:'PASSAGEM_DISPONIVEL'}),h)});
check('history only verified ancestors, sorted and no mutation',()=>{ctx.rsdOperationAncestorIndex_=()=>({'rsd-2':{segmento:2},'rsd-1':{segmento:1}});ctx.rsdGet_=id=>({...structuredClone(source),reportId:id});const row={REPORT_ID:'rsd-3',BATALHAO:'BPRv',COMPANHIA:'1 CPRv',SEGMENTO:3};const out=ctx.rsdPassageHistory_(row);assert.equal(out.complete,true);assert.deepEqual(Array.from(out.items,x=>x.reportId),['rsd-1','rsd-2']);assert.equal(out.items[0].producao.abordagens.pessoas,12);assert.equal(out.items[0].ocorrencias[0].id,'bo-1');assert.equal(out.items[0].observacoes,source.observacoes);assert.equal(Object.hasOwn(row,'producao'),false);ctx.rsdGet_=id=>id==='rsd-2'?{reportId:id,structuralDegraded:true}:source;const missing=ctx.rsdPassageHistory_(row);assert.equal(missing.complete,false);assert.equal(missing.items.length,1);assert.equal(missing.unavailable[0],'rsd-2')});
const base={state:{reportId:'rco-a',guarnicoes:{base:{metrics:{a:12},ocorrencias:[{id:'bo'}]}}},operacoes:[{id:'op'}],observacoes:'anterior',cpu:[{nome:'CPU1'}]};
const pending=()=>({...structuredClone(base),auditoria:{passagens:[{id:'pass-a',slot:1,reportId:'rco-a',status:'AGUARDANDO_RECEBIMENTO'}],snapshots:{cpu1AtPassage:structuredClone(base)}}});
check('RCO first passage rejects erased content even if new snapshot is equally blank',()=>{const x=pending();x.operacoes=[];x.auditoria.snapshots.cpu1AtPassage.operacoes=[];assert.throws(()=>ctx.rcoGuardPreviousPassages_(base,x,'rco-a'),/RCO_PASSAGE_HISTORY_CONFLICT/);assert.doesNotThrow(()=>ctx.rcoGuardPreviousPassages_(base,pending(),'rco-a'))});
check('RCO reception preserves live fields while permitting new responsible',()=>{const old=pending(),next=structuredClone(old);next.auditoria.passagens[0].status='RECEBIDA';next.cpu.push({nome:'CPU2'});assert.doesNotThrow(()=>ctx.rcoGuardPreviousPassages_(old,next,'rco-a'));next.state.guarnicoes.base.metrics.a=0;assert.throws(()=>ctx.rcoGuardPreviousPassages_(old,next,'rco-a'),/RCO_PASSAGE_HISTORY_CONFLICT/);const erased=structuredClone(old);erased.auditoria.passagens[0].status='RECEBIDA';erased.observacoes='';assert.throws(()=>ctx.rcoGuardPreviousPassages_(old,erased,'rco-a'),/RCO_PASSAGE_HISTORY_CONFLICT/)});
check('ordinary RCO edits remain allowed outside delivery/receipt',()=>{const prev=pending();prev.auditoria.passagens[0].status='RECEBIDA';const next=structuredClone(prev);next.operacoes=[];assert.doesNotThrow(()=>ctx.rcoGuardPreviousPassages_(prev,next,'rco-a'))});
(async()=>{
for(const file of ['relatorio_servico_diario.html','relatorio_servico_diario_ios.html']){
 const html=read(file),a=slice(html,'  function rsdPassageStableJson(','  function rsdPassageHistoryHtml(');
 const c={window:{crypto:crypto.webcrypto},crypto:crypto.webcrypto,TextEncoder};vm.createContext(c);vm.runInContext(a,c);
 assert.equal(await c.rsdPassageContentHash(source),ctx.rsdPassageContentHash_(source));n++;console.log('PASS '+file+' SHA-256 proof matches GAS');
 const h=slice(html,'  function rsdPassageHistoryHtml(','  async function loadRsdPassageHistory(');
 const d={escFlow:x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),PRODUCAO:[['abordagens','Abordagens',[['pessoas','Pessoas']]]]};vm.createContext(d);vm.runInContext(h,d);
 check(file+' shows actual prior data, warns on incomplete history, escapes user text',()=>{const out=d.rsdPassageHistoryHtml({complete:false,expected:2,items:[{...source,segmento:1,observacoes:'<script>alert(1)</script>'}]});assert(out.includes('Historico incompleto'));assert(out.includes('Pessoas'));assert(out.includes('12'));assert(out.includes('FICTICIO'));assert(out.includes('&lt;script&gt;'));assert(!out.includes('<script>'));});
 check(file+' history is read-only and kept out of editable payload',()=>{assert(html.includes("includePassageHistory:'1'"));assert(html.includes("pass.conteudoOrigemHash=await rsdPassageContentHash(p)"));assert(html.includes('Recebimento bloqueado'));assert(!html.includes('p.producao=src.producao'));assert(!html.includes('p.historicoPassagens=hist'));});
 const scripts=/<script\b([^>]*)>([\s\S]*?)<\/script>/gi;let m;while((m=scripts.exec(html)))if(!/\bsrc\s*=/.test(m[1])&&!/type\s*=\s*['"](?:application\/json|application\/ld\+json)/i.test(m[1]))new vm.Script(m[2],{filename:file});
}
console.log('TOTAL '+n+' PASS; synthetic fixtures only');
})().catch(e=>{console.error(e);process.exitCode=1});
