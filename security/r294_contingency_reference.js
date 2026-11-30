'use strict';
// Isolated Node queue contract. Production requires durable atomic revision checks and real RSD/RCO validators.
const crypto=require('node:crypto');
const {can,validMatricula}=require('./central_access_policy');
const clone=x=>structuredClone(x);
const fail=code=>{throw Error(code);};
const ID=/^[A-Za-z0-9_-]{8,100}$/;
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const fields=['schemaVersion','submissionId','type','reportId','serviceId','baseRevision','unidade','subunidade','autorMatricula','payload'];
function canonical(value,depth=0){
 if(depth>25)fail('PAYLOAD_INVALIDO');
 if(value===null||typeof value==='boolean'||typeof value==='string')return JSON.stringify(value);
 if(typeof value==='number'&&Number.isFinite(value))return JSON.stringify(value);
 if(Array.isArray(value))return '['+value.map(v=>canonical(v,depth+1)).join(',')+']';
 if(!plain(value))fail('PAYLOAD_INVALIDO');
 const keys=Object.keys(value).sort();
 if(keys.some(k=>['__proto__','constructor','prototype'].includes(k)))fail('PAYLOAD_INVALIDO');
 return '{'+keys.map(k=>JSON.stringify(k)+':'+canonical(value[k],depth+1)).join(',')+'}';
}
const digest=x=>crypto.createHash('sha256').update(canonical(x)).digest('hex');
function validateEnvelope(input,validatePayload){
 if(!plain(input)||Object.keys(input).length!==fields.length||fields.some(k=>!Object.hasOwn(input,k)))fail('ENVELOPE_INVALIDO');
 if(input.schemaVersion!==1||!['RSD','RCO'].includes(input.type)||!ID.test(input.submissionId)||typeof input.submissionId!=='string'||!ID.test(input.reportId)||typeof input.reportId!=='string'||!ID.test(input.serviceId)||typeof input.serviceId!=='string'||!Number.isSafeInteger(input.baseRevision)||input.baseRevision<0||!validMatricula(input.autorMatricula))fail('ENVELOPE_INVALIDO');
 for(const k of ['unidade','subunidade'])if(typeof input[k]!=='string'||!input[k].trim()||input[k].length>100)fail('ENVELOPE_INVALIDO');
 if(!plain(input.payload)||Buffer.byteLength(canonical(input),'utf8')>1024*1024)fail('PAYLOAD_INVALIDO');
 const payload=validatePayload(input.type,clone(input.payload),clone(input));
 if(!plain(payload)||Buffer.byteLength(canonical(payload),'utf8')>1024*1024)fail('PAYLOAD_INVALIDO');
 return {...clone(input),payload:clone(payload)};
}
function createContingencyReference({validatePayload,readCurrent,now=Date.now}){
 if(typeof validatePayload!=='function'||typeof readCurrent!=='function')fail('ADAPTER_INVALIDO');
 const queue=new Map();
 function authorized(actor,e){
  return can(actor,'contingencia.submit-own',e)&&(e.type==='RSD'?can(actor,'rsd.write',e):can(actor,'rco.write',e));
 }
 function current(e){
  const r=readCurrent(clone(e));
  if(r===null)return 0;
  if(!plain(r)||r.type!==e.type||r.reportId!==e.reportId||r.serviceId!==e.serviceId||r.unidade!==e.unidade||r.subunidade!==e.subunidade||r.autorMatricula!==e.autorMatricula||!Number.isSafeInteger(r.revision)||r.revision<=0)fail('VINCULO_INVALIDO');
  return r.revision;
 }
 function submit(actor,input){
  const e=validateEnvelope(input,validatePayload);
  if(!authorized(actor,e))fail('ACESSO_NEGADO');
  const hash=digest(e),previous=queue.get(e.submissionId);
  if(previous){if(previous.hash!==hash)fail('ID_REUTILIZADO');return clone(previous);}
  const r=current(e);
  if([...queue.values()].some(x=>x.envelope.reportId===e.reportId&&(x.envelope.type!==e.type||x.envelope.serviceId!==e.serviceId||x.envelope.unidade!==e.unidade||x.envelope.subunidade!==e.subunidade||x.envelope.autorMatricula!==e.autorMatricula)))fail('VINCULO_INVALIDO');
  const duplicate=[...queue.values()].some(x=>x.envelope.type===e.type&&x.envelope.reportId===e.reportId&&x.envelope.serviceId===e.serviceId&&x.envelope.unidade===e.unidade&&x.envelope.subunidade===e.subunidade&&x.envelope.baseRevision===e.baseRevision&&digest(x.envelope.payload)===digest(e.payload));
  if(duplicate)fail('ENVIO_DUPLICADO');
  const item={envelope:e,hash,revision:1,state:r===e.baseRevision?'PENDENTE':'CONFLITO',submittedAt:now(),observedRevision:r};
  queue.set(e.submissionId,item);return clone(item);
 }
 function review(actor,id,expected,decision){
  const item=queue.get(id);
  if(!item||!can(actor,'contingencia.review',item.envelope)||!can(actor,'p3.write',item.envelope))fail('ACESSO_NEGADO');
  if(item.revision!==expected||!['PENDENTE','CONFLITO'].includes(item.state))fail('REVISAO_DIVERGENTE');
  if(!['VALIDAR','REJEITAR'].includes(decision))fail('DECISAO_INVALIDA');
  const r=current(item.envelope);
  const state=decision==='REJEITAR'?'REJEITADO':r===item.envelope.baseRevision?'VALIDADO_PARA_CAS':'CONFLITO';
  const next={...item,revision:item.revision+1,state,observedRevision:r,reviewer:actor.matricula,reviewedAt:now()};
  queue.set(id,next);return clone(next);
 }
 // VALIDADO_PARA_CAS is not consolidation: the durable writer must recheck revision under lock.
 function read(actor,id){
  const x=queue.get(id);
  if(!x||(!authorized(actor,x.envelope)&&!(can(actor,'p3.read',x.envelope)&&can(actor,'contingencia.review',x.envelope))))fail('ACESSO_NEGADO');
  return clone(x);
 }
 return Object.freeze({submit,review,read});
}
module.exports={createContingencyReference,validateEnvelope};
