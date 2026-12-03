
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const src=fs.readFileSync(path.join(__dirname,'../apps_script_v10.gs'),'utf8');
const start=src.indexOf('function passageStableJson_('),end=src.indexOf('function linkedRcoInRetification_(');
assert(start>=0&&end>start);
function fixture(){
 const data='2026-12-03',sid='svc-test',team='BASE 01',b='BPRv',c='1 CPRv';
 const scope={BATALHAO:b,COMPANHIA:c,DATA_SERVICO:data,GUARNICAO:team,SERVICE_ID:sid};
 const payload={reportId:'rsd-1',producao:{abordagens:{pessoas:42}},ocorrencias:[{id:'bo-1'}],operacoes:[{id:'op-1'}],observacoes:'Dados ficticios',viaturas:[{prefixo:'0000'}]};
 const rows={RSD:[{...scope,REPORT_ID:'rsd-1',SEGMENTO:1,STATUS:'AGUARDANDO_ANALISE',PAYLOAD_JSON:JSON.stringify(payload)}],PASSAGENS_SERVICO:[]};
 const writes=[];
 const ctx={P3_SHEET_ID:'FIXTURE',LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},sheet_:(_,n)=>n,
   findOne_:(s,k,id)=>{const r=rows[s].find(x=>String(x[k])===String(id));return r&&structuredClone(r)},objects_:s=>structuredClone(rows[s]),ensureHeaders_:()=>{},upsert_:(s,k,id,r)=>{writes.push(s);const i=rows[s].findIndex(x=>String(x[k])===String(id));if(i<0)rows[s].push(structuredClone(r));else rows[s][i]=structuredClone(r)},
   normBattalion_:x=>x,normCompany_:(_,x)=>x,normMat_:x=>x,strictYmdDate_:x=>x,preserveLegacyIdentityDate_:x=>x,dateText_:x=>x,uid_:()=> 'pass-test',nowIso_:()=> '2026-12-03T10:00:00Z',audit_:()=>{},loadJsonPayload_:r=>JSON.parse(r.PAYLOAD_JSON||'{}'),parseJson_:(x,d)=>x?JSON.parse(x):d,sha256Hex_:v=>crypto.createHash('sha256').update(v).digest('hex')};
 vm.createContext(ctx);vm.runInContext(src.slice(start,end),ctx);
 const request={rsdOrigemId:'rsd-1',serviceId:sid,segmentoOrigem:1,dataServico:data,unidade:{batalhao:b,companhia:c},guarnicao:team,entreguePor:{matricula:'111.111-1',nome:'FICTICIO'}};
 const receipt={passagemId:'pass-test',rsdDestinoId:'rsd-2',segmentoDestino:2,recebidoPor:{matricula:'222.222-2',nome:'FICTICIO 2'}};
 const addDest=()=>rows.RSD.push({...scope,REPORT_ID:'rsd-2',SEGMENTO:2,RSD_ANTERIOR_ID:'rsd-1',PASSAGEM_ORIGEM_ID:'pass-test',RESPONSAVEL_MATRICULA:'222.222-2',STATUS:'EM_SERVICO'});
 return {ctx,rows,writes,payload,request,receipt,addDest};
}
{
 const f=fixture(),p=f.ctx.rsdPassageContentHash_(f.payload);
 assert.throws(()=>f.ctx.passagemPublicar_({passagem:{...f.request,conteudoOrigemHash:'0'.repeat(64)}}),/PASSAGEM_CONTENT_CONFLICT/);assert.equal(f.writes.length,0);
 const r=f.ctx.passagemPublicar_({passagem:{...f.request,conteudoOrigemHash:p}});
 assert.equal(r.ok,true);assert.equal(f.rows.PASSAGENS_SERVICO[0].CONTEUDO_ORIGEM_HASH,p);assert.equal(f.rows.RSD[0].STATUS,'PASSAGEM_DISPONIVEL');
 assert.equal(f.ctx.passagemPublicar_({passagem:{...f.request,conteudoOrigemHash:p}}).alreadyPublished,true);assert.equal(f.rows.PASSAGENS_SERVICO.length,1);
 f.addDest();const before=f.writes.length;f.rows.RSD[0].PAYLOAD_JSON=JSON.stringify({...f.payload,producao:{}});
 assert.throws(()=>f.ctx.passagemReceber_(f.receipt),/PASSAGEM_CONTENT_CONFLICT/);assert.equal(f.writes.length,before);assert.equal(f.rows.PASSAGENS_SERVICO[0].STATUS,'AGUARDANDO_RECEBIMENTO');
 f.rows.RSD[0].PAYLOAD_JSON=JSON.stringify(f.payload);assert.equal(f.ctx.passagemReceber_(f.receipt).ok,true);assert.equal(f.rows.RSD[0].STATUS,'ENCERRADO_PASSAGEM');assert.equal(f.rows.PASSAGENS_SERVICO[0].STATUS,'RECEBIDA');assert.equal(f.ctx.passagemReceber_(f.receipt).alreadyReceived,true);
 console.log('PASS publish and receive proof enforced before any passage mutation; safe retry');
}
{
 const f=fixture();assert.equal(f.ctx.passagemPublicar_(f.request).ok,true);assert.equal(f.rows.PASSAGENS_SERVICO[0].CONTEUDO_ORIGEM_HASH,f.ctx.rsdPassageContentHash_(f.payload));
 console.log('PASS old frontend new passage still sealed by server');
}
{
 const f=fixture();f.rows.RSD[0].PAYLOAD_JSON='{}';assert.throws(()=>f.ctx.passagemPublicar_(f.request),/PASSAGEM_CONTENT_CONFLICT/);assert.equal(f.writes.length,0);
 console.log('PASS blank origin rejected even for legacy frontend');
}
for(const file of ['relatorio_cpu.html','relatorio_cpu_ios.html']){
 const h=fs.readFileSync(path.join(__dirname,'..',file),'utf8');
 const a=h.indexOf('  function rcoFullPassageSnapshot_('),b=h.indexOf('  async function rcoPassagemConferidaNaNuvem_',a);assert(a>=0&&b>a);
 const complete={state:{reportId:'rco-1',guarnicoes:{base:{metrics:{a:42}}}},rcoOrigens:[{rsdReportId:'rsd-1'}],rcoCloudPayloads:{'rsd-1':{producao:{a:42}}},podRemovals:[{id:'op'}],auditoria:{snapshots:{x:{}}}};
 const c={window:{collectState:()=>complete},baseCollect:()=>({}),clone:x=>JSON.parse(JSON.stringify(x))};vm.createContext(c);vm.runInContext(h.slice(a,b),c);
 const s=c.rcoFullPassageSnapshot_();assert.deepEqual(s.rcoOrigens,complete.rcoOrigens);assert.deepEqual(s.rcoCloudPayloads,complete.rcoCloudPayloads);assert.equal(s.auditoria,undefined);assert(h.includes("auditState.snapshots['cpu'+slot+'AtPassage']=base;"));
 console.log('PASS '+file+' full wrapped RCO snapshot, no recursive audit');
}
