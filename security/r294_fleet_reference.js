'use strict';
// Isolated in-memory fleet model. Server must resolve actors, validate catalog and commit atomically.
const crypto=require('node:crypto');
const {can,authorSnapshot}=require('./central_access_policy');
const clone=x=>structuredClone(x);
const fail=x=>{throw Error(x);};
const identifier=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{8,100}$/.test(x);
const str=(x,max=240)=>typeof x==='string'&&x.trim().length>0&&x.length<=max;
const active=p=>p.status!=='SANADA';
function stable(x){
 if(x===null||typeof x==='boolean'||typeof x==='string'||(typeof x==='number'&&Number.isFinite(x)))return JSON.stringify(x);
 if(Array.isArray(x))return '['+x.map(stable).join(',')+']';
 if(!x||Object.getPrototypeOf(x)!==Object.prototype)fail('EVENTO_INVALIDO');
 const keys=Object.keys(x).sort();
 if(keys.some(k=>['__proto__','constructor','prototype'].includes(k)))fail('EVENTO_INVALIDO');
 return '{'+keys.map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}';
}
const hash=x=>crypto.createHash('sha256').update(stable(x)).digest('hex');
function createFleetReference({items,catalog,now=Date.now}){
 if(!Array.isArray(items)||!items.length||items.some(i=>!identifier(i))||new Set(items).size!==items.length||!Array.isArray(catalog))fail('CATALOGO_INVALIDO');
 const required=items.slice(),sites=clone(catalog),vehicles=new Map(),receipts=new Map();
 function scope(v){return {unidade:v.unidade,subunidade:v.subunidade};}
 function requirePermission(actor,p,v){if(!can(actor,p,{...scope(v),autorMatricula:actor?.matricula}))fail('ACESSO_NEGADO');}
 function who(a,v){return authorSnapshot(a,scope(v));}
 function event(a,v,action,detail){return {action,at:now(),author:who(a,v),detail:clone(detail)};}
 function read(a,id){const v=vehicles.get(id);if(!v)fail('ACESSO_NEGADO');requirePermission(a,'fleet.read',v);return clone(v);}
 function findPending(v,id){const p=v.pending.find(p=>p.id===id);if(!p)fail('PENDENCIA_INVALIDA');return p;}
 function register(a,input){
  if(!input||!identifier(input.id)||!str(input.prefixo,30)||!str(input.placa,10)||!str(input.marcaModelo)||!sites.some(s=>s.unidade===input.unidade&&s.subunidade===input.subunidade))fail('VTR_INVALIDA');
  if(!can(a,'fleet.register',input)&&!can(a,'fleet.pre_register',input))fail('ACESSO_NEGADO');
  const placa=input.placa.toUpperCase().replace(/[- ]/g,''),prefixo=input.prefixo.trim().toUpperCase();
  if(!/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(placa))fail('PLACA_INVALIDA');
  if(vehicles.has(input.id)||[...vehicles.values()].some(v=>v.placa===placa||(v.prefixo===prefixo&&v.unidade===input.unidade)))fail('VTR_DUPLICADA');
  const v={id:input.id,prefixo,placa,marcaModelo:input.marcaModelo.trim(),...scope(input),revision:1,status:'SEM_INSPECAO',registrationConfirmed:false,restriction:false,pending:[],checklists:[],maintenance:[],history:[]};
  v.history.push(event(a,v,'CADASTRO',{}));vehicles.set(v.id,v);return clone(v);
 }
 function mutate(a,id,cmd,permission,apply){
  const v=vehicles.get(id);
  if(!v)fail('ACESSO_NEGADO');
  requirePermission(a,permission,v);
  if(!cmd||!identifier(cmd.eventId)||!Number.isSafeInteger(cmd.expectedRevision)||cmd.expectedRevision<1)fail('EVENTO_INVALIDO');
  const fingerprint=hash({id,permission,actor:a.matricula,cmd}),prior=receipts.get(cmd.eventId);
  if(prior){if(prior.fingerprint!==fingerprint)fail('EVENTO_REUTILIZADO');return clone(prior.result);}
  if(v.revision!==cmd.expectedRevision)fail('REVISAO_DIVERGENTE');
  const next=clone(v);apply(next);next.revision++;
  vehicles.set(id,next);receipts.set(cmd.eventId,{fingerprint,result:clone(next)});return clone(next);
 }
 function confirmRegistration(a,id,cmd){
  return mutate(a,id,cmd,'fleet.manage',v=>{v.registrationConfirmed=true;v.history.push(event(a,v,'CADASTRO_CONFIRMADO',{}));});
 }
 function statusAfterChecklist(v){
  if(['EM_MANUTENCAO','AGUARDANDO_VERIFICACAO'].includes(v.status))return;
  v.status=v.pending.some(active)?'COM_PENDENCIAS':'SEM_PENDENCIAS_CONHECIDAS';
 }
 function checklist(a,id,cmd){
  return mutate(a,id,cmd,'checklist.write',v=>{
   if(v.status==='EM_MANUTENCAO'||!identifier(cmd.serviceId)||!Array.isArray(cmd.responses)||cmd.responses.length!==required.length)fail('CHECKLIST_INVALIDO');
   const seen=new Set();
   for(const r of cmd.responses){
    if(!r||!required.includes(r.item)||seen.has(r.item)||Object.keys(r).some(k=>!['item','answer','pendingId','description','restriction'].includes(k))||(r.description!==undefined&&(typeof r.description!=='string'||r.description.length>1000)))fail('ITEM_INVALIDO');
    seen.add(r.item);
    const p=v.pending.find(p=>p.item===r.item&&active(p));
    if(p){
     if(!['PERMANECE','INFORMA_SANADA'].includes(r.answer)||r.pendingId!==p.id)fail('PENDENCIA_NAO_CONFIRMADA');
     if(r.answer==='PERMANECE'){p.status='ABERTA';p.driverReportedResolved=false;if(str(r.description,1000))p.description=r.description;}
     else p.driverReportedResolved=true;
     v.history.push(event(a,v,r.answer,{pendingId:p.id,observation:r.description||''}));
    }else{
     if(!['SEM_ALTERACAO','NOVA_ALTERACAO'].includes(r.answer)||r.pendingId!==undefined)fail('RESPOSTA_INVALIDA');
     if(r.answer==='NOVA_ALTERACAO'){
      if(!str(r.description,1000)||typeof r.restriction!=='boolean')fail('ALTERACAO_INVALIDA');
      const p={id:crypto.randomUUID(),item:r.item,status:'ABERTA',description:r.description,restriction:r.restriction,driverReportedResolved:false,openedAt:now(),photos:[]};
      v.pending.push(p);v.history.push(event(a,v,'PENDENCIA_ABERTA',{pendingId:p.id,item:p.item}));
     }
    }
   }
   const c={id:cmd.eventId,serviceId:cmd.serviceId,author:who(a,v),at:now(),revision:v.revision+1,postMaintenance:v.status==='AGUARDANDO_VERIFICACAO',responses:clone(cmd.responses)};
   v.checklists.push(c);v.history.push(event(a,v,'CHECKLIST_FINALIZADO',{checklistId:c.id}));
   v.restriction=v.pending.some(p=>active(p)&&p.restriction);statusAfterChecklist(v);
  });
 }
 function resolve(a,id,cmd){
  return mutate(a,id,cmd,'fleet.pending.resolve',v=>{
   const p=findPending(v,cmd.pendingId);
   if(!str(cmd.description,1000)||!['EM_TRATAMENTO','SANADA','REABERTA'].includes(cmd.status))fail('SOLUCAO_INVALIDA');
   if((p.status==='SANADA')!==(cmd.status==='REABERTA'))fail('TRANSICAO_INVALIDA');
   if(cmd.status==='REABERTA'&&v.pending.some(x=>x!==p&&x.item===p.item&&active(x)))fail('PENDENCIA_DUPLICADA');
   if(cmd.status==='REABERTA'&&typeof cmd.restriction!=='boolean')fail('RESTRICAO_INVALIDA');
   p.status=cmd.status;if(cmd.status==='REABERTA')p.restriction=cmd.restriction;p.driverReportedResolved=false;
   v.history.push(event(a,v,'PENDENCIA_'+cmd.status,{pendingId:p.id,solution:cmd.description}));
   v.restriction=v.pending.some(p=>active(p)&&p.restriction);statusAfterChecklist(v);
  });
 }
 function maintenance(a,id,cmd){
  return mutate(a,id,cmd,'fleet.maintenance.submit',v=>{
   if(!str(cmd.location,300)||!str(cmd.description,1000))fail('MANUTENCAO_INVALIDA');
   if(cmd.action==='ENTREGA'){
    if(['EM_MANUTENCAO','AGUARDANDO_VERIFICACAO'].includes(v.status)||!Array.isArray(cmd.pendingIds)||new Set(cmd.pendingIds).size!==cmd.pendingIds.length||cmd.pendingIds.some(id=>!active(findPending(v,id))))fail('TRANSICAO_INVALIDA');
    v.maintenance.push({id:cmd.eventId,location:cmd.location,description:cmd.description,pendingIds:clone(cmd.pendingIds),entry:event(a,v,'ENTREGA',{}),entryConfirmed:false,withdrawal:null});
    v.status='EM_MANUTENCAO';
   }else if(cmd.action==='RETIRADA'){
    const m=v.maintenance.at(-1);
    if(v.status!=='EM_MANUTENCAO'||!m||!m.entryConfirmed||m.withdrawal)fail('TRANSICAO_INVALIDA');
    m.withdrawal=event(a,v,'RETIRADA',{location:cmd.location,description:cmd.description});m.withdrawalRevision=v.revision+1;v.status='AGUARDANDO_VERIFICACAO';
   }else fail('MANUTENCAO_INVALIDA');
   v.history.push(event(a,v,cmd.action,{location:cmd.location,description:cmd.description}));
  });
 }
 function confirmMaintenance(a,id,cmd){
  return mutate(a,id,cmd,'fleet.maintenance.confirm',v=>{
   const m=v.maintenance.at(-1);
   if(!m||!str(cmd.description,1000))fail('MANUTENCAO_INVALIDA');
   if(cmd.action==='CONFIRMAR_ENTREGA'&&v.status==='EM_MANUTENCAO'&&!m.entryConfirmed)m.entryConfirmed=true;
   else if(cmd.action==='CONFIRMAR_RETORNO'&&v.status==='AGUARDANDO_VERIFICACAO'&&m.withdrawal){
    const c=v.checklists.at(-1);
    if(!c||!c.postMaintenance||c.id!==cmd.checklistId||c.revision<=m.withdrawalRevision||v.restriction||v.pending.some(p=>active(p)&&p.restriction))fail('RETORNO_NAO_AUTORIZADO');
    m.returnConfirmed=event(a,v,cmd.action,{checklistId:c.id,description:cmd.description});v.status=v.pending.some(active)?'COM_PENDENCIAS':'SEM_PENDENCIAS_CONHECIDAS';
   }else fail('TRANSICAO_INVALIDA');
   v.history.push(event(a,v,cmd.action,{description:cmd.description}));
  });
 }
 return Object.freeze({register,read,confirmRegistration,checklist,resolve,maintenance,confirmMaintenance});
}
module.exports={createFleetReference};
