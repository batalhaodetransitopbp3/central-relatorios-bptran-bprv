'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('apps_script_v10.gs','utf8'),mirror=fs.readFileSync('gas_deploy/Código.js','utf8');
const start=source.indexOf('function adminRcoEligibility_('),end=source.indexOf('function adminRcoPlan_(',start);
const ctx={dateText_:x=>x,strictYmdDate_:x=>/^\d{4}-\d{2}-\d{2}$/.test(x),Utilities:{formatDate:()=> '2026-12-12'}};
vm.createContext(ctx);vm.runInContext(source.slice(start,end),ctx);
function fixture(){const row={RCO_REPORT_ID:'r',DATA_SERVICO:'2026-12-09',BATALHAO:'BPRv',COMPANHIA:'3ª CPRv',STATUS:'EM_ANDAMENTO',PDF_GERADO:'SIM'},rco={state:{reportId:'r',guarnicoes:{a:{nome:'BST 01',viatura:'8722',metrics:{m:1}}}},unidade:{batalhao:'BPRv',companhia:'3ª CPRv'},periodo:{inicio:'2026-12-09',termino:'2026-12-10'},rcoOrigens:[{rsdReportId:'a',serviceId:'s',segmento:1,versao:2,draftRevision:3,guarnicao:'BST 01',status:'DEFERIDO'}]},rsds=[{REPORT_ID:'a',SERVICE_ID:'s',SEGMENTO:1,VERSAO:2,DRAFT_REVISION:3,GUARNICAO:'BST 01',STATUS:'DEFERIDO'}];return {row,rco,rsds}}
function check(f){return ctx.adminRcoEligibility_(f.row,f.rco,f.rsds,[],Date.parse('2026-12-12T14:00:00Z'))}
test('eligible settled RCO, mirror exact',()=>{assert.equal(mirror,source);assert.equal(check(fixture()).eligible,true)});
test('reject empty, missing RSD, stale, passage, active lease and missing VTR',()=>{for(const mutate of [f=>f.rco.rcoOrigens=[],f=>f.rsds.push({...f.rsds[0],REPORT_ID:'b'}),f=>f.rsds[0].DRAFT_REVISION=4,f=>f.rsds[0].STATUS='PASSAGEM_DISPONIVEL',f=>f.row.EDIT_LEASE_UNTIL='2026-12-13T00:00:00Z',f=>f.rco.state.guarnicoes.a.viatura='']){const f=fixture();mutate(f);assert.equal(check(f).eligible,false)}});
test('no PDF is not fabricated, remains eligible only for P3',()=>{const f=fixture();f.row.PDF_GERADO='NAO';assert.equal(check(f).eligible,true);assert.equal(check(f).pdf,false)});
test('route requires existing command permission and revalidates under lock',()=>{assert.match(source,/action === 'admin-rco-consolidar'\) \{\s*assertToken_\(token, 'comando'\)/);assert.match(source,/admin=adminRcoPlan_\(adminRequest.request,adminRequest.actor\)/);assert.match(source,/admin.plan.pdf&&flags.pdfGerado/);assert.match(source,/rcoConsolidateDraftFingerprint_\(admin\?admin.saved:rco,reportId\)/)});

test('requires stable origin status and blocks duplicate physical RCO rows',()=>{const f=fixture();f.rco.rcoOrigens[0].status='AGUARDANDO_ANALISE';assert.equal(check(f).eligible,false);const g=fixture();assert.equal(ctx.adminRcoEligibility_(g.row,g.rco,g.rsds,[g.row,{...g.row}],Date.parse('2026-12-12')).eligible,false)});
test('legacy pending passage also blocks',()=>{const f=fixture();f.rco.auditoria={activeSlot:1,passagens:[{slot:1,status:'AGUARDANDO_RECEBIMENTO'}]};assert.equal(check(f).eligible,false)});
