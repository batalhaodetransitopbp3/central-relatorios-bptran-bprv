'use strict';
/*
 * R265: conservative, read-only change allowlist for a protected main.
 * Until external R163 is authorized, only documentation/tests/the exact
 * CI baseline can be reviewed. This NEVER authorizes release or deploy.
 *
 * Security: git --name-only loses the SOURCE of a rename. Parse the
 * full raw diff, including original path, new path and both file modes.
 * A rename of apps_script_v10.gs to tests/payload.json must be blocked.
 */
const cp=require('node:child_process');
const crypto=require('node:crypto');
// R292: one candidate only, and only after separate administrator activation.
const PINNED_RELEASE_DIGEST='9555d90f9762a0d2a134c3285bf88db02eca416d1bebb2b582011cc6e5eab1f1';
// Integrated RSD/ROP/RCO and passage content integrity hotfix PR #54 only.
const PINNED_RSD_HOTFIX_DIGEST='15ffe379d364be5ec76baa4e0631f926e1cc1f0fb4501f1fbe0ed18013ef53ca';
const PINNED_RSD_HOTFIX_PATHS=new Map([
 ["apps_script_v10.gs",'M'],
 ["gas_deploy/Código.js",'M'],
 ["relatorio_cpu.html",'M'],
 ["relatorio_cpu_ios.html",'M'],
 ["relatorio_servico_diario.html",'M'],
 ["relatorio_servico_diario_ios.html",'M'],
 ["tests/passage_content_integrity.test.js",'A'],
 ["tests/passage_content_roundtrip.test.js",'A'],
 ["tests/rco_linked_modules.test.js",'M'],
 ["tests/rco_rop_origin_feedback.test.js",'A'],
 ["tests/rsd_exceptional_continuity_operation_scope.test.js",'A'],
 ["tests/service_start_window.test.js",'M']
]);

// PR #57: exact RCO frontend scope hotfix. Requires independent admin activation.
const PINNED_RCO_SCOPE_DIGEST='0c68998601c4b3be6cacba95933b025f88e1f5bc4e1e3cdfc090a7427b507f21';
const PINNED_RCO_SCOPE_PATHS=new Map([
 ['relatorio_cpu.html','M'],
 ['relatorio_cpu_ios.html','M'],
 ['tests/rco_existing_scope_regression.test.js','A'],
 ['tests/rco_metrics_cloud_divergence.test.js','M']
]);

// PR #59: exact administrative RCO candidate. Still requires independent
// release preparation and explicit administrative activation of this digest.
const PINNED_ADMIN_RCO_DIGEST='39fbb23071fbdb43aeaac30a11031bb20ae23cf33d13154d5ed4bc71b18ea611';
const PINNED_ADMIN_RCO_PATHS=new Map([["apps_script_v10.gs","M"],["gas_deploy/Código.js","M"],["gestao_sistema.html","M"],["docs/ADMIN_RCO_CONSOLIDACAO.md","A"],["tests/admin_rco_backend_integrated.test.js","A"],["tests/admin_rco_consolidacao.test.js","A"]]);

const BASE_RE=/^[a-f0-9]{40,64}$/i;
const PERMITTED_EXACT=new Set([
  '.gitignore',
  '.github/workflows/r265_central_main_baseline.yml',
  'ci/r265_main_source_change_guard.cjs',
  'tests/r265_main_source_change_guard.test.cjs'
]);
function validPath(name){
 return typeof name==='string' && name.length>=1 && name.length<=1024 &&
  !name.includes('\\') && !name.includes('\u0000') &&
  !name.startsWith('/') && !name.startsWith('../') &&
  !name.split('/').includes('..') && !name.split('/').includes('.');
}
function allowedPath(name){
 if(!validPath(name))return false;
 if(PERMITTED_EXACT.has(name))return true;
 if(/^(?:docs\/)?[A-Za-z0-9_./-]+\.md$/.test(name) &&
    !name.startsWith('.github/'))return true;
 if(/^tests\/[A-Za-z0-9_./-]+\.(?:test\.(?:js|cjs)|json)$/.test(name))
  return true;
 return false;
}
function evaluate(changed){
 if(!Array.isArray(changed)||!changed.length)
  return Object.freeze({result:'BLOCKED',reason:'EMPTY_CHANGE_SET',
   allowed:[],blocked:[],productionRelease:'NO_GO',
   releaseAllowed:false,productionDeployExecuted:false});
 const unique=[...new Set(changed)];
 const blocked=unique.filter(name=>!allowedPath(name));
 return Object.freeze({
  result:blocked.length?'BLOCKED':'ALLOW_NONPRODUCTION_REVIEW',
  reason:blocked.length?'PRODUCTION_SOURCE_OR_UNTRUSTED_PATH_CHANGED':
   'NO_PRODUCTION_FILES_CHANGED',
  allowed:unique.filter(allowedPath),blocked,
  productionRelease:'NO_GO',
  releaseAllowed:false,
  productionDeployExecuted:false
 });
}
function rawChanges(base,head='HEAD',cwd=process.cwd()){
 if(!BASE_RE.test(base))throw new Error('R265_MISSING_TRUSTED_BASE_SHA');
 if(head!=='HEAD')throw new Error('R265_UNTRUSTED_HEAD_REF');
 // Never use a shell. The base must be a 40/64-char object ID, not an
 // attacker-controlled ref, and the head must be the checked-out commit.
 const raw=cp.execFileSync('git',
  ['-c','core.quotePath=false','diff','--raw','--no-abbrev',
   '--no-ext-diff','--no-textconv','--find-renames','-z',
   '--diff-filter=ACDMRTUXB',base,'HEAD'],
  {cwd,maxBuffer:3e6,stdio:['ignore','pipe','pipe']});
 return raw;
}
function releaseDiffDigest(base,cwd=process.cwd()){
 return crypto.createHash('sha256').update(rawChanges(base,'HEAD',cwd)).digest('hex');
}
function changedEntries(base,head='HEAD',cwd=process.cwd()){
 const raw=rawChanges(base,head,cwd).toString('utf8');
 if(!raw)return [];
 const tokens=raw.split('\u0000');
 if(tokens[tokens.length-1]!=='')
  throw new Error('R265_INVALID_GIT_RAW_TERMINATION');
 tokens.pop();
 const entries=[];
 let i=0;
 while(i<tokens.length){
  // Example:
  // :100644 100644 <oldsha> <newsha> R100\0old\0new\0
  const match=/^:([0-7]{6}) ([0-7]{6}) ([0-9a-f]{40,64}) ([0-9a-f]{40,64}) ([A-Z])([0-9]{0,3})$/.exec(tokens[i++]);
  if(!match)throw new Error('R265_INVALID_GIT_DIFF_RECORD');
  const [,oldMode,newMode,, ,status]=match;
  const source=tokens[i++];
  const renamed=status==='R'||status==='C';
  const destination=renamed?tokens[i++]:source;
  if(!validPath(source)||!validPath(destination))
   throw new Error('R265_INVALID_GIT_PATH');
  entries.push(Object.freeze({status,oldMode,newMode,source,destination}));
 }
 return entries;
}
function changedFiles(base,head='HEAD',cwd=process.cwd()){
 const paths=changedEntries(base,head,cwd).flatMap(e=>
  e.source===e.destination?[e.source]:[e.source,e.destination]);
 return [...new Set(paths)];
}
function evaluateEntries(entries){
 if(!Array.isArray(entries))
  throw new Error('R265_ENTRIES_REQUIRED');
 const names=[...new Set(entries.flatMap(e=>e&&e.source===e.destination?
  [e.source]:[e?.source,e?.destination]))];
 const paths=evaluate(names);
 const unsafe=entries.filter(e=>{
  if(!e||!['A','M','R','C'].includes(e.status))return true;
  // Regular files only. Block symlink 120000, gitlink 160000,
  // executable flag changes, and any file deletion until peer review.
  if(e.newMode!=='100644')return true;
  if(e.status==='A')return e.oldMode!=='000000';
  return e.oldMode!=='100644';
 });
 const blocked=[...new Set([
  ...paths.blocked,
  ...unsafe.flatMap(e=>e?[e.source,e.destination]:['INVALID_ENTRY'])
 ])].filter(Boolean);
 return Object.freeze({
  result:blocked.length?'BLOCKED':paths.result,
  reason:unsafe.length?'UNSAFE_GIT_FILE_MODE_OR_CHANGE_TYPE':paths.reason,
  allowed:paths.allowed.filter(x=>!blocked.includes(x)),
  blocked,
  productionRelease:'NO_GO',
  releaseAllowed:false,
  productionDeployExecuted:false
 });
}
function evaluatePinnedRelease(entries,digest,activation){
 const ordinary=evaluateEntries(entries);
 if(ordinary.result==='ALLOW_NONPRODUCTION_REVIEW')return ordinary;
 // Never authorize deletions, links, executable modes, renames or an empty diff.
 // The exact raw diff includes old/new blob IDs, paths and modes. A single
 // changed byte or any extra file changes the required fingerprint.
 const isLegacy=digest===PINNED_RELEASE_DIGEST&&Array.isArray(entries)&&entries.length===51;
 const isRsd=digest===PINNED_RSD_HOTFIX_DIGEST&&Array.isArray(entries)&&entries.length===PINNED_RSD_HOTFIX_PATHS.size&&
   new Set(entries.map(e=>e?.source)).size===PINNED_RSD_HOTFIX_PATHS.size&&entries.every(e=>PINNED_RSD_HOTFIX_PATHS.get(e?.source)===e?.status);
 const isRcoScope=digest===PINNED_RCO_SCOPE_DIGEST&&Array.isArray(entries)&&entries.length===PINNED_RCO_SCOPE_PATHS.size&&
   new Set(entries.map(e=>e?.source)).size===PINNED_RCO_SCOPE_PATHS.size&&entries.every(e=>PINNED_RCO_SCOPE_PATHS.get(e?.source)===e?.status);
 const isAdminRco=digest===PINNED_ADMIN_RCO_DIGEST&&Array.isArray(entries)&&entries.length===PINNED_ADMIN_RCO_PATHS.size&&
   new Set(entries.map(e=>e?.source)).size===PINNED_ADMIN_RCO_PATHS.size&&entries.every(e=>PINNED_ADMIN_RCO_PATHS.get(e?.source)===e?.status);
 if(!Array.isArray(entries)||(!isLegacy&&!isRsd&&!isRcoScope&&!isAdminRco)||
    ordinary.reason==='UNSAFE_GIT_FILE_MODE_OR_CHANGE_TYPE'||
    !entries.every(e=>e&&['A','M'].includes(e.status)&&e.source===e.destination&&
       validPath(e.source)&&e.newMode==='100644'&&
       (e.status==='A'?e.oldMode==='000000':e.oldMode==='100644'))||
    activation!==digest)return ordinary;
 return Object.freeze({
   result:'ALLOW_PINNED_RELEASE_REVIEW',
   reason:'EXACT_CANDIDATE_AND_ADMIN_ACTIVATION',
   allowed:entries.map(e=>e.source),blocked:[],
   productionRelease:'SCOPED_MERGE_ELIGIBLE',
   releaseAllowed:false,productionDeployExecuted:false,
   historicalR163:'NO_GO_NOT_INDEPENDENTLY_ATTESTED'
 });
}
if(require.main===module){
 try{
  const sha=process.env.R265_TRUSTED_BASE_SHA||'';
  const result=evaluatePinnedRelease(changedEntries(sha),releaseDiffDigest(sha),process.env.R265_APPROVED_RELEASE_DIGEST||'');
  console.log('R265_BASELINE_CHANGE_GATE',JSON.stringify(result));
  if(!['ALLOW_NONPRODUCTION_REVIEW','ALLOW_PINNED_RELEASE_REVIEW'].includes(result.result))process.exitCode=3;
 }catch(error){
  console.error('R265_FAIL_CLOSED:',error.message);
  process.exitCode=4;
 }
}
module.exports={allowedPath,evaluate,changedFiles,changedEntries,evaluateEntries,releaseDiffDigest,evaluatePinnedRelease,PINNED_RELEASE_DIGEST,PINNED_RSD_HOTFIX_DIGEST};
