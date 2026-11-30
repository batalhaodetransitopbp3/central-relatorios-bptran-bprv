'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),p=require('../security/central_access_policy');
const scope={unidade:'UNIDADE_TESTE',subunidade:'SUBUNIDADE_TESTE'};
const user={matricula:'0123456',nomeCompleto:'Pessoa Sintetica',nomeGuerra:'TESTE',nascimento:'1990-01-01',...scope};
const account=(funcoes=[],extra={})=>({...user,status:'APROVADO',mustChangePassword:false,escopos:[scope],funcoes,...extra});
const own={...scope,autorMatricula:user.matricula};
test('matricula literal exactly seven digits, preserve leading zero',()=>{assert(p.validMatricula('0123456'));for(const x of [1234567,'123456','12345678','123-456',' 1234567'])assert.equal(p.validMatricula(x),false)});
test('registration requests functions but never self-approves or self-grants',()=>{const x=p.validateRegistration({...user,funcoes:['P3'],status:'APROVADO',escopos:[scope]},[scope]);assert.equal(x.status,'PENDENTE');assert.deepEqual(x.funcoes,[]);assert.deepEqual(x.funcoesSolicitadas,['P3']);assert.throws(()=>p.validateRegistration({...user,funcoes:['GESTOR_SISTEMA']},[scope]));assert.throws(()=>p.validateRegistration({...user,nascimento:'2020-02-30'},[scope]));assert.throws(()=>p.validateRegistration({...user,subunidade:'OUTRA'},[scope]));});
test('BO and RSD broadly accessible to approved account for own authorship',()=>{for(const role of [[],['MOTORISTA'],['P3']]){const a=account(role);assert(p.can(a,'bo.write',own));assert(p.can(a,'rsd.write',own));assert(!p.can(a,'rsd.write',{...own,autorMatricula:'7654321'}));}});
test('coordinator and P3 alone grant RCO; P3 is separately scoped',()=>{for(const r of [[],['OPERACIONAL'],['MOTORISTA'],['GESTAO'],['GESTOR_SISTEMA']])assert(!p.can(account(r),'rco.write',own));for(const r of ['COORDENADOR','P3'])assert(p.can(account([r]),'rco.consolidate',own));assert(!p.can(account(['COORDENADOR']),'p3.write',own));assert(p.can(account(['P3']),'p3.write',own));assert(!p.can(account(['P3']),'p3.write',{...own,subunidade:'OUTRA'}));});
test('driver role and operational grants can be combined',()=>{const a=account(['MOTORISTA','OPERACIONAL']);assert(p.can(a,'checklist.write',own));assert(p.can(a,'operacao.write',own));assert(!p.can(account([]),'checklist.write',own));});
test('account manager exclusive and unknown privileges denied',()=>{assert(p.can(account(['GESTOR_SISTEMA']),'accounts.manage'));assert(!p.can(account(['P3','GESTAO']),'accounts.manage'));assert(!p.can(account(['GESTOR_SISTEMA']),'rco.write',own));assert(!p.can(account(['P3']),'unlisted',own));});
test('deny pending, denied, disabled, excluded and forced initial password change',()=>{for(const status of ['PENDENTE','NEGADO','DESATIVADO','EXCLUIDO'])assert(!p.can(account(['GESTOR_SISTEMA'],{status}),'accounts.manage'));assert(!p.can(account(['P3'],{mustChangePassword:true}),'rco.write',own));assert(!p.can(account(['P3'],{mustChangePassword:undefined}),'rco.write',own));});
test('author snapshot excludes DOB, roles and credentials',()=>{const a=account(['P3'],{passwordHash:'synthetic'});assert.deepEqual(p.authorSnapshot(a),{matricula:user.matricula,nomeCompleto:user.nomeCompleto,nomeGuerra:user.nomeGuerra,...scope});assert.throws(()=>p.authorSnapshot({...a,status:'PENDENTE'}));});

test('operational and driver writes require own report in a granted scope',()=>{
 const a=account(['OPERACIONAL','MOTORISTA']);
 for(const permission of ['operacao.write','cirvc.write','traslado.write','checklist.write']){
  assert(p.can(a,permission,own));
  assert(!p.can(a,permission,{...own,autorMatricula:'7654321'}));
  assert(!p.can(a,permission,scope));
  assert(!p.can(a,permission,{...own,subunidade:'OUTRA'}));
 }
});
test('snapshot requires granted scope and valid approved identity',()=>{
 const other={unidade:scope.unidade,subunidade:'OUTRA'};
 for(const a of [account(['P3'],{escopos:[]}),account(['P3'],{escopos:[other]}),account(['INVALIDA']),account(['P3'],{nomeCompleto:' '}),account(['P3'],{mustChangePassword:true})]) assert.throws(()=>p.authorSnapshot(a),/AUTOR_NAO_AUTORIZADO/);
 assert.throws(()=>p.authorSnapshot(account(['P3']),other),/AUTOR_NAO_AUTORIZADO/);
 assert.deepEqual(p.authorSnapshot(account(['P3'],{escopos:[scope,other]}),other),{matricula:user.matricula,nomeCompleto:user.nomeCompleto,nomeGuerra:user.nomeGuerra,...other});
});
test('review and consolidation may address other authors only within granted scope',()=>{
 const other={...own,autorMatricula:'7654321'};
 for(const role of ['COORDENADOR','P3']){
  const a=account([role]);
  for(const perm of ['rco.consolidate','rsd.review','contingencia.review']){
   assert(p.can(a,perm,other));assert(!p.can(a,perm,{...other,subunidade:'OUTRA'}));
  }
  assert(!p.can(a,'rsd.write',other));
 }
});

test('fleet permissions require approved explicit roles and granted scope',()=>{
 const driver=account(['MOTORISTA']),mechanic=account(['MOTOMECANIZACAO']),admin=account(['GESTOR_SISTEMA']);
 for(const perm of ['fleet.manage','fleet.maintenance.confirm','fleet.pending.resolve','fleet.photo.remove']){
  assert(p.can(mechanic,perm,scope));
  assert(!p.can(mechanic,perm,{...scope,subunidade:'OUTRA'}));
  for(const a of [driver,admin,account(['P3','GESTAO','COORDENADOR']),account(['MOTOMECANIZACAO'],{status:'PENDENTE'})])assert(!p.can(a,perm,scope));
 }
 for(const perm of ['fleet.read','fleet.register'])assert(p.can(driver,perm,scope));
 assert(p.can(admin,'fleet.pre_register',scope));assert(!p.can(admin,'fleet.pre_register',{...scope,subunidade:'OUTRA'}));
 assert(!p.can(driver,'fleet.pre_register',scope));assert(!p.can(mechanic,'accounts.manage'));
 for(const a of [driver,mechanic]){assert(p.can(a,'fleet.maintenance.submit',own));assert(!p.can(a,'fleet.maintenance.submit',{...own,autorMatricula:'7654321'}));}
 const registration=p.validateRegistration({...user,funcoes:['MOTOMECANIZACAO']},[scope]);
 assert.deepEqual(registration.funcoes,[]);assert.deepEqual(registration.funcoesSolicitadas,['MOTOMECANIZACAO']);assert(!p.can(registration,'fleet.manage',scope));
});
