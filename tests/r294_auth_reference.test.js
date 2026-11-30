'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createReferenceAuth}=require('../security/r294_auth_reference');
const scope={unidade:'TESTE',subunidade:'A'},other={unidade:'TESTE',subunidade:'B'};
const base={nomeCompleto:'Pessoa Sintetica',nomeGuerra:'TESTE',nascimento:'1990-01-01',...scope};
const admin={...base,matricula:'0000001',password:'Synthetic-Admin-Password!',escopos:[scope,other]};
const user={...base,matricula:'0000002',funcoes:['P3']};
const pass='Synthetic-User-Password!';
function fixture(){
 let t=Date.UTC(2026,0,1);
 const service=createReferenceAuth({catalog:[scope,other],bootstrap:admin,now:()=>t});
 const root=service.login(admin.matricula,admin.password).token;
 return {service,root,advance:ms=>{t+=ms;}};
}
function approved(s,root){
 s.register(user);
 return s.approve(root,user.matricula,1,{funcoes:['MOTORISTA'],escopos:[scope]});
}
test('registration cannot self-grant; admin grants only catalog scopes and non-root roles',()=>{
 const {service:s,root}=fixture();
 assert.deepEqual(s.register({...user,status:'APROVADO',escopos:[other]}),{accepted:true});
 assert.deepEqual(s.register(user),{accepted:true});
 const pending=s.inspect(root,user.matricula);
 assert.equal(pending.status,'PENDENTE');assert.deepEqual(pending.funcoes,[]);assert.deepEqual(pending.escopos,[]);
 assert.throws(()=>s.approve(root,user.matricula,1,{funcoes:['GESTOR_SISTEMA'],escopos:[scope]}));
 assert.throws(()=>s.approve(root,user.matricula,1,{funcoes:['P3'],escopos:[{unidade:'X',subunidade:'Y'}]}));
 assert.throws(()=>s.approve(root,user.matricula,9,{funcoes:['P3'],escopos:[scope]}));
 const {temporary}=s.approve(root,user.matricula,1,{funcoes:['MOTORISTA'],escopos:[scope]});
 const first=s.login(user.matricula,temporary);
 assert.equal(first.mustChangePassword,true);
 assert.throws(()=>s.authorize(first.token,'bo.write',{...scope,autorMatricula:user.matricula}));
 assert.throws(()=>s.inspect(first.token,user.matricula));
 assert.throws(()=>s.changePassword(first.token,'0000002-unsafe-password'));
 const full=s.changePassword(first.token,pass);
 assert.equal(full.mustChangePassword,false);
 assert.throws(()=>s.authorize(first.token,'fleet.read',scope));
 assert(s.authorize(full.token,'fleet.read',scope));assert(!s.authorize(full.token,'fleet.read',other));
 assert.throws(()=>s.login(user.matricula,temporary));
 assert(!JSON.stringify(s.inspect(root,user.matricula)).includes(temporary));
 assert(!JSON.stringify(s.audit(root)).includes(pass));
});
test('grant change, disable, logical delete and approval revoke previous sessions',()=>{
 const {service:s,root}=fixture(),a=approved(s,root);
 const full=s.changePassword(s.login(user.matricula,a.temporary).token,pass).token;
 const v=s.inspect(root,user.matricula).revision;
 assert.throws(()=>s.updateGrants(full,user.matricula,v,{funcoes:['P3'],escopos:[scope]}));
 s.updateGrants(root,user.matricula,v,{funcoes:['P3'],escopos:[other]});
 assert.throws(()=>s.authorize(full,'fleet.read',scope));
 const relog=s.login(user.matricula,pass).token;
 assert(s.authorize(relog,'p3.read',other));assert(!s.authorize(relog,'p3.read',scope));
 s.setStatus(root,user.matricula,v+1,'DESATIVADO');
 assert.throws(()=>s.authorize(relog,'p3.read',other));
 assert.throws(()=>s.login(user.matricula,pass));
 s.setStatus(root,user.matricula,v+2,'EXCLUIDO');
 assert.deepEqual(s.register(user),{accepted:true});
 assert.equal(s.inspect(root,user.matricula).status,'EXCLUIDO');
 assert.throws(()=>s.approve(root,user.matricula,v+3,{funcoes:[],escopos:[scope]}));
});
test('recovery is generic, expiring, single use, revoked sessions and password reset',()=>{
 const {service:s,root}=fixture(),a=approved(s,root);
 const old=s.changePassword(s.login(user.matricula,a.temporary).token,pass).token;
 assert.deepEqual(s.requestRecovery('9999999'),s.requestRecovery(user.matricula));
 const r=s.approveRecovery(root,user.matricula,s.inspect(root,user.matricula).revision);
 assert.throws(()=>s.authorize(old,'fleet.read',scope));
 assert.throws(()=>s.login(user.matricula,pass));
 const recovered=s.redeemRecovery(user.matricula,r.code);
 assert.throws(()=>s.redeemRecovery(user.matricula,r.code));
 assert.throws(()=>s.authorize(recovered.token,'fleet.read',scope));
 const full=s.changePassword(recovered.token,'Synthetic-Recovered-Password!');
 assert(s.authorize(full.token,'fleet.read',scope));
 assert(!JSON.stringify(s.audit(root)).includes(r.code));
});
test('expiration, logout and rate limit are enforced',()=>{
 const {service:s,root,advance}=fixture(),a=approved(s,root);
 advance(31*60*1000);
 assert.throws(()=>s.login(user.matricula,a.temporary));
 const v=s.inspect(root,user.matricula).revision;
 s.requestRecovery(user.matricula);
 const r=s.approveRecovery(root,user.matricula,v);
 advance(31*60*1000);
 assert.throws(()=>s.redeemRecovery(user.matricula,r.code));
 for(let i=0;i<5;i++)assert.throws(()=>s.login(admin.matricula,'wrong'));
 assert.throws(()=>s.login(admin.matricula,admin.password));
 advance(16*60*1000);
 const session=s.login(admin.matricula,admin.password).token;
 s.logout(session);assert.throws(()=>s.inspect(session,user.matricula));
 advance(8*60*60*1000);
 assert.throws(()=>s.inspect(root,user.matricula));
});
