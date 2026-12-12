'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const guard=require('../ci/r265_main_source_change_guard.cjs');
const digest='0c68998601c4b3be6cacba95933b025f88e1f5bc4e1e3cdfc090a7427b507f21';
const files=[['relatorio_cpu.html','M'],['relatorio_cpu_ios.html','M'],['tests/rco_existing_scope_regression.test.js','A'],['tests/rco_metrics_cloud_divergence.test.js','M']];
const entries=files.map(([source,status])=>({source,destination:source,status,oldMode:status==='A'?'000000':'100644',newMode:'100644'}));
test('PR57 exact digest remains blocked without admin activation',()=>{
 assert.equal(guard.evaluatePinnedRelease(entries,digest,'').result,'BLOCKED');
 assert.equal(guard.evaluatePinnedRelease(entries,'0'.repeat(64),digest).result,'BLOCKED');
 const eligible=guard.evaluatePinnedRelease(entries,digest,digest);
 assert.equal(eligible.result,'ALLOW_PINNED_RELEASE_REVIEW');
 assert.equal(eligible.releaseAllowed,false);
 assert.equal(eligible.productionDeployExecuted,false);
});
test('PR57 rejects modified path set, extra file, unsafe mode and duplicates',()=>{
 for(const bad of [
  [...entries,{...entries[0],source:'central_cloud.js',destination:'central_cloud.js'}],
  entries.map((e,i)=>i===0?{...e,newMode:'100755'}:e),
  entries.map((e,i)=>i===0?{...e,source:'central_cloud.js',destination:'central_cloud.js'}:e),
  [entries[0],entries[0],...entries.slice(2)]
 ])assert.equal(guard.evaluatePinnedRelease(bad,digest,digest).result,'BLOCKED');
});
