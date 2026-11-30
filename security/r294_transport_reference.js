'use strict';
// Isolated schema adapter for existing pmpb-reboque-traslados-v2. No live writer.
// Legacy historical locations and signatures are never interpreted as new per-act evidence.
const crypto=require('node:crypto');
const {can,authorSnapshot}=require('./central_access_policy');
const fail=x=>{throw Error(x);};
const ID=/^[A-Za-z0-9_-]{8,100}$/;
const validId=x=>typeof x==='string'&&ID.test(x);
const text=(x,max=300)=>typeof x==='string'&&x.length<=max;
const required=(x,max=300)=>text(x,max)&&!!x.trim();
const rowFields=['term','brand','model','type','color','plate','reason','otherReason','nameMat'];
const clone=x=>structuredClone(x);
function dateOK(d){if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;const t=new Date(d+'T00:00:00Z');return Number.isFinite(t.getTime())&&t.toISOString().slice(0,10)===d;}
function shiftOptions(journey){
 if(!journey||!['dayStart','nightStart'].every(k=>typeof journey[k]==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(journey[k])))fail('JORNADA_INVALIDA');
 const min=s=>Number(s.slice(0,2))*60+Number(s.slice(3));
 if((min(journey.nightStart)-min(journey.dayStart)+1440)%1440!==720)fail('JORNADA_INVALIDA');
 return [{id:'12H_DIA',start:journey.dayStart,end:journey.nightStart,hours:12},{id:'12H_NOITE',start:journey.nightStart,end:journey.dayStart,hours:12},{id:'24H',start:journey.dayStart,end:journey.dayStart,hours:24}];
}
function legacyView(input){
 if(!input||input.schema!=='pmpb-reboque-traslados-v2'||!Array.isArray(input.vehicles))fail('LEGADO_INVALIDO');
 return {schema:input.schema,readOnly:true,reportId:input.reportId,data:input.data,turnoLegado:input.turno||'',signature:input.signature||'',prefixo:input.prefixo||'',responsavel:input.responsavel||'',
  vehicles:input.vehicles.map((r,i)=>({...Object.fromEntries(rowFields.map(k=>[k,r[k]||''])),legacyIndex:i,localLegado:r.place||'',localColetado:null,localDeixado:null,assinaturas:[]}))};
}
function validateSignature(ref,rowId,act,resolveSignature,resource){
 if(!ref||!validId(ref.id))fail('ASSINATURA_INVALIDA');
 const s=resolveSignature(ref.id);
 if(!s||s.reportId!==resource.reportId||s.serviceId!==resource.serviceId||s.unidade!==resource.unidade||s.subunidade!==resource.subunidade||s.rowId!==rowId||s.act!==act||s.status!=='VERIFIED'||!required(s.signerName,160)||!text(s.recordedAt,40)||!Number.isFinite(Date.parse(s.recordedAt)))fail('ASSINATURA_INVALIDA');
 return {id:ref.id,act,signerName:s.signerName,recordedAt:s.recordedAt};
}
function validateFinal(input,{actor,resource,journey,resolveSignature}){
 // resource is the server-resolved report/service, not a browser-supplied object.
 if(!resource||!validId(resource.reportId)||!validId(resource.serviceId)||!can(actor,'traslado.write',resource))fail('ACESSO_NEGADO');
 if(!input||input.schema!=='pmpb-reboque-traslados-v3'||input.reportId!==resource.reportId||input.serviceId!==resource.serviceId||!dateOK(input.data)||!required(input.prefixo,30)||!required(input.responsavel,160)||!Array.isArray(input.vehicles)||input.vehicles.length===0||input.vehicles.length>200||typeof resolveSignature!=='function')fail('RELATORIO_INVALIDO');
 const shift=shiftOptions(journey).find(x=>x.id===input.shiftId);
 if(!shift)fail('TURNO_INVALIDO');
 const general=validateSignature(input.signature,null,'GERAL',resolveSignature,resource),seen=new Set(),sigIds=new Set([general.id]);
 const vehicles=input.vehicles.map(row=>{
  if(!row||!validId(row.id)||seen.has(row.id)||!required(row.localColetado,500)||!required(row.localDeixado,500)||!Array.isArray(row.acts)||!row.acts.length||new Set(row.acts).size!==row.acts.length||row.acts.some(a=>!['RECEBIMENTO','ENTREGA'].includes(a))||!Array.isArray(row.assinaturas)||row.assinaturas.length!==row.acts.length)fail('VEICULO_INVALIDO');
  seen.add(row.id);
  if(rowFields.some(k=>!text(row[k]??'',300)))fail('VEICULO_INVALIDO');
  const signatures=row.acts.map(act=>{
   const ref=row.assinaturas.find(s=>s&&s.act===act);
   const verified=validateSignature(ref,row.id,act,resolveSignature,resource);
   if(sigIds.has(verified.id))fail('ASSINATURA_DUPLICADA');
   sigIds.add(verified.id);return verified;
  });
  return {id:row.id,...Object.fromEntries(rowFields.map(k=>[k,row[k]??''])),localColetado:row.localColetado,localDeixado:row.localDeixado,acts:row.acts.slice(),assinaturas:signatures};
 });
 return {schema:input.schema,reportId:resource.reportId,serviceId:resource.serviceId,data:input.data,prefixo:input.prefixo,responsavel:input.responsavel,shift,signature:general,vehicles,author:authorSnapshot(actor,resource)};
}
// Create once for a new draft; preserve the ID across editing/reordering/retries.
function newRowId(){return crypto.randomUUID();}
module.exports={legacyView,shiftOptions,validateFinal,newRowId};
