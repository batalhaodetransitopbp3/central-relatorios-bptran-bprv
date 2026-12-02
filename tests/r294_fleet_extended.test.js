'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createFleetReference}=require('../security/r294_fleet_reference');
const {createFleetSqliteStore}=require('../security/r294_fleet_sqlite');
require('../checklist_profiles.js');
const profiles=globalThis.ChecklistProfiles;
const scope={unidade:'TESTE',subunidade:'A'},other={unidade:'TESTE',subunidade:'B'};
const account=(funcoes,matricula,escopos=[scope])=>({matricula,funcoes,escopos,status:'APROVADO',mustChangePassword:false,nomeCompleto:'Pessoa Sintetica',nomeGuerra:'TESTE',...scope});
const driver=account(['MOTORISTA'],'0000001'),mechanic=account(['MOTOMECANIZACAO'],'0000002'),outsider=account(['MOTORISTA'],'0000003',[other]),p3=account(['P3'],'0000004'),admin=account(['GESTOR_SISTEMA'],'0000005');
const input={id:'vehicle-001',prefixo:'VTR 01',placa:'ABC1D23',marcaModelo:'Synthetic',tipo:'MOTOCICLETA',...scope};
const cmd=(v,n,extra={})=>({eventId:'event-'+n,expectedRevision:v.revision,...extra});
const answers=v=>profiles.PROFILES[v.tipo].map(item=>({item,answer:'SEM_ALTERACAO',situacao:Object.keys(profiles.ITEMS[item].choices).find(x=>!profiles.IRREGULAR.includes(x))}));
function fault(f,v,n){const rs=answers(v);Object.assign(rs.find(r=>r.item==='freios'),{answer:'NOVA_ALTERACAO',situacao:'defeito',description:'Synthetic defect',restriction:true});return f.checklist(driver,v.id,cmd(v,n,{serviceId:'service-'+n,responses:rs}));}
function model(extra={}){return createFleetReference({profiles,catalog:[scope,other],...extra});}
test('fleet uses existing motorcycle, car, tow and trailer profiles, not a single generic checklist',()=>{
 const f=model(),v=f.register(driver,input);const template=f.inspection(driver,v.id);
 assert.equal(template.items.length,profiles.PROFILES.MOTOCICLETA.length);assert(template.items.every(i=>i.answer===null&&i.situacao===null));
 assert(template.items.some(i=>i.item==='radio')===false);
 for(const [i,tipo] of ['AUTOMOVEL','GUINCHO','REBOQUE'].entries()){const n=f.register(driver,{...input,id:'vehicle-10'+i,placa:'XYZ1A2'+i,prefixo:'VTR 10'+i,tipo});assert.deepEqual(f.inspection(driver,n.id).items.map(x=>x.item),profiles.PROFILES[tipo]);}
 assert.throws(()=>f.register(driver,{...input,id:'vehicle-999',placa:'XYZ1A29',prefixo:'VTR 999',tipo:'INVENTADO'}),/TIPO_INVALIDO/);
 const r=answers(v);r.find(x=>x.item==='freios').situacao='defeito';assert.throws(()=>f.checklist(driver,v.id,cmd(v,'001',{serviceId:'service-001',responses:r})),/SITUACAO_INCOMPATIVEL/);
});
test('map is scoped and filters; maintenance location updates and open items are highlighted',()=>{
 const f=model(),v=f.register(driver,input);let n=fault(f,v,'001');const p=n.pending[0];
 const t=f.inspection(driver,v.id);assert(t.items.find(x=>x.item==='freios').pending.id===p.id);assert(t.items.filter(x=>x.item!=='freios').every(x=>x.pending===null&&x.answer===null));
 n=f.maintenance(driver,v.id,cmd(n,'002',{action:'ENTREGA',location:'Oficina ficticia',description:'Synthetic',pendingIds:[p.id]}));
 const row=f.map(mechanic,{status:'EM_MANUTENCAO'}).vehicles[0];assert.equal(row.maintenanceLocation,'Oficina ficticia');assert.equal(row.openCount,1);assert(row.restriction);assert(!Object.hasOwn(row,'history'));
 assert.equal(f.map(outsider).vehicles.length,0);assert.equal(f.map(admin).vehicles.length,1);assert.equal(f.map(driver,{prefixo:'99'}).vehicles.length,0);assert.throws(()=>f.map(p3),/ACESSO_NEGADO/);
 assert.throws(()=>f.inspection(driver,v.id),/CHECKLIST_INDISPONIVEL/);
});
test('photo lifecycle requires trusted private content, authorized resolution and confirmed deletion',()=>{
 let deleted=false,hold=false;
 const photoStore={verifiedFor:q=>q.photoId==='photo-001'&&q.actorId===driver.matricula?{private:true,mime:'image/jpeg',bytes:500}:null,canRemove:()=>!hold,deletionVerified:q=>deleted&&q.requestId==='event-005'};
 const f=model({photoStore}),v=f.register(driver,input);let n=fault(f,v,'001');const p=n.pending[0];
 assert.throws(()=>f.attachPhoto(driver,v.id,cmd(n,'002',{pendingId:p.id,photoId:'photo-999',private:true})),/FOTO_INVALIDA/);
 n=f.attachPhoto(driver,v.id,cmd(n,'002',{pendingId:p.id,photoId:'photo-001'}));
 assert.equal(f.inspection(driver,v.id).items.find(x=>x.item==='freios').pending.photoCount,1);
 assert.throws(()=>f.requestPhotoRemoval(mechanic,v.id,cmd(n,'003',{pendingId:p.id,photoId:'photo-001',reason:'Synthetic'})),/EXCLUSAO_FOTO_NAO_AUTORIZADA/);
 n=f.resolve(mechanic,v.id,cmd(n,'004',{pendingId:p.id,status:'SANADA',description:'Synthetic repair'}));
 const remove=cmd(n,'005',{pendingId:p.id,photoId:'photo-001',reason:'Resolved'});
 assert.throws(()=>f.requestPhotoRemoval(driver,v.id,remove),/ACESSO_NEGADO/);hold=true;assert.throws(()=>f.requestPhotoRemoval(mechanic,v.id,remove),/EXCLUSAO_FOTO_NAO_AUTORIZADA/);hold=false;
 n=f.requestPhotoRemoval(mechanic,v.id,remove);
 assert.equal(n.pending[0].photos[0].status,'EXCLUSAO_PENDENTE');
 assert.throws(()=>f.resolve(mechanic,v.id,cmd(n,'006',{pendingId:p.id,status:'REABERTA',restriction:true,description:'Again'})),/EXCLUSAO_FOTO_EM_ANDAMENTO/);
 const confirm=cmd(n,'006',{pendingId:p.id,photoId:'photo-001'});
 assert.throws(()=>f.confirmPhotoRemoval(mechanic,v.id,confirm),/EXCLUSAO_NAO_CONFIRMADA/);
 deleted=true;n=f.confirmPhotoRemoval(mechanic,v.id,confirm);assert.equal(n.pending[0].photos[0].status,'EXCLUIDA');
 n=f.resolve(mechanic,v.id,cmd(n,'007',{pendingId:p.id,status:'REABERTA',restriction:true,description:'Again'}));
 assert.equal(n.pending[0].photos[0].status,'EXCLUIDA');assert(n.history.some(e=>e.action==='FOTO_EXCLUIDA'));
});
test('SQLite persists vehicle, checklist, revision and receipt across independent connections and restart',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'r294-fleet-'));const file=path.join(dir,'synthetic.sqlite');
 let a,b;try{
  a=createFleetSqliteStore(file);b=createFleetSqliteStore(file);const f=model({store:a}),g=model({store:b});
  const v=f.register(driver,input),c=cmd(v,'001',{serviceId:'service-001',responses:answers(v)});
  const n=f.checklist(driver,v.id,c);assert.deepEqual(g.checklist(driver,v.id,c),n);
  assert.throws(()=>g.checklist(driver,v.id,cmd(v,'002',{serviceId:'service-002',responses:answers(v)})),/REVISAO_DIVERGENTE/);
  assert.throws(()=>b.transaction(()=>{b.vehicles.set(v.id,{...n,revision:3,status:'COM_PENDENCIAS'});throw Error('synthetic interruption');}),/synthetic interruption/);assert.deepEqual(g.read(driver,v.id),n);
  a.close();a=null;b.close();b=null;
  a=createFleetSqliteStore(file);const restart=model({store:a});assert.deepEqual(restart.read(driver,v.id),n);assert.deepEqual(restart.checklist(driver,v.id,c),n);assert.equal(restart.map(driver).vehicles[0].revision,2);
  assert.throws(()=>restart.register(driver,{...input,id:'vehicle-002'}),/VTR_DUPLICADA/);
 }finally{if(a)a.close();if(b)b.close();fs.rmSync(dir,{recursive:true,force:true,maxRetries:5});}
});
