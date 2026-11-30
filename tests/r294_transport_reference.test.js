'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {legacyView,shiftOptions,validateFinal,newRowId}=require('../security/r294_transport_reference');
const scope={unidade:'TESTE',subunidade:'A'};
const actor={matricula:'0000001',nomeCompleto:'Pessoa Sintetica',nomeGuerra:'TESTE',...scope,status:'APROVADO',mustChangePassword:false,funcoes:['OPERACIONAL'],escopos:[scope]};
const resource={reportId:'report-0001',serviceId:'service-001',autorMatricula:actor.matricula,...scope};
const journey={dayStart:'07:00',nightStart:'19:00'};
function fixture(){
 const row={id:newRowId(),brand:'Synthetic',model:'Synthetic',type:'Synthetic',localColetado:'Origin',localDeixado:'Destination',acts:['RECEBIMENTO','ENTREGA'],assinaturas:[{id:'signature-1',act:'RECEBIMENTO'},{id:'signature-2',act:'ENTREGA'}]};
 const refs=new Map([['signature-0',{rowId:null,act:'GERAL'}],['signature-1',{rowId:row.id,act:'RECEBIMENTO'}],['signature-2',{rowId:row.id,act:'ENTREGA'}]].map(([id,s])=>[id,{...resource,...s,status:'VERIFIED',signerName:'Synthetic signer',recordedAt:'2026-01-01T12:00:00Z'}]));
 const options={actor,resource,journey,resolveSignature:id=>refs.get(id)};
 const input={schema:'pmpb-reboque-traslados-v3',reportId:resource.reportId,serviceId:resource.serviceId,data:'2026-01-01',prefixo:'TESTE',responsavel:'Synthetic',shiftId:'12H_DIA',signature:{id:'signature-0'},vehicles:[row]};
 return {input,options,refs,row};
}
test('shifts follow supplied operational journey, including overnight and 24 hours',()=>{
 assert.deepEqual(shiftOptions(journey),[{id:'12H_DIA',start:'07:00',end:'19:00',hours:12},{id:'12H_NOITE',start:'19:00',end:'07:00',hours:12},{id:'24H',start:'07:00',end:'07:00',hours:24}]);
 assert.throws(()=>shiftOptions({dayStart:'08:00',nightStart:'19:00'}));
 assert.throws(()=>shiftOptions({dayStart:'25:00',nightStart:'13:00'}));
});
test('legacy place and general signature preserved without inventing per-act signatures',()=>{
 const old={schema:'pmpb-reboque-traslados-v2',reportId:'legacy-001',turno:'Legacy free text',signature:'Synthetic historical signature',vehicles:[{brand:'B',model:'M',type:'T',place:'Legacy place'}]};
 const v=legacyView(old);
 assert.equal(v.turnoLegado,old.turno);assert.equal(v.signature,old.signature);assert(v.readOnly);
 assert.equal(v.vehicles[0].localLegado,'Legacy place');assert.equal(v.vehicles[0].localColetado,null);assert.equal(v.vehicles[0].localDeixado,null);assert.deepEqual(v.vehicles[0].assinaturas,[]);
});
test('verified signature per vehicle and act plus general signature; server-derived author',()=>{
 const {input,options,row}=fixture();
 const v=validateFinal({...input,author:{matricula:'9999999'}},options);
 assert.equal(v.author.matricula,actor.matricula);assert.equal(v.vehicles[0].id,row.id);
 assert.equal(v.vehicles[0].assinaturas.length,2);assert.equal(v.signature.act,'GERAL');
 assert.deepEqual(Object.keys(v.vehicles[0]).slice(2,5),['brand','model','type']);
 const one={...row,acts:['ENTREGA'],assinaturas:[row.assinaturas[1]]};
 assert.equal(validateFinal({...input,vehicles:[one]},options).vehicles[0].assinaturas.length,1);
});
test('missing, mismatched, duplicate, unverified or cross-report signature rejected',()=>{
 const {input,options,row,refs}=fixture();
 for(const bad of [{...row,assinaturas:[row.assinaturas[0]]},{...row,assinaturas:[{id:'signature-2',act:'RECEBIMENTO'},row.assinaturas[1]]},{...row,localColetado:''}])assert.throws(()=>validateFinal({...input,vehicles:[bad]},options));
 assert.throws(()=>validateFinal({...input,vehicles:[row,row]},options));
 assert.throws(()=>validateFinal({...input,signature:{id:'signature-1'}},options));
 refs.get('signature-2').reportId='report-0002';assert.throws(()=>validateFinal(input,options));
 refs.get('signature-2').reportId=resource.reportId;refs.get('signature-2').status='UNVERIFIED';assert.throws(()=>validateFinal(input,options));
});
test('authorization and exact service binding required',()=>{
 const {input,options}=fixture();
 assert.throws(()=>validateFinal(input,{...options,actor:{...actor,funcoes:['MOTORISTA']}}),/ACESSO_NEGADO/);
 assert.throws(()=>validateFinal(input,{...options,resource:{...resource,autorMatricula:'9999999'}}),/ACESSO_NEGADO/);
 assert.throws(()=>validateFinal({...input,serviceId:'service-002'},options));
 assert.throws(()=>validateFinal({...input,data:'2026-02-30'},options));
 assert.notEqual(newRowId(),newRowId());
});
