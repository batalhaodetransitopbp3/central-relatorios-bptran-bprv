'use strict';
// Static inventory only; never grants access or executes Apps Script. Fails closed on dispatch drift.
const fs=require('node:fs'),path=require('node:path');
function extract(src,start,end){
 const i=src.indexOf('function '+start+'('),j=src.indexOf('function '+end+'(',i+1);
 if(i<0||j<=i)throw Error('DISPATCH_NOT_FOUND');return src.slice(i,j);
}
function parse(src,method){
 const pattern=/^\s*(?:}\s*else\s+)?if\s*\(((?:action\s*===\s*'[a-z0-9-]+'(?:\s*\|\|\s*)?)+)\)\s*\{/gm;
 const matches=[...src.matchAll(pattern)],out=[];
 if(!matches.length)throw Error('EMPTY_DISPATCH');
 // Compare every action literal, independent of the branch parser.
 const all=[...src.matchAll(/action\s*===\s*'([a-z0-9-]+)'/g)].map(m=>m[1]);
 for(let i=0;i<matches.length;i++){
  const m=matches[i],body=src.slice(m.index+m[0].length,matches[i+1]?.index??src.length);
  const actions=[...m[1].matchAll(/'([a-z0-9-]+)'/g)].map(x=>x[1]);
  const hasToken=/\bassertToken_\s*\(/.test(body);
  const kinds=[...new Set([...body.matchAll(/\bassertToken_\s*\(\s*(?:p\.token|token)\s*,\s*([^;\n]+?)\)/g)].flatMap(x=>[...x[1].matchAll(/'([a-z-]+)'/g)].map(y=>y[1])))].sort();
  const delegated=/\bhandleApiReadViaGet_\s*\(/.test(body);
  for(const action of actions)out.push({method,action,dispatchIndex:i,legacyGuard:delegated?'GET_ALIAS':hasToken?'TOKEN_CHECK_PRESENT':action==='version'?'PUBLIC_VERSION':'DELEGATED_OR_UNCLASSIFIED',legacyKinds:delegated?[]:kinds,migration:'PENDING'});
 }
 if(JSON.stringify(out.map(x=>x.action))!==JSON.stringify(all))throw Error('UNPARSED_ACTION');
 return out;
}
function inventory(src){
 const get=parse(extract(src,'handleApiReadViaGet_','doGet'),'GET');
 const post=parse(extract(src,'doPost','assertToken_'),'POST');
 const known=new Set(get.map(x=>x.action));
 for(const r of post.filter(x=>x.legacyGuard==='GET_ALIAS'))if(!known.has(r.action))throw Error('UNKNOWN_GET_ALIAS');
 const duplicates=[];
 for(const method of [get,post]){
  const seen=new Set();
  for(const r of method){if(seen.has(r.action))duplicates.push({method:r.method,action:r.action,dispatchIndex:r.dispatchIndex});seen.add(r.action);}
 }
 return {schema:1,warning:'Legacy inventory is not authorization. Every route remains pending migration.',get,post,duplicates};
}
module.exports={inventory};
if(require.main===module){
 const root=path.join(__dirname,'..');
 const result=inventory(fs.readFileSync(path.join(root,'apps_script_v10.gs'),'utf8'));
 process.stdout.write(JSON.stringify(result,null,2)+'\n');
}
