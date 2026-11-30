'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {inventory}=require('../security/r294_legacy_route_inventory');
const root=path.join(__dirname,'..'),src=fs.readFileSync(path.join(root,'apps_script_v10.gs'),'utf8');
test('manifest matches current dispatchers and every route remains pending migration',()=>{
 const x=inventory(src);
 assert.deepEqual(x,JSON.parse(fs.readFileSync(path.join(root,'docs','R294_LEGACY_ROUTE_INVENTORY.json'),'utf8')));
 assert.equal(x.get.length,33);assert.equal(x.post.length,86);
 assert.equal(x.post.filter(r=>r.legacyGuard==='GET_ALIAS').length,33);
 assert(x.get.concat(x.post).every(r=>r.migration==='PENDING'));
 assert.deepEqual(x.duplicates.map(r=>r.action),['sistema-feedback-list']);
 assert.deepEqual(x.post.filter(r=>r.legacyGuard==='DELEGATED_OR_UNCLASSIFIED').map(r=>r.action),['sistema-feedback-enviar','rco-responsavel-validar']);
});
test('new action changes inventory and missing alias is rejected',()=>{
 const changed=src.replace("action === 'version'","action === 'version-new'");
 assert.throws(()=>inventory(changed),/UNKNOWN_GET_ALIAS/);
});
