'use strict';
// R294: policy core only. No session authentication or production integration.
// Trusted account and resource objects must be resolved on the server.
const ROLES=Object.freeze(['OPERACIONAL','MOTORISTA','COORDENADOR','P3','GESTAO','GESTOR_SISTEMA','MOTOMECANIZACAO']);
const STATUS=Object.freeze(['PENDENTE','APROVADO','NEGADO','DESATIVADO','EXCLUIDO']);
const GRANTS=Object.freeze({
  OPERACIONAL:['operacao.write','cirvc.write','traslado.write'],
  MOTORISTA:['checklist.write','fleet.read','fleet.register','fleet.maintenance.submit','fleet.photo.attach'],
  MOTOMECANIZACAO:['fleet.read','fleet.manage','fleet.maintenance.submit','fleet.maintenance.confirm','fleet.pending.resolve','fleet.photo.remove','fleet.photo.attach'],
  COORDENADOR:['rco.read','rco.write','rco.consolidate','rsd.review','contingencia.review'],
  P3:['rco.read','rco.write','rco.consolidate','rsd.review','p3.read','p3.write','contingencia.review'],
  GESTAO:['gestao.read','gestao.write'],
  GESTOR_SISTEMA:['accounts.manage','fleet.pre_register']
});
const BASE=Object.freeze(['bo.write','rsd.write','rsd.read-own','contingencia.submit-own']);
const OWN_ONLY=Object.freeze([...BASE,'operacao.write','cirvc.write','traslado.write','checklist.write','fleet.maintenance.submit']);
function validMatricula(v){return typeof v==='string'&&/^[0-9]{7}$/.test(v);}
function validBirth(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v&&d.getUTCFullYear()>=1900&&d<=new Date();}
function validateRegistration(input, catalog){
 if(!input||typeof input!=='object')throw Error('CADASTRO_INVALIDO');
 if(!validMatricula(input.matricula)||!validBirth(input.nascimento))throw Error('CADASTRO_INVALIDO');
 const name=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=160?v.trim():null;
 const nome=name(input.nomeCompleto),qra=name(input.nomeGuerra);
 if(!nome||!qra||!Array.isArray(catalog))throw Error('CADASTRO_INVALIDO');
 const scope=catalog.find(x=>x&&x.unidade===input.unidade&&x.subunidade===input.subunidade);
 if(!scope)throw Error('LOTACAO_INVALIDA');
 const requested=Array.isArray(input.funcoes)?[...new Set(input.funcoes)]:[];
 if(requested.some(x=>!ROLES.includes(x)||x==='GESTOR_SISTEMA'))throw Error('FUNCAO_INVALIDA');
 return {matricula:input.matricula,nomeCompleto:nome,nomeGuerra:qra,nascimento:input.nascimento,unidade:scope.unidade,subunidade:scope.subunidade,funcoesSolicitadas:requested,status:'PENDENTE',funcoes:[]};
}
function validScope(s){return !!s&&typeof s.unidade==='string'&&s.unidade.length>0&&typeof s.subunidade==='string'&&s.subunidade.length>0;}
function hasScope(account,resource){return validScope(resource)&&Array.isArray(account.escopos)&&account.escopos.some(s=>validScope(s)&&s.unidade===resource.unidade&&s.subunidade===resource.subunidade);}
function eligible(account){return !!account&&validMatricula(account.matricula)&&account.status==='APROVADO'&&account.mustChangePassword===false&&Array.isArray(account.funcoes)&&account.funcoes.every(r=>ROLES.includes(r));}
function can(account,permission,resource){
 if(!eligible(account))return false;
 if(permission==='accounts.manage')return account.funcoes.includes('GESTOR_SISTEMA');
 const allowed=BASE.includes(permission)||account.funcoes.some(r=>GRANTS[r].includes(permission));
 if(!allowed||!hasScope(account,resource))return false;
 if(OWN_ONLY.includes(permission))return resource.autorMatricula===account.matricula;
 return true;
}
function authorSnapshot(account,scope=account){
 const validName=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=160;
 if(!eligible(account)||!hasScope(account,scope)||!validName(account.nomeCompleto)||!validName(account.nomeGuerra))throw Error('AUTOR_NAO_AUTORIZADO');
 return {matricula:account.matricula,nomeCompleto:account.nomeCompleto,nomeGuerra:account.nomeGuerra,unidade:scope.unidade,subunidade:scope.subunidade};
}
module.exports={ROLES,STATUS,validMatricula,validateRegistration,can,authorSnapshot};
