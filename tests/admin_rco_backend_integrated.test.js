'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const source=fs.readFileSync('apps_script_v10.gs','utf8');
function sandbox(pdf=true){
 const id='cpu-synthetic',date='2026-01-01',u={batalhao:'BPRv',companhia:'3ª CPRv',companhiaNumero:3};
 const rco={unidade:u,periodo:{inicio:date,termino:'2026-01-02',horario:'07:00 às 07:00'},state:{reportId:id,guarnicoes:{a:{id:'a',nome:'BST 01',viatura:'TESTE',metrics:{'abordagens::pessoas':12}}}},rcoOrigens:[{rsdReportId:'rsd-test',serviceId:'svc-test',segmento:1,versao:2,draftRevision:3,guarnicao:'BST 01',status:'DEFERIDO'}],operacoes:[],arvc:[],cpu:[{nome:'ORIGINAL'}],responsavelRco:{nome:'ORIGINAL'},consolidacaoResponsavel:{nome:'ORIGINAL'},observacoes:'TEXTO ORIGINAL'};
 const db={},writes=[],locks={active:false},clone=o=>JSON.parse(JSON.stringify(o));
 const dbAdd=(name,row)=>(db[name]??=[]).push(clone(row));
 dbAdd('MILITARES',{MATRICULA:'000.000-0',NOME:'ADMIN TESTE',POSTO_GRAD:'TEN'});
 dbAdd('RCO_RASCUNHOS',{RCO_REPORT_ID:id,DATA_SERVICO:date,BATALHAO:u.batalhao,COMPANHIA:u.companhia,STATUS:'EM_ANDAMENTO',RESPONSAVEL_NOME:'ORIGINAL',REVISAO:7,PAYLOAD_JSON:JSON.stringify(rco),PAYLOAD_HASH:'test',PDF_GERADO:pdf?'SIM':'NAO',P3_CONSOLIDADO:'NAO',P3_CONSOLIDATE_INTEGRAL:'NAO',ENCERRADO:'NAO'});
 dbAdd('RSD',{REPORT_ID:'rsd-test',DATA_SERVICO:date,BATALHAO:u.batalhao,COMPANHIA:u.companhia,GUARNICAO:'BST 01',GUARNICAO_TIPO:'BST',STATUS:'DEFERIDO',SERVICE_ID:'svc-test',SEGMENTO:1,VERSAO:2,DRAFT_REVISION:3,PAYLOAD_HASH:'rsd-hash',REVIEW_STATUS:'DEFERIDO'});
 dbAdd('PRODUCAO',{REPORT_ID:'other',REGISTRO_ID:'other-prod',QUANTIDADE:99});
 const s={console,Session:{getScriptTimeZone:()=> 'America/Fortaleza'},Utilities:{DigestAlgorithm:{MD5:'md5',SHA_256:'sha256'},Charset:{UTF_8:'utf8'},computeDigest:(alg,t)=>Array.from(crypto.createHash(alg).update(String(t)).digest()),formatDate:(d,tz,fmt)=>{const z=new Date(d.getTime()-(tz==='UTC'?0:3*3600000));return fmt==='H'?String(z.getUTCHours()):z.toISOString().slice(0,10)},getUuid:()=>crypto.randomUUID()},LockService:{getScriptLock:()=>({waitLock(){assert.equal(locks.active,false);locks.active=true},releaseLock(){locks.active=false}})}};
 vm.createContext(s);vm.runInContext(source,s);
 // Replace only the Sheets I/O boundary. All domain, projection, lock,
 // eligibility, resolver, marker, fingerprint and closure functions remain real.
 const rows=name=>db[name]??(db[name]=[]);
 const write=(name,action)=>writes.push({name,action});
 Object.assign(s,{
  sheet_:(_,name)=>name,sheetOrCreate_:(_,name)=>name,ensureHeaders_:()=>[],
  objects_:name=>clone(rows(name)),objectsFields_:(name,fields)=>clone(rows(name).map(x=>Object.fromEntries(fields.filter(k=>k in x).map(k=>[k,x[k]])))),
  findOne_:(name,k,id)=>{const x=rows(name).find(x=>String(x[k])===String(id));return x?clone(x):null},
  upsert_:(name,k,id,row)=>{const a=rows(name),i=a.findIndex(x=>String(x[k])===String(id));if(i<0)a.push(clone(row));else a[i]=clone(row);write(name,'upsert')},
  append_:(name,row)=>{rows(name).push(clone(row));write(name,'append')},
  rcoDeleteWhereFast_:(name,k,id)=>{db[name]=rows(name).filter(x=>String(x[k])!==String(id));write(name,'delete')},
  rcoAppendRows_:(name,a)=>{if(a.length){rows(name).push(...clone(a));write(name,'appendRows')}},
  rcoCountWhere_:(name,k,id)=>rows(name).filter(x=>String(x[k])===String(id)).length,
  rcoLoadIndex_:(name,k)=>{const list=clone(rows(name)).map((x,i)=>({...x,_row:i+2}));return {sheet:name,keyField:k,list,byKey:Object.fromEntries(list.map(x=>[String(x[k]),x])),pendingUpserts:{},pendingAppendsByKey:{},pendingAppends:[]}},
  rcoIndexFlush_:idx=>{for(const x of [...Object.values(idx.pendingUpserts||{}),...Object.values(idx.pendingAppendsByKey||{})])s.upsert_(idx.sheet,idx.keyField,x[idx.keyField],x);idx.pendingUpserts={};idx.pendingAppendsByKey={};idx.pendingAppends=[]}
 });
 const request={reportId:id,data:date,batalhao:u.batalhao,companhia:u.companhia,autorMatricula:'000.000-0'};
 return {s,db,writes,locks,request,rco,id,preview:()=>s.adminRcoConsolidar_({...request,dryRun:true}),apply:digest=>s.adminRcoConsolidar_({...request,dryRun:false,digest,motivo:'TESTE SINTETICO',confirmacao:'CONSOLIDAR_RCO'})};
}
test('actual backend: full administrative consolidation + closure with PDF; foreign records preserved',()=>{
 const f=sandbox();const p=f.preview();assert.equal(p.plan.eligible,true,JSON.stringify(p.plan));assert.equal(f.writes.length,0);
 const r=f.apply(p.plan.digest);assert.equal(r.encerrado,true);assert.equal(f.locks.active,false);
 const draft=f.db.RCO_RASCUNHOS[0],saved=JSON.parse(draft.PAYLOAD_JSON);
 assert.equal(draft.STATUS,'FINALIZADO');assert.equal(draft.P3_CONSOLIDATE_INTEGRAL,'SIM');assert.equal(saved.responsavelRco.nome,'ORIGINAL');assert.equal(saved.observacoes,'TEXTO ORIGINAL');
 assert.equal(f.db.RCO[0].CONSOLIDADOR_NOME,'ADMIN TESTE');assert.equal(f.db.PRODUCAO.filter(x=>x.REPORT_ID===f.id).length,49);assert.equal(f.db.PRODUCAO.find(x=>x.REPORT_ID==='other').QUANTIDADE,99);
 assert.equal(f.db.PRODUCAO.find(x=>x.REPORT_ID===f.id&&x.INDICADOR_CODIGO==='pessoas').QUANTIDADE,12);
 assert.equal(f.db.RSD[0].STATUS,'INCLUIDO_RCO');assert.equal(f.db.RSD[0].RCO_REPORT_ID,f.id);assert.equal(f.db.RCO_ORIGENS.length,1);
 assert.ok(f.db.AUDITORIA_VERSOES.some(x=>x.ACAO==='ADMIN_CONSOLIDADO_ENCERRADO'));
});
test('actual backend: no PDF means integral P3 but no closure',()=>{
 const f=sandbox(false),p=f.preview();assert.equal(p.plan.eligible,true,JSON.stringify(p.plan));const r=f.apply(p.plan.digest);assert.equal(r.encerrado,false);assert.equal(f.db.RCO_RASCUNHOS[0].STATUS,'EM_ANDAMENTO');assert.equal(f.db.RCO_RASCUNHOS[0].PDF_GERADO,'NAO');assert.equal(f.db.RCO_RASCUNHOS[0].P3_CONSOLIDATE_INTEGRAL,'SIM');
});
test('actual backend: pending source after preview makes zero writes',()=>{
 const f=sandbox(),p=f.preview();assert.equal(p.plan.eligible,true);f.db.RSD[0].STATUS='AGUARDANDO_ANALISE';assert.throws(()=>f.apply(p.plan.digest),/PLANO_DESATUALIZADO/);assert.equal(f.writes.length,0);assert.equal(f.locks.active,false);
});

test('actual backend: simulated failure after production write cannot close or mark integral',()=>{
 const f=sandbox(),p=f.preview();assert.equal(p.plan.eligible,true);const append=f.s.rcoAppendRows_;
 f.s.rcoAppendRows_=(sheet,rows,perf)=>{if(sheet==='RCO_ORIGENS')throw Error('simulated write interruption');return append(sheet,rows,perf)};
 assert.throws(()=>f.apply(p.plan.digest),/simulated write interruption/);
 const d=f.db.RCO_RASCUNHOS[0];assert.equal(d.STATUS,'EM_ANDAMENTO');assert.equal(d.P3_CONSOLIDATE_INTEGRAL,'NAO');assert.equal(d.ENCERRADO,'NAO');assert.equal(f.locks.active,false);
 assert.ok(!f.db.AUDITORIA_VERSOES.some(x=>x.ACAO==='ADMIN_CONSOLIDADO_ENCERRADO'));
 assert.equal(f.preview().plan.eligible,false);
});

test('actual backend: foreign-date operation in saved RCO cannot be reassigned or consolidated',()=>{
 const f=sandbox(),draft=f.db.RCO_RASCUNHOS[0],r=JSON.parse(draft.PAYLOAD_JSON);
 r.operacoes=[{id:'op-previous-day',guarnicao:'GTTRAN 01',nome:'OPERACAO FICTICIA',knownPodFingerprint:'test',knownOperationVersion:'1'}];
 draft.PAYLOAD_JSON=JSON.stringify(r);
 f.db.OPERACOES=[{REGISTRO_ID:'op-previous-day',DATA:'2025-12-31',BATALHAO:'BPRv',COMPANHIA:'3ª CPRv',STATUS_REGISTRO:'OPERACAO_FINALIZADA',RSD_REPORT_ID:'rsd-previous',SERVICE_ID:'svc-previous'}];
 f.db.POD_EXECUCAO=[{REGISTRO_ID:'op-previous-day',RCO_REPORT_ID:'cpu-previous',DATA:'2025-12-31',BATALHAO:'BPRv',COMPANHIA:'3ª CPRv',GUARNICAO:'GTTRAN 01'}];
 const before=JSON.stringify(f.db.OPERACOES),beforePod=JSON.stringify(f.db.POD_EXECUCAO);
 const p=f.preview();assert.equal(p.plan.eligible,false,JSON.stringify(p.plan));assert.match(p.plan.errors.join(';'),/RCO_OPERATION_CONFLICT|RCO_POD_CONFLICT/);
 assert.throws(()=>f.apply(p.plan.digest),/PLANO_DESATUALIZADO/);assert.equal(f.writes.length,0);assert.equal(JSON.stringify(f.db.OPERACOES),before);assert.equal(JSON.stringify(f.db.POD_EXECUCAO),beforePod);
});

test('foreign operation repair: exact reference only, original records untouched, PDF invalidated and full snapshot retained',()=>{
 const f=sandbox(),draft=f.db.RCO_RASCUNHOS[0],r=JSON.parse(draft.PAYLOAD_JSON),oid='op-foreign',owner='cpu-foreign',rid='rsd-foreign',date='2025-12-31';
 f.db.OPERACOES=[{REGISTRO_ID:oid,DATA:date,BATALHAO:'BPRv',COMPANHIA:'3ª CPRv',GUARNICAO_RESPONSAVEL:'GTTRAN 01',OPERACAO:'TESTE',STATUS_REGISTRO:'OPERACAO_FINALIZADA',OP_WRITE_STATUS:'COMPLETE',RSD_REPORT_ID:rid,VERSAO_ORIGEM:1}];
 f.db.POD_EXECUCAO=[{REGISTRO_ID:oid,RCO_REPORT_ID:owner,DATA:date,BATALHAO:'BPRv',COMPANHIA:'3ª CPRv',GUARNICAO:'GTTRAN 01'}];
 f.db.RCO=[{REPORT_ID:owner,DATA_SERVICO:date,BATALHAO:'BPRv',COMPANHIA:'3ª CPRv',STATUS:'ATIVO'}];
 f.db.RSD.push({REPORT_ID:rid,DATA_SERVICO:date,BATALHAO:'BPRv',COMPANHIA:'3ª CPRv',STATUS:'INCLUIDO_RCO'});
 r.operacoes=[{id:oid,guarnicao:'GTTRAN 01',knownOperationVersion:'1',knownPodFingerprint:f.s.operationPodFingerprint_(f.db.POD_EXECUCAO[0])}];
 r.state.rcoLinkedRecords=[{id:oid,kind:'operacao'}];r.state.importedRecordIds=[oid,'keep'];r.state.importedReportIds=[oid,'keep'];
 draft.PAYLOAD_JSON=JSON.stringify(r);draft.PAYLOAD_HASH=f.s.hash_(draft.PAYLOAD_JSON);
 const before=JSON.stringify([f.db.OPERACOES,f.db.POD_EXECUCAO,f.db.RCO,f.db.RSD,f.db.PRODUCAO]);
 const request={...f.request,operationId:oid};const p=f.s.adminRcoForeignOperationRepair_({...request,dryRun:true}).plan;
 assert.equal(p.eligible,true,JSON.stringify(p));assert.equal(f.writes.length,0);
 const out=f.s.adminRcoForeignOperationRepair_({...request,dryRun:false,digest:p.digest,motivo:'TESTE',confirmacao:'REMOVER_REFERENCIA_FORA_DATA'});assert.equal(out.revision,8);
 const saved=f.db.RCO_RASCUNHOS[0],v=JSON.parse(saved.PAYLOAD_JSON);
 assert.equal(saved.PDF_GERADO,'NAO');assert.equal(saved.RESPONSAVEL_NOME,'ORIGINAL');assert.equal(v.operacoes.length,0);assert.deepEqual(v.state.importedRecordIds,['keep']);assert.deepEqual(v.state.importedReportIds,['keep']);assert.equal(v.state.rcoLinkedRecords.length,0);
 assert.equal(JSON.stringify(v.state.guarnicoes),JSON.stringify(r.state.guarnicoes));assert.equal(JSON.stringify([f.db.OPERACOES,f.db.POD_EXECUCAO,f.db.RCO,f.db.RSD,f.db.PRODUCAO]),before);
 assert.equal(JSON.parse(f.db.AUDITORIA_VERSOES[0].SNAPSHOT_JSON).originalPayload.operacoes[0].id,oid);
 assert.throws(()=>f.s.adminRcoForeignOperationRepair_({...request,dryRun:false,digest:p.digest,motivo:'TESTE',confirmacao:'REMOVER_REFERENCIA_FORA_DATA'}),/PLANO_DESATUALIZADO/);
});

function passageFixture(){
 const f=sandbox(false),row=f.db.RCO_RASCUNHOS[0],r=JSON.parse(row.PAYLOAD_JSON),child=f.db.RSD[0];
 child.SEGMENTO=2;child.RSD_ANTERIOR_ID='rsd-parent';child.PASSAGEM_ORIGEM_ID='pass-1';
 const parent={...child,REPORT_ID:'rsd-parent',STATUS:'ENCERRADO_PASSAGEM',SEGMENTO:1,RSD_ANTERIOR_ID:'',PASSAGEM_ORIGEM_ID:''};
 f.db.RSD.push(parent);
 r.rcoOrigens[0].segmento=2;
 r.rcoOrigens.unshift({...r.rcoOrigens[0],rsdReportId:'rsd-parent',segmento:1,status:'ENCERRADO_PASSAGEM'});
 row.PAYLOAD_JSON=JSON.stringify(r);
 f.db.PASSAGENS_SERVICO=[{PASSAGEM_ID:'pass-1',STATUS:'RECEBIDA',SERVICE_ID:child.SERVICE_ID,RSD_ORIGEM_ID:'rsd-parent',RSD_DESTINO_ID:child.REPORT_ID,RSD_ANTERIOR_ID:'rsd-parent',SEGMENTO_ORIGEM:1,SEGMENTO_DESTINO:2,BATALHAO:child.BATALHAO,COMPANHIA:child.COMPANHIA,GUARNICAO:child.GUARNICAO,DATA_SERVICO:child.DATA_SERVICO}];
 return f;
}
test('received passage: both segments are included; historical status and production are preserved',()=>{
 const f=passageFixture(),p=f.preview();assert.equal(p.plan.eligible,true,JSON.stringify(p.plan));
 const out=f.apply(p.plan.digest);assert.equal(out.p3Consolidado,true);
 assert.equal(f.db.RSD.find(x=>x.REPORT_ID==='rsd-parent').STATUS,'ENCERRADO_PASSAGEM');
 assert.equal(f.db.RCO_ORIGENS.length,2);
 assert.equal(f.db.RCO[0].QUANTIDADE_GUARNICOES,1);
 assert.equal(f.db.PRODUCAO.filter(x=>x.REPORT_ID===f.id).length,49);
});
test('received passage must be canonical: reject wrong date/unit, unreceived or missing segment',()=>{
 for(const mutate of [
  f=>f.db.PASSAGENS_SERVICO[0].DATA_SERVICO='2026-01-02',
  f=>f.db.PASSAGENS_SERVICO[0].COMPANHIA='OTHER',
  f=>f.db.PASSAGENS_SERVICO[0].STATUS='AGUARDANDO_RECEBIMENTO',
  f=>f.db.RSD[0].STATUS='AGUARDANDO_ANALISE',
  f=>f.db.PASSAGENS_SERVICO[0].RSD_DESTINO_ID='other',
  f=>f.db.PASSAGENS_SERVICO=[]
 ]){const f=passageFixture();mutate(f);const p=f.preview();assert.equal(p.plan.eligible,false);assert.match(p.plan.errors.join(';'),/RSD_PENDENTE/);assert.equal(f.writes.length,0);}
});

test('audited review of unchanged snapshot is accepted without modifying saved source',()=>{
 const f=passageFixture(),d=f.db.RCO_RASCUNHOS[0],r=JSON.parse(d.PAYLOAD_JSON),o=r.rcoOrigens[1],x=f.db.RSD[0];
 Object.assign(o,{status:'AGUARDANDO_ANALISE',data:x.DATA_SERVICO,batalhao:x.BATALHAO,companhia:x.COMPANHIA,snapshotAt:'2026-01-02T10:00:00Z'});
 Object.assign(x,{STATUS:'DEFERIDO_COM_RESSALVAS',REVIEW_STATUS:'DEFERIDO_COM_RESSALVAS',REVIEW_AUTOR_MATRICULA:'000.000-0',REVIEW_AUTOR_NOME:'ADMIN TESTE',REVIEW_EM:'2026-01-03T10:00:00Z'});
 d.PAYLOAD_JSON=JSON.stringify(r);
 const p=f.preview();assert.equal(p.plan.eligible,true,JSON.stringify(p.plan));assert.equal(p.plan.reviewMetadataUpdates.length,1);assert.equal(f.writes.length,0);
 const out=f.apply(p.plan.digest);assert.equal(out.p3Consolidado,true);
 assert.equal(JSON.parse(f.db.RCO_RASCUNHOS[0].PAYLOAD_JSON).rcoOrigens[1].status,'AGUARDANDO_ANALISE');
 assert.equal(f.db.RCO_ORIGENS.find(x=>x.RSD_REPORT_ID==='rsd-test').STATUS_ORIGEM,'DEFERIDO_COM_RESSALVAS');
});
test('status reconciliation rejects changed version, missing review identity and wrong scope',()=>{
 for(const change of [
  (o,x)=>x.DRAFT_REVISION++,
  (o,x)=>x.REVIEW_AUTOR_MATRICULA='',
  (o,x)=>o.companhia='foreign',
  (o,x)=>x.REVIEW_EM='2026-01-01T10:00:00Z'
 ]){const f=passageFixture(),d=f.db.RCO_RASCUNHOS[0],r=JSON.parse(d.PAYLOAD_JSON),o=r.rcoOrigens[1],x=f.db.RSD[0];Object.assign(o,{status:'AGUARDANDO_ANALISE',data:x.DATA_SERVICO,batalhao:x.BATALHAO,companhia:x.COMPANHIA,snapshotAt:'2026-01-02T10:00:00Z'});Object.assign(x,{STATUS:'DEFERIDO',REVIEW_STATUS:'DEFERIDO',REVIEW_AUTOR_MATRICULA:'000.000-0',REVIEW_AUTOR_NOME:'ADMIN TESTE',REVIEW_EM:'2026-01-03T10:00:00Z'});change(o,x);d.PAYLOAD_JSON=JSON.stringify(r);const p=f.preview();assert.equal(p.plan.eligible,false);assert.equal(f.writes.length,0);}
});

test('header counts same service and team once, retains separate services and legacy origins',()=>{
 const f=sandbox();
 const a={serviceId:'s1',guarnicao:'BASE 01',segmento:1};
 assert.equal(f.s.rcoConsolidateCountGuarnicoes_([a,{...a,guarnicao:' base 01 ',segmento:2},{...a,serviceId:'s2'}, {guarnicao:'BASE 02'}]),3);
 assert.equal(f.s.rcoConsolidateCountGuarnicoes_([{},{}]),2);
 assert.equal(f.s.rcoConsolidateCountGuarnicoes_([]),0);
});

function existingP3Fixture(){
 const f=sandbox(false),d=f.db.RCO_RASCUNHOS[0],r=JSON.parse(d.PAYLOAD_JSON);
 Object.assign(r.rcoOrigens[0],{data:d.DATA_SERVICO,batalhao:d.BATALHAO,companhia:d.COMPANHIA});
 d.PAYLOAD_JSON=JSON.stringify(r);
 f.s.adminRcoRowsByOwner_=(name,field,id)=>JSON.parse(JSON.stringify((f.db[name]||[]).filter(x=>String(x[field])===String(id))));
 const p=f.preview();assert.equal(p.plan.eligible,true,JSON.stringify(p.plan));
 assert.equal(f.apply(p.plan.digest).p3Consolidado,true);
 const live=f.db.RSD[0];assert.equal(live.STATUS,'INCLUIDO_RCO');
 f.db.MILITARES.push({MATRICULA:'111.111-1',NOME:'ADMIN SEGUNDO',POSTO_GRAD:'TEN'});
 f.request.autorMatricula='111.111-1';
 const saved=f.db.RCO_RASCUNHOS[0];saved.PDF_GERADO='SIM';saved.PDF_GERADO_EM='2026-01-04T12:00:00Z';
 f.writes.length=0;
 return f;
}
test('existing integral P3: accept historical review status only for verified inclusion; close without replay of previous consolidator or production',()=>{
 const f=existingP3Fixture(),before=JSON.stringify([f.db.PRODUCAO,f.db.RCO_ORIGENS,f.db.RCO,f.db.RSD]);
 const p=f.preview();assert.equal(p.plan.eligible,true,JSON.stringify(p.plan));assert.equal(p.plan.alreadyIntegral,true);assert.equal(p.plan.confirmedPriorInclusions.length,1);assert.equal(f.writes.length,0);
 const r=f.apply(p.plan.digest);assert.equal(r.encerrado,true);assert.equal(r.idempotent,true);
 assert.equal(JSON.stringify([f.db.PRODUCAO,f.db.RCO_ORIGENS,f.db.RCO,f.db.RSD]),before);
 assert.equal(f.db.RCO[0].CONSOLIDADOR_NOME,'ADMIN TESTE');assert.ok(f.db.AUDITORIA_VERSOES.some(x=>x.ACAO==='ADMIN_CONSOLIDADO_ENCERRADO'&&x.RESPONSAVEL_NOME==='ADMIN SEGUNDO'));
});
test('existing P3 fails closed on stale versions, unrelated linkage, incorrect origin or altered production even with matching count',()=>{
 for(const mutate of [
  f=>f.db.RSD[0].DRAFT_REVISION++,
  f=>f.db.RSD[0].RCO_REPORT_ID='other',
  f=>f.db.RCO_ORIGENS[0].STATUS_ORIGEM='DEFERIDO_COM_RESSALVAS',
  f=>f.db.RCO_ORIGENS[0].REMOVIDO_EM='2026-01-05T12:00:00Z',
  f=>f.db.PRODUCAO.find(x=>x.REPORT_ID===f.id&&x.INDICADOR_CODIGO==='pessoas').QUANTIDADE=13,
  f=>f.db.RCO_RASCUNHOS[0].P3_CONSOLIDATE_FP='not-same'
 ]){const f=existingP3Fixture(),p=f.preview();assert.equal(p.plan.eligible,true,JSON.stringify(p.plan));mutate(f);const q=f.preview();assert.equal(q.plan.eligible,false,JSON.stringify(q.plan));assert.throws(()=>f.apply(p.plan.digest),/PLANO_DESATUALIZADO/);assert.equal(f.writes.length,0);}
});


// New-team administrative incorporation: fixtures are entirely synthetic.
function incorporationFixture(){
 const f=sandbox(),d=f.db.RCO_RASCUNHOS[0],r=JSON.parse(d.PAYLOAD_JSON),u=r.unidade;
 r.state.importedReportIds=['rsd-test'];r.state.importedRecordIds=[];r.state.rcoLinkedRecords=[];r.rcoCloudPayloads={};
 d.PAYLOAD_JSON=JSON.stringify(r);d.PAYLOAD_HASH=f.s.hash_(d.PAYLOAD_JSON);
 const p={schema:'pmpb-transito-servico-diario-v2',reportId:'rsd-new',unidade:u,servico:{data:'2026-01-01'},guarnicao:{nome:'BST 02',viatura:'TESTE 2',responsavel:'OUTRO',matricula:'222.222-2'},serviceId:'svc-new',segmento:1,draftRevision:4,generatedAt:'2026-01-01T12:00:00Z',producao:{abordagens:{pessoas:7},notificacoes:{'art-165':1,'demais-aits-com-abordagem':2,'total-aits':3}},alteracoes:{viatura:'TEXTO FICTICIO'},observacoes:'NOTA FICTICIA',ocorrencias:[{id:'oc-new',tipo:'TCO',numeroTco:'TCO-TESTE',descricao:'DESCRICAO FICTICIA'}],tcos:[{id:'tco-new',numeroTco:'TCO-TESTE'}],operacoes:[],arvc:[],fisco:[]};
 const sd={REPORT_ID:p.reportId,DATA_SERVICO:'2026-01-01',BATALHAO:u.batalhao,COMPANHIA:u.companhia,GUARNICAO:'BST 02',STATUS:'DEFERIDO',SERVICE_ID:p.serviceId,SEGMENTO:1,VERSAO:2,DRAFT_REVISION:4,PAYLOAD_JSON:JSON.stringify(p),PAYLOAD_HASH:f.s.hash_(JSON.stringify(p))};
 f.db.RSD.push(sd);
 const req={...f.request,rsdReportId:p.reportId};
 const refresh=()=>{sd.PAYLOAD_JSON=JSON.stringify(p);sd.PAYLOAD_HASH=f.s.hash_(sd.PAYLOAD_JSON);};
 return Object.assign(f,{d,r,p,sd,req,refresh,ipreview:()=>f.s.adminRcoIncorporarRsd_({...req,dryRun:true}).plan,iapply:digest=>f.s.adminRcoIncorporarRsd_({...req,dryRun:false,digest,motivo:'INTERVENCAO SINTETICA',confirmacao:'INCORPORAR_RSD'})});
}
test('admin incorporation: add only new team, original owner, full source and audit kept, old PDF invalidated; no P3 or RSD writes',()=>{
 const f=incorporationFixture(),before=JSON.stringify([f.db.RSD,f.db.PRODUCAO,f.db.RCO||[]]),pre=f.ipreview();
 assert.equal(pre.eligible,true,JSON.stringify(pre));assert.equal(f.writes.length,0);
 const ans=f.iapply(pre.digest),row=f.db.RCO_RASCUNHOS[0],r=JSON.parse(row.PAYLOAD_JSON),g=r.state.guarnicoes['bst-02'];
 assert.equal(ans.revision,8);assert.equal(row.PDF_GERADO,'NAO');assert.equal(row.P3_CONSOLIDADO,'NAO');assert.equal(row.RESPONSAVEL_NOME,'ORIGINAL');
 for(const k of ['cpu','observacoes','responsavelRco','consolidacaoResponsavel'])assert.deepEqual(r[k],f.r[k]);
 assert.deepEqual(r.state.guarnicoes.a,f.r.state.guarnicoes.a);assert.equal(g.metrics['abordagens::pessoas'],7);assert.equal(g.metrics['notificacoes::total-aits'],3);assert.equal(g.ocorrencias.length,1);assert.equal(g.observacoes,'[01/01/2026] NOTA FICTICIA');
 assert.deepEqual(r.rcoCloudPayloads['rsd-new'],f.p);assert.equal(r.rcoOrigens[1].status,'DEFERIDO');assert.equal(r.rcoOrigens[1].draftRevision,4);
 assert.equal(JSON.stringify([f.db.RSD,f.db.PRODUCAO,f.db.RCO||[]]),before);
 assert.equal(f.db.AUDITORIA_VERSOES[0].ACAO,'ADMIN_INCORPORACAO_RSD_SNAPSHOT');assert.deepEqual(JSON.parse(f.db.AUDITORIA_VERSOES[0].SNAPSHOT_JSON).originalPayload,f.r);
 assert.equal(f.db.AUDITORIA_VERSOES[1].ACAO,'ADMIN_RSD_INCORPORADO_RASCUNHO');assert.equal(f.db.AUDITORIA_VERSOES[1].RESPONSAVEL_NOME,'ADMIN TESTE');assert.equal(f.locks.active,false);
 assert.throws(()=>f.iapply(pre.digest),/PLANO_DESATUALIZADO/);
});
test('admin incorporation refuses changed source or RCO revision after preview, with zero writes',()=>{
 for(const mutate of [f=>{f.p.producao.abordagens.pessoas=8;f.refresh()},f=>f.sd.STATUS='AGUARDANDO_ANALISE',f=>f.d.REVISAO++]){const f=incorporationFixture(),pre=f.ipreview();assert.equal(pre.eligible,true,JSON.stringify(pre));mutate(f);assert.throws(()=>f.iapply(pre.digest),/PLANO_DESATUALIZADO/);assert.equal(f.writes.length,0);assert.equal(f.locks.active,false);}
});
test('admin incorporation blocks pending passage, active lease, concurrent team, existing P3, foreign data, incomplete source',()=>{
 for(const mutate of [f=>f.d.PASSAGEM_PENDENTE='SIM',f=>f.d.EDIT_LEASE_UNTIL='2099-01-01T00:00:00Z',f=>f.db.RSD.push({...f.sd,REPORT_ID:'rival',SERVICE_ID:'rival'}),f=>f.db.RCO=[{REPORT_ID:f.id,STATUS:'ATIVO'}],f=>{f.p.servico.data='2026-01-02';f.refresh()},f=>f.sd.PAYLOAD_HASH='wrong',f=>{f.p.draftRevision--;f.refresh()},f=>{f.r.state.guarnicoes['bst-02']={id:'bst-02',nome:'BST 02',metrics:{m:5}};f.d.PAYLOAD_JSON=JSON.stringify(f.r);f.d.PAYLOAD_HASH=f.s.hash_(f.d.PAYLOAD_JSON)}]){
  const f=incorporationFixture();mutate(f);const p=f.ipreview();assert.equal(p.eligible,false,JSON.stringify(p));assert.equal(f.writes.length,0);
 }
});
test('admin incorporation fails closed on dynamic data, overlapping record, unknown nonzero metric or divergent AIT count',()=>{
 for(const mutate of [f=>f.p.operacoes=[{id:'op-ficticia'}],f=>f.p.fisco={ativo:true},f=>f.p.viaturas=[{id:'a'},{id:'b'}],f=>f.p.producao.abordagens.extra=1,f=>f.p.producao.notificacoes['total-aits']=99,f=>f.p.ocorrencias.push({...f.p.ocorrencias[0]}),f=>{f.r.state.importedRecordIds=['oc-new'];f.d.PAYLOAD_JSON=JSON.stringify(f.r);f.d.PAYLOAD_HASH=f.s.hash_(f.d.PAYLOAD_JSON)}]){
  const f=incorporationFixture();mutate(f);f.refresh();const p=f.ipreview();assert.equal(p.eligible,false,JSON.stringify(p));assert.equal(f.writes.length,0);
 }
});
test('imported source is accepted by integral consolidator; no PDF fabricated or premature RSD status',()=>{
 const f=incorporationFixture(),pre=f.ipreview();assert.equal(pre.eligible,true,JSON.stringify(pre));f.iapply(pre.digest);
 assert.equal(f.db.RSD[1].STATUS,'DEFERIDO');const c=f.preview();assert.equal(c.plan.eligible,true,JSON.stringify(c.plan));
 const out=f.apply(c.plan.digest);assert.equal(out.encerrado,false);
 assert.equal(f.db.RSD[1].STATUS,'INCLUIDO_RCO');assert.equal(f.db.RSD[1].RCO_REPORT_ID,f.id);
 assert.equal(f.db.PRODUCAO.filter(x=>x.REPORT_ID===f.id).length,98);assert.equal(f.db.RCO[0].QUANTIDADE_GUARNICOES,2);
 assert.equal(f.db.RCO_RASCUNHOS[0].PDF_GERADO,'NAO');assert.equal(f.db.RCO_RASCUNHOS[0].STATUS,'EM_ANDAMENTO');
});
