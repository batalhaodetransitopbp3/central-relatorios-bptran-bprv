'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createContingencyReference}=require('../security/r294_contingency_reference');
const scope={unidade:'TESTE',subunidade:'A'};
const account=(roles=[],id='0000001',escopos=[scope])=>({matricula:id,status:'APROVADO',mustChangePassword:false,funcoes:roles,escopos});
const author=account(),p3=account(['P3'],'0000002'),coord=account(['COORDENADOR'],'0000003');
const envelope={schemaVersion:1,submissionId:'submission-1',type:'RSD',reportId:'report-0001',serviceId:'service-001',baseRevision:0,...scope,autorMatricula:author.matricula,payload:{notes:'synthetic'}};
function fixture(){
 let record=null;
 const q=createContingencyReference({readCurrent:()=>record,validatePayload:(type,p)=>{if(!['RSD','RCO'].includes(type)||Object.keys(p).length!==1||typeof p.notes!=='string')throw Error('PAYLOAD_INVALIDO');return p;}});
 return {q,set:r=>{record=r;}};
}
test('RSD queue requires own scoped account and RCO additionally requires its role',()=>{
 const {q}=fixture();
 assert.throws(()=>q.submit(author,{...envelope,type:'RCO'}),/ACESSO_NEGADO/);
 assert.throws(()=>q.submit(author,{...envelope,autorMatricula:p3.matricula}),/ACESSO_NEGADO/);
 assert.throws(()=>q.submit(author,{...envelope,subunidade:'B'}),/ACESSO_NEGADO/);
 assert.throws(()=>q.submit({...author,mustChangePassword:true},envelope),/ACESSO_NEGADO/);
 assert.equal(q.submit(author,envelope).state,'PENDENTE');
 assert.equal(q.submit(coord,{...envelope,submissionId:'submission-2',reportId:'report-0002',type:'RCO',autorMatricula:coord.matricula}).state,'PENDENTE');
});
test('schema rejects unknown fields, invalid revision, malformed payload and unsafe JSON keys',()=>{
 const {q}=fixture();
 for(const bad of [{...envelope,extra:1},{...envelope,schemaVersion:2},{...envelope,baseRevision:-1},{...envelope,payload:{notes:7}},{...envelope,payload:JSON.parse('{"notes":"x","__proto__":{}}')},{...envelope,payload:{notes:'x'.repeat(1024*1024)}}])assert.throws(()=>q.submit(author,bad));
});
test('retry is idempotent, changed content or stolen identity cannot reuse ID',()=>{
 const {q}=fixture();
 const first=q.submit(author,envelope);
 assert.deepEqual(q.submit(author,envelope),first);
 assert.throws(()=>q.submit(author,{...envelope,payload:{notes:'different'}}),/ID_REUTILIZADO/);
 assert.throws(()=>q.submit(author,{...envelope,submissionId:'submission-2'}),/ENVIO_DUPLICADO/);
 assert.throws(()=>q.submit(p3,{...envelope,submissionId:'submission-3',autorMatricula:p3.matricula}),/VINCULO_INVALIDO/);
 first.envelope.payload.notes='mutated';assert.equal(q.read(author,envelope.submissionId).envelope.payload.notes,'synthetic');
});
test('only scoped P3 may review; revision drift blocks validation without overwriting cloud',()=>{
 const {q,set}=fixture();
 q.submit(author,envelope);
 assert.throws(()=>q.review(coord,envelope.submissionId,1,'VALIDAR'),/ACESSO_NEGADO/);
 assert.throws(()=>q.review(account(['P3'],'0000004',[]),envelope.submissionId,1,'VALIDAR'),/ACESSO_NEGADO/);
 const record={type:envelope.type,reportId:envelope.reportId,serviceId:envelope.serviceId,...scope,autorMatricula:author.matricula,revision:2};
 set(record);
 const conflict=q.review(p3,envelope.submissionId,1,'VALIDAR');
 assert.equal(conflict.state,'CONFLITO');assert.equal(conflict.observedRevision,2);assert.equal(record.revision,2);
 assert.throws(()=>q.review(p3,envelope.submissionId,1,'REJEITAR'),/REVISAO_DIVERGENTE/);
 assert.equal(q.review(p3,envelope.submissionId,2,'REJEITAR').state,'REJEITADO');
});
test('valid review is only a candidate for atomic CAS, not consolidation',()=>{
 const {q}=fixture();q.submit(author,envelope);
 assert.equal(q.review(p3,envelope.submissionId,1,'VALIDAR').state,'VALIDADO_PARA_CAS');
 assert.throws(()=>q.review(p3,envelope.submissionId,2,'VALIDAR'),/REVISAO_DIVERGENTE/);
});
