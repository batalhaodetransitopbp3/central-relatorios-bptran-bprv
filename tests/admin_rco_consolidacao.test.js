'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('apps_script_v10.gs','utf8'),mirror=fs.readFileSync('gas_deploy/Código.js','utf8');
const start=source.indexOf('function adminRcoEligibility_('),end=source.indexOf('function adminRcoPlan_(',start);
const ctx={dateText_:x=>x,strictYmdDate_:x=>/^\d{4}-\d{2}-\d{2}$/.test(x)?x:'',addCalendarDaysYmd_:(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10),operationalServiceDate_:d=>new Date(d.getTime()-10*3600000).toISOString().slice(0,10)};
vm.createContext(ctx);vm.runInContext(source.slice(start,end),ctx);
function fixture(){const row={RCO_REPORT_ID:'r',DATA_SERVICO:'2026-12-09',BATALHAO:'BPRv',COMPANHIA:'3ª CPRv',STATUS:'EM_ANDAMENTO',PDF_GERADO:'SIM'},rco={state:{reportId:'r',guarnicoes:{a:{id:'a',nome:'BST 01',viatura:'8722',metrics:{m:1}}}},unidade:{batalhao:'BPRv',companhia:'3ª CPRv'},periodo:{inicio:'2026-12-09',termino:'2026-12-10'},rcoOrigens:[{rsdReportId:'a',serviceId:'s',segmento:1,versao:2,draftRevision:3,guarnicao:'BST 01',status:'DEFERIDO'}]},rsds=[{REPORT_ID:'a',SERVICE_ID:'s',SEGMENTO:1,VERSAO:2,DRAFT_REVISION:3,GUARNICAO:'BST 01',STATUS:'DEFERIDO'}];return {row,rco,rsds}}
function check(f){return ctx.adminRcoEligibility_(f.row,f.rco,f.rsds,[],Date.parse('2026-12-12T14:00:00Z'))}
test('eligible settled RCO, mirror exact',()=>{assert.equal(mirror,source);assert.equal(check(fixture()).eligible,true)});
test('reject empty, missing RSD, stale, passage, active lease and missing VTR',()=>{for(const mutate of [f=>f.rco.rcoOrigens=[],f=>f.rsds.push({...f.rsds[0],REPORT_ID:'b'}),f=>f.rsds[0].DRAFT_REVISION=4,f=>f.rsds[0].STATUS='PASSAGEM_DISPONIVEL',f=>f.row.EDIT_LEASE_UNTIL='2026-12-13T00:00:00Z',f=>f.rco.state.guarnicoes.a.viatura='']){const f=fixture();mutate(f);assert.equal(check(f).eligible,false)}});
test('no PDF is not fabricated, remains eligible only for P3',()=>{const f=fixture();f.row.PDF_GERADO='NAO';assert.equal(check(f).eligible,true);assert.equal(check(f).pdf,false)});
test('route requires existing command permission and revalidates under lock',()=>{assert.match(source,/action === 'admin-rco-consolidar'\) \{\s*assertToken_\(token, 'comando'\)/);assert.match(source,/admin=adminRcoPlan_\(adminRequest.request,adminRequest.actor\)/);assert.match(source,/admin.plan.pdf&&flags.pdfGerado/);assert.match(source,/rcoConsolidateDraftFingerprint_\(admin\?admin.saved:rco,reportId\)/)});

test('requires stable origin status and blocks duplicate physical RCO rows',()=>{const f=fixture();f.rco.rcoOrigens[0].status='AGUARDANDO_ANALISE';assert.equal(check(f).eligible,false);const g=fixture();assert.equal(ctx.adminRcoEligibility_(g.row,g.rco,g.rsds,[g.row,{...g.row}],Date.parse('2026-12-12')).eligible,false)});
test('legacy pending passage also blocks',()=>{const f=fixture();f.rco.auditoria={activeSlot:1,passagens:[{slot:1,status:'AGUARDANDO_RECEBIMENTO'}]};assert.equal(check(f).eligible,false)});

test('same-day closure uses canonical 07h cutoff',()=>{const f=fixture();f.row.DATA_SERVICO='2026-12-11';f.rco.periodo={inicio:'2026-12-11',termino:'2026-12-12'};assert.equal(ctx.adminRcoEligibility_(f.row,f.rco,f.rsds,[],Date.parse('2026-12-12T09:59:00Z')).eligible,false);assert.equal(ctx.adminRcoEligibility_(f.row,f.rco,f.rsds,[],Date.parse('2026-12-12T10:00:00Z')).eligible,true)});
test('reject conflicting report ID, invalid lease, leased origin and CPU in SEM_CPU mode',()=>{for(const mutate of [f=>f.rco.reportId='foreign',f=>f.row.EDIT_LEASE_UNTIL='invalid',f=>f.rsds[0].EDIT_LEASE_UNTIL='2026-12-13T00:00:00Z',f=>{f.rco.semGuarnicaoCpu=true;f.rco.state.guarnicoes.a.id='cpu'}]){const f=fixture();mutate(f);assert.equal(check(f).eligible,false)}});

test('real final entrypoint: stale preview releases lock without any audit or write',()=>{
 const begin=source.indexOf('function rcoConsolidateFinal_('),end=source.indexOf('function adminRcoFinish_(',begin);
 let locked=false,audits=0,writes=0;
 const c={LockService:{getScriptLock:()=>({waitLock(){locked=true},releaseLock(){locked=false}})},rcoPerfNew_:()=>({}),adminRcoPlan_:()=>({plan:{eligible:true,digest:'new',errors:[]},pkg:{}}),audit_:()=>audits++,rcoDraftUpsertRow_:()=>writes++};
 vm.createContext(c);vm.runInContext(source.slice(begin,end),c);
 assert.throws(()=>c.rcoConsolidateFinal_(null,{request:{digest:'old'},actor:{}}),/PLANO_DESATUALIZADO/);assert.equal(locked,false);assert.equal(audits,0);assert.equal(writes,0);
});
test('real finish routine: nonintegral never closes; confirmed PDF closes; missing PDF stays open',()=>{
 const begin=source.indexOf('function adminRcoFinish_('),end=source.indexOf('function rcoSupplementalUpsertBody_(',begin);
 function run(integral,pdf,flags){
  let closes=0,audits=[],row={STATUS:'EM_ANDAMENTO',ENCERRADO:'NAO'};
  const c={P3_SHEET_ID:'fake',sheet_:()=>({}),findOne_:()=>row,rcoConsolidateIsIntegralComplete_:()=>({complete:integral,state:'INTEGRITY_FAIL'}),rcoConsolidateFingerprint_:()=> 'fp',closeRcoDraft_:()=>{closes++;row={STATUS:'FINALIZADO',ENCERRADO:'SIM'}},audit_:(...args)=>audits.push(args)};
  vm.createContext(c);vm.runInContext(source.slice(begin,end),c);
  const a={plan:{pdf,responsavel:'ORIGINAL',digest:'d',batalhao:'BPRv',companhia:'3ª CPRv'},actor:{matricula:'000.000-0',nome:'ADMIN TESTE'}};
  const result=()=>c.adminRcoFinish_(a,{},'r',{pdfGerado:flags},{},{version:2});
  if(!integral){assert.throws(result,/nao integral/);assert.equal(closes,0);assert.equal(audits.length,0);return;}
  const out=result();assert.equal(out.encerrado,pdf&&flags);assert.equal(closes,pdf&&flags?1:0);assert.equal(audits[0][4],'ADMIN TESTE');assert.equal(audits[0][7].responsavelOriginal,'ORIGINAL');
 }
 run(false,true,true);run(true,false,true);run(true,true,false);run(true,true,true);
});
test('package projection preserves original input and identifies admin only in output',()=>{
 const begin=source.indexOf('function adminRcoBuildPackage_('),end=source.indexOf('function adminRcoEligibility_(',begin);
 const c={};vm.createContext(c);vm.runInContext(source.slice(begin,end),c);
 const r=fixture().rco;r.cpu=[{nome:'CPU ORIGINAL'}];r.responsavelRco={nome:'ORIGINAL'};r.consolidacaoResponsavel={nome:'ORIGINAL'};r.operacoes=[];r.state.guarnicoes.a.metrics={'abordagens::pessoas':12};
 const before=JSON.stringify(r);const p=c.adminRcoBuildPackage_(r,{matricula:'000.000-0',nome:'ADMIN TESTE',postoGrad:'TEN'},[]);
 assert.equal(JSON.stringify(r),before);assert.equal(p.rco.responsavelRco.nome,'ORIGINAL');assert.equal(p.rco.cpu[0].nome,'CPU ORIGINAL');assert.equal(p.rco.consolidacaoResponsavel.nome,'ADMIN TESTE');
 assert.equal(p.estatisticaP3.producao.length,48);assert.equal(p.estatisticaP3.producao.find(x=>x.indicadorCodigo==='pessoas').quantidade,12);
});
