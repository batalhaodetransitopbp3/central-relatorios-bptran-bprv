'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createFleetReference}=require('../security/r294_fleet_reference');
const scope={unidade:'TESTE',subunidade:'A'},other={unidade:'TESTE',subunidade:'B'};
const account=(roles,id,escopos=[scope])=>({matricula:id,nomeCompleto:'Pessoa Sintetica',nomeGuerra:'TESTE',status:'APROVADO',mustChangePassword:false,funcoes:roles,escopos,...scope});
const driver=account(['MOTORISTA'],'0000001'),driver2=account(['MOTORISTA'],'0000002'),mechanic=account(['MOTOMECANIZACAO'],'0000003'),p3=account(['P3'],'0000004'),admin=account(['GESTOR_SISTEMA'],'0000005');
const input={id:'vehicle-001',prefixo:'VTR 01',placa:'ABC1D23',marcaModelo:'Synthetic',...scope};
const items=['item-pneu','item-freio'],clean=()=>items.map(item=>({item,answer:'SEM_ALTERACAO'}));
const cmd=(v,id,props={})=>({eventId:'event-'+id,expectedRevision:v.revision,...props});
function fixture(){
 const f=createFleetReference({items,catalog:[scope,other],now:()=>1000});
 return {f,v:f.register(driver,input)};
}
function report(f,v,id,actor,responses){
 return f.checklist(actor,v.id,cmd(v,id,{serviceId:'service-'+id,responses}));
}
function fault(f,v,restriction=true){
 return report(f,v,'001',driver,[{item:items[0],answer:'NOVA_ALTERACAO',description:'Synthetic defect',restriction},{item:items[1],answer:'SEM_ALTERACAO'}]);
}
test('registration is scoped and normalized; duplicate plates and unit prefixes are blocked',()=>{
 const {f,v}=fixture();
 assert.equal(v.status,'SEM_INSPECAO');assert.equal(v.registrationConfirmed,false);
 assert.throws(()=>f.register(driver,{...input,id:'vehicle-002',placa:'abc-1d23',prefixo:'VTR 02'}),/VTR_DUPLICADA/);
 assert.throws(()=>f.register(driver,{...input,id:'vehicle-003',placa:'XYZ1234',prefixo:'vtr 01'}),/VTR_DUPLICADA/);
 assert.throws(()=>f.register(driver,{...input,id:'vehicle-004',...other}),/ACESSO_NEGADO/);
 assert.throws(()=>f.read(p3,v.id),/ACESSO_NEGADO/);
 assert.throws(()=>f.confirmRegistration(driver,v.id,cmd(v,'010')),/ACESSO_NEGADO/);
 assert(f.confirmRegistration(mechanic,v.id,cmd(v,'010')).registrationConfirmed);
 const pre=f.register(admin,{...input,id:'vehicle-005',placa:'XYZ1234',prefixo:'VTR 05'});
 assert.equal(pre.status,'SEM_INSPECAO');
});
test('each checklist must explicitly answer all items; retry is idempotent; stale writes fail',()=>{
 const {f,v}=fixture();
 assert.throws(()=>report(f,v,'001',driver,[clean()[0]]),/CHECKLIST_INVALIDO/);
 assert.throws(()=>report(f,v,'001',driver,[clean()[0],clean()[0]]),/ITEM_INVALIDO/);
 const event=cmd(v,'001',{serviceId:'service-001',responses:clean()});
 const next=f.checklist(driver,v.id,event);
 assert.deepEqual(f.checklist(driver,v.id,event),next);
 assert.throws(()=>f.checklist(driver,v.id,{...event,serviceId:'service-002'}),/EVENTO_REUTILIZADO/);
 assert.throws(()=>report(f,v,'002',driver,clean()),/REVISAO_DIVERGENTE/);
 assert.equal(next.status,'SEM_PENDENCIAS_CONHECIDAS');assert.equal(next.checklists.length,1);
});
test('pending persists across drivers, explicit confirmation, mechanic-only solution and re-opening',()=>{
 const {f,v}=fixture();let n=fault(f,v);
 const p=n.pending[0];assert.equal(n.status,'COM_PENDENCIAS');assert(n.restriction);
 assert.throws(()=>report(f,n,'002',driver2,clean()),/PENDENCIA_NAO_CONFIRMADA/);
 n=report(f,n,'002',driver2,[{item:p.item,answer:'PERMANECE',pendingId:p.id},{item:items[1],answer:'SEM_ALTERACAO'}]);
 assert.equal(n.pending.length,1);
 n=report(f,n,'003',driver2,[{item:p.item,answer:'INFORMA_SANADA',pendingId:p.id},{item:items[1],answer:'SEM_ALTERACAO'}]);
 assert.equal(n.pending[0].status,'ABERTA');assert(n.pending[0].driverReportedResolved);assert(n.restriction);
 const resolution=cmd(n,'004',{pendingId:p.id,status:'SANADA',description:'Synthetic repair'});
 assert.throws(()=>f.resolve(driver,n.id,resolution),/ACESSO_NEGADO/);
 n=f.resolve(mechanic,n.id,resolution);assert.equal(n.pending[0].status,'SANADA');assert(!n.restriction);
 n=f.resolve(mechanic,n.id,cmd(n,'005',{pendingId:p.id,status:'REABERTA',description:'Synthetic recurrence',restriction:true}));
 assert(n.restriction);assert.equal(n.pending.length,1);assert.equal(n.checklists.length,3);
 assert(n.history.some(e=>e.action==='PENDENCIA_SANADA'));assert(n.history.some(e=>e.action==='PENDENCIA_REABERTA'));
 n.checklists[0].responses[0].description='mutated';
 assert.equal(f.read(driver,n.id).checklists[0].responses[0].description,'Synthetic defect');
});
test('delivery, confirmation, withdrawal and new inspection required before return',()=>{
 const {f,v}=fixture();let n=fault(f,v);const p=n.pending[0];
 n=f.maintenance(driver,n.id,cmd(n,'002',{action:'ENTREGA',location:'Synthetic workshop',description:'Synthetic maintenance',pendingIds:[p.id]}));
 assert.equal(n.status,'EM_MANUTENCAO');
 assert.throws(()=>report(f,n,'003',driver,clean()),/CHECKLIST_INVALIDO/);
 assert.throws(()=>f.maintenance(driver,n.id,cmd(n,'004',{action:'RETIRADA',location:'Workshop',description:'Returned'})),/TRANSICAO_INVALIDA/);
 n=f.confirmMaintenance(mechanic,n.id,cmd(n,'003',{action:'CONFIRMAR_ENTREGA',description:'Confirmed'}));
 n=f.maintenance(driver,n.id,cmd(n,'004',{action:'RETIRADA',location:'Workshop',description:'Returned'}));
 assert.equal(n.status,'AGUARDANDO_VERIFICACAO');
 assert.throws(()=>f.confirmMaintenance(mechanic,n.id,cmd(n,'005',{action:'CONFIRMAR_RETORNO',description:'Confirmed',checklistId:'event-001'})),/RETORNO_NAO_AUTORIZADO/);
 n=report(f,n,'005',driver,[{item:p.item,answer:'INFORMA_SANADA',pendingId:p.id},{item:items[1],answer:'SEM_ALTERACAO'}]);
 assert.throws(()=>f.confirmMaintenance(mechanic,n.id,cmd(n,'006',{action:'CONFIRMAR_RETORNO',description:'Confirmed',checklistId:'event-005'})),/RETORNO_NAO_AUTORIZADO/);
 n=f.resolve(mechanic,n.id,cmd(n,'006',{pendingId:p.id,status:'SANADA',description:'Verified'}));
 assert.equal(n.status,'AGUARDANDO_VERIFICACAO');
 n=f.confirmMaintenance(mechanic,n.id,cmd(n,'007',{action:'CONFIRMAR_RETORNO',description:'Confirmed',checklistId:'event-005'}));
 assert.equal(n.status,'SEM_PENDENCIAS_CONHECIDAS');assert(n.maintenance[0].returnConfirmed);
});
test('subsequent maintenance cannot reuse earlier inspection even with same timestamp',()=>{
 const {f,v}=fixture();let n=report(f,v,'001',driver,clean());
 const cycle=(n,tag)=>{
  n=f.maintenance(driver,n.id,cmd(n,tag+'01',{action:'ENTREGA',location:'Workshop',description:'Service',pendingIds:[]}));
  n=f.confirmMaintenance(mechanic,n.id,cmd(n,tag+'02',{action:'CONFIRMAR_ENTREGA',description:'Confirmed'}));
  return f.maintenance(driver,n.id,cmd(n,tag+'03',{action:'RETIRADA',location:'Workshop',description:'Returned'}));
 };
 n=cycle(n,'A');n=report(f,n,'A04',driver,clean());
 n=f.confirmMaintenance(mechanic,n.id,cmd(n,'A05',{action:'CONFIRMAR_RETORNO',description:'Confirmed',checklistId:'event-A04'}));
 n=cycle(n,'B');
 assert.throws(()=>f.confirmMaintenance(mechanic,n.id,cmd(n,'B04',{action:'CONFIRMAR_RETORNO',description:'Confirmed',checklistId:'event-A04'})),/RETORNO_NAO_AUTORIZADO/);
});
