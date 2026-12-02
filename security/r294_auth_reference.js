'use strict';
// R294 reference adapter: Node only, in-memory, synthetic fixtures. NOT a GAS or production auth service.
// All state transitions are synchronous here; a durable adapter MUST implement atomic CAS + audit.
const crypto=require('node:crypto');
const {ROLES,validMatricula,validateRegistration,can}=require('./central_access_policy');
const copy=x=>structuredClone(x);
const hashToken=x=>crypto.createHash('sha256').update(x).digest('hex');
const token=()=>crypto.randomBytes(32).toString('base64url');
const fail=code=>{throw Error(code);};
const SCRYPT={N:32768,r:8,p:3,maxmem:64*1024*1024};
function passwordOK(p,a){
 return typeof p==='string'&&p.length>=15&&p.length<=128&&!p.includes(a.matricula)&&!p.includes(a.nascimento||'1900-01-01');
}
function derive(p,salt){return crypto.scryptSync(p,salt,32,SCRYPT);}
function credential(p){
 const salt=crypto.randomBytes(16);return {salt:salt.toString('hex'),hash:derive(p,salt).toString('hex')};
}
function matches(p,c){
 if(typeof p!=='string'||p.length>128||!c)return false;
 return crypto.timingSafeEqual(derive(p,Buffer.from(c.salt,'hex')),Buffer.from(c.hash,'hex'));
}
function createReferenceAuth({catalog,bootstrap,now=Date.now}){
 if(!Array.isArray(catalog)||!bootstrap||!validMatricula(bootstrap.matricula))fail('BOOTSTRAP_INVALIDO');
 const sites=copy(catalog);
 const accounts=new Map(),secrets=new Map(),sessions=new Map(),recovery=new Map(),attempts=new Map(),audit=[];
 const dummy=credential(token());
 const TTL=8*60*60*1000,TEMP=30*60*1000,WINDOW=15*60*1000,MAX=5;
 function scopes(input){
  if(!Array.isArray(input)||input.length===0||input.length>sites.length)fail('ESCOPO_INVALIDO');
  const result=[];
  for(const s of input){
   if(!s||!sites.some(c=>c.unidade===s.unidade&&c.subunidade===s.subunidade))fail('ESCOPO_INVALIDO');
   if(result.some(c=>c.unidade===s.unidade&&c.subunidade===s.subunidade))fail('ESCOPO_DUPLICADO');
   result.push({unidade:s.unidade,subunidade:s.subunidade});
  }return result;
 }
 const seed=validateRegistration({...bootstrap,funcoes:[]},sites);
 if(!passwordOK(bootstrap.password,seed))fail('SENHA_INVALIDA');
 accounts.set(seed.matricula,{...seed,status:'APROVADO',funcoes:['GESTOR_SISTEMA'],escopos:scopes(bootstrap.escopos),mustChangePassword:false,revision:1});
 secrets.set(seed.matricula,credential(bootstrap.password));
 function event(actor,target,action,revision){audit.push({actor,target,action,revision,at:now()});}
 function readAccount(id){return accounts.has(id)?copy(accounts.get(id)):null;}
 function revoke(id){
  for(const [key,s] of sessions)if(s.id===id)sessions.delete(key);
  recovery.delete(id);attempts.delete(id);
 }
 function change(a,patch,actor,action){
  const updated={...a,...patch,revision:a.revision+1};
  accounts.set(a.matricula,updated);revoke(a.matricula);event(actor,a.matricula,action,updated.revision);return updated;
 }
 function session(raw,restricted=false){
  if(typeof raw!=='string'||raw.length!==43)fail('SESSAO_INVALIDA');
  const key=hashToken(raw),s=sessions.get(key),a=s&&accounts.get(s.id);
  if(!s||!a||s.expires<=now()||s.revision!==a.revision||a.status!=='APROVADO'||(!restricted&&a.mustChangePassword)){if(s&&s.expires<=now())sessions.delete(key);fail('SESSAO_INVALIDA');}
  return a;
 }
 function manager(raw){const a=session(raw);if(!can(a,'accounts.manage'))fail('ACESSO_NEGADO');return a;}
 function target(raw,id,revision){
  const admin=manager(raw),a=accounts.get(id);
  if(!a||a.revision!==revision||a.matricula===admin.matricula||a.funcoes.includes('GESTOR_SISTEMA'))fail('ALTERACAO_INVALIDA');
  return [admin,a];
 }
 function issue(a,deadline=Infinity){const raw=token(),time=now();for(const [k,s] of sessions)if(s.expires<=time)sessions.delete(k);sessions.set(hashToken(raw),{id:a.matricula,revision:a.revision,expires:Math.min(deadline,time+(a.mustChangePassword?TEMP:TTL))});return {token:raw,mustChangePassword:a.mustChangePassword};}
 function register(input){
  const a=validateRegistration(input,sites);
  if(!accounts.has(a.matricula)){accounts.set(a.matricula,{...a,escopos:[],mustChangePassword:true,revision:1});event(a.matricula,a.matricula,'CADASTRO',1);}
  return {accepted:true}; // same response for duplicate, including logical deletion
 }
 function approve(raw,id,revision,grants){
  const [admin,a]=target(raw,id,revision);
  if(!['PENDENTE','NEGADO','DESATIVADO'].includes(a.status)||!grants||!Array.isArray(grants.funcoes)||grants.funcoes.some(r=>!ROLES.includes(r)||r==='GESTOR_SISTEMA'))fail('APROVACAO_INVALIDA');
  const escopos=scopes(grants.escopos),temporary=token(),c=credential(temporary);
  const next=change(a,{status:'APROVADO',funcoes:[...new Set(grants.funcoes)],escopos,mustChangePassword:true},admin.matricula,'APROVACAO');
  secrets.set(id,{...c,expires:now()+TEMP});return {account:copy(next),temporary};
 }
 function setStatus(raw,id,revision,status){
  const [admin,a]=target(raw,id,revision);
  const allowed={PENDENTE:['NEGADO','EXCLUIDO'],APROVADO:['DESATIVADO','EXCLUIDO'],NEGADO:['EXCLUIDO'],DESATIVADO:['EXCLUIDO'],EXCLUIDO:[]};
  if(!allowed[a.status].includes(status))fail('TRANSICAO_INVALIDA');
  secrets.delete(id);return copy(change(a,{status,funcoes:[],escopos:[],mustChangePassword:true},admin.matricula,status));
 }
 function updateGrants(raw,id,revision,grants){
  const [admin,a]=target(raw,id,revision);
  if(a.status!=='APROVADO'||!grants||!Array.isArray(grants.funcoes)||grants.funcoes.some(r=>!ROLES.includes(r)||r==='GESTOR_SISTEMA'))fail('ALTERACAO_INVALIDA');
  return copy(change(a,{funcoes:[...new Set(grants.funcoes)],escopos:scopes(grants.escopos)},admin.matricula,'ESCOPO_ALTERADO'));
 }
 function login(id,password){
  if(!validMatricula(id)||typeof password!=='string'||password.length>128)fail('CREDENCIAIS_INVALIDAS');
  const a=accounts.get(id),key=a?id:'unknown',time=now();
  const prev=attempts.get(key),n=prev&&prev.until>time?prev.count:0;
  if(n>=MAX)fail('CREDENCIAIS_INVALIDAS');
  const c=secrets.get(id),ok=matches(password,c||dummy);
  if(!a||a.status!=='APROVADO'||!c||(c.expires!==undefined&&c.expires<=time)||!ok){
   attempts.set(key,{count:n+1,until:n?prev.until:time+WINDOW});fail('CREDENCIAIS_INVALIDAS');
  }
  attempts.delete(key);return issue(a,c.expires);
 }
 function changePassword(raw,newPassword,currentPassword){
  const a=session(raw,true),old=secrets.get(a.matricula);
  if(!a.mustChangePassword&&!matches(currentPassword,old))fail('CREDENCIAIS_INVALIDAS');
  if(!passwordOK(newPassword,a)||matches(newPassword,old))fail('SENHA_INVALIDA');
  const c=credential(newPassword),next=change(a,{mustChangePassword:false},a.matricula,'SENHA_ALTERADA');
  secrets.set(a.matricula,c);return issue(next);
 }
 function requestRecovery(id){
  const a=accounts.get(id);
  const existing=recovery.get(id);
  if(a&&a.status==='APROVADO'&&(!existing||existing.expires<=now()))recovery.set(id,{requested:true,expires:now()+WINDOW});
  return {accepted:true};
 }
 function approveRecovery(raw,id,revision){
  const [admin,a]=target(raw,id,revision),req=recovery.get(id);
  if(a.status!=='APROVADO'||!req||!req.requested||req.expires<=now())fail('RECUPERACAO_INVALIDA');
  const code=token(),next=change(a,{mustChangePassword:true},admin.matricula,'RECUPERACAO_LIBERADA');
  secrets.delete(id);recovery.set(id,{hash:hashToken(code),expires:now()+TEMP,revision:next.revision,count:0});
  return {code,revision:next.revision};
 }
 function redeemRecovery(id,code){
  const a=accounts.get(id),r=recovery.get(id);
  if(!a||a.status!=='APROVADO'||!r||!r.hash||r.revision!==a.revision||r.expires<=now()||r.count>=MAX)fail('RECUPERACAO_INVALIDA');
  if(typeof code!=='string'||code.length!==43||!crypto.timingSafeEqual(Buffer.from(hashToken(code),'hex'),Buffer.from(r.hash,'hex'))){r.count++;fail('RECUPERACAO_INVALIDA');}
  recovery.delete(id);event(id,id,'RECUPERACAO_UTILIZADA',a.revision);return issue(a,r.expires);
 }
 function authorize(raw,permission,resource){return can(session(raw),permission,resource);}
 function logout(raw){if(typeof raw==='string'&&raw.length===43)sessions.delete(hashToken(raw));}
 return Object.freeze({register,approve,setStatus,updateGrants,login,changePassword,requestRecovery,approveRecovery,redeemRecovery,authorize,logout,
  resolveActor(raw){return copy(session(raw));}, // Internal server adapter only; never expose raw account in a public route.
  inspect(raw,id){manager(raw);return readAccount(id);},audit(raw){manager(raw);return copy(audit);}});
}
module.exports={createReferenceAuth};
