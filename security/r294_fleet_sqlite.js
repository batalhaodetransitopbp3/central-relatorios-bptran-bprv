'use strict';
// R294 isolated durable adapter. Node v24+ only. No live Sheets/GAS or public service.
// Use a private directory. Caller owns authentication, backup, encryption and file ACL.
const {DatabaseSync}=require('node:sqlite');
const path=require('node:path');
function createFleetSqliteStore(file){
 if(typeof file!=='string'||!path.isAbsolute(file))throw Error('ARQUIVO_PRIVADO_NECESSARIO');
 const db=new DatabaseSync(file);
 db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;');
 db.exec('CREATE TABLE IF NOT EXISTS vehicles (id TEXT PRIMARY KEY, unit TEXT NOT NULL, prefix TEXT NOT NULL, plate TEXT NOT NULL UNIQUE, revision INTEGER NOT NULL, state TEXT NOT NULL, UNIQUE(unit,prefix)); CREATE TABLE IF NOT EXISTS receipts (id TEXT PRIMARY KEY, state TEXT NOT NULL);');
 const getV=db.prepare('SELECT state FROM vehicles WHERE id=?');
 const allV=db.prepare('SELECT state FROM vehicles ORDER BY id');
 const putV=db.prepare('INSERT INTO vehicles(id,unit,prefix,plate,revision,state) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,state=excluded.state WHERE vehicles.revision+1=excluded.revision AND vehicles.unit=excluded.unit AND vehicles.prefix=excluded.prefix AND vehicles.plate=excluded.plate');
 const getR=db.prepare('SELECT state FROM receipts WHERE id=?');
 const putR=db.prepare('INSERT INTO receipts(id,state) VALUES (?,?)');
 let tx=false;
 const decode=r=>r?JSON.parse(r.state):undefined;
 const write=()=>{if(!tx)throw Error('TRANSACAO_NECESSARIA');};
 const vehicles=Object.freeze({get:id=>decode(getV.get(id)),has:id=>!!getV.get(id),values:()=>allV.all().map(decode),set:(id,v)=>{write();if(id!==v.id||!Number.isSafeInteger(v.revision)||v.revision<1)throw Error('VTR_INVALIDA');const old=getV.get(id);if(!old&&v.revision!==1)throw Error('REVISAO_DIVERGENTE');if(putV.run(id,v.unidade,v.prefixo,v.placa,v.revision,JSON.stringify(v)).changes!==1)throw Error('REVISAO_DIVERGENTE');}});
 const receipts=Object.freeze({get:id=>decode(getR.get(id)),set:(id,v)=>{write();putR.run(id,JSON.stringify(v));}});
 function transaction(fn){
  if(tx)throw Error('TRANSACAO_ANINHADA');
  db.exec('BEGIN IMMEDIATE');tx=true;
  try{const result=fn();if(result&&typeof result.then==='function')throw Error('TRANSACAO_ASSINCRONA');db.exec('COMMIT');return result;}
  catch(e){db.exec('ROLLBACK');throw e;}finally{tx=false;}
 }
 return Object.freeze({vehicles,receipts,transaction,close:()=>{if(tx)throw Error('TRANSACAO_ATIVA');db.close();}});
}
module.exports={createFleetSqliteStore};
