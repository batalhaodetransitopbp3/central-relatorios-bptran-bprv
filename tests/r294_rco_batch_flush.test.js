'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..'),src=fs.readFileSync(path.join(root,'apps_script_v10.gs'),'utf8');
const extract=(name,next)=>{const start=src.indexOf('function '+name+'('),end=src.indexOf(next,start+1);assert(start>=0&&end>start);return src.slice(start,end);};
const headers=['ID','HORA_INICIO','HORA_FIM','VALUE'];
function fixture(entries,adds={},failAt=0){
 const calls=[],written=new Map(),formats=new Set();let count=0;
 const sheet={getLastRow:()=>1000,getRange:(start,col,rows,cols)=>({
  setValues(matrix){count++;if(count===failAt)throw Error('synthetic write failure');assert.equal(matrix.length,rows);assert(matrix.every(r=>r.length===cols));calls.push({start,rows});matrix.forEach((r,i)=>written.set(start+i,[...r]));},
  setNumberFormat(fmt){assert.equal(fmt,'@');for(let i=0;i<rows;i++)formats.add((start+i)+':'+col);}
 })};
 const ctx={rowFor_:(h,o)=>h.map(k=>o[k]??''),sheetColumnTemporalKind_:k=>k.startsWith('HORA_')?'time':'other',isClockText_:v=>typeof v==='string'&&/^\d{2}:\d{2}$/.test(v)};
 vm.createContext(ctx);vm.runInContext(extract('primeClockTextColumns_','function primeDataServicoTextColumn_')+extract('rcoIndexFlush_','/**'),ctx);
 const idx={headers,sheet,keyField:'ID',byKey:{},pendingUpserts:entries,pendingAppendsByKey:adds,pendingAppends:[]},perf={trackedSheetWrites:0};
 return {ctx,idx,perf,calls,written,formats};
}
const row=(n,h1='07:00',h2='19:00')=>({_row:n,ID:'row-'+n,HORA_INICIO:h1,HORA_FIM:h2,VALUE:n});
test('sorts contiguous dirty rows, leaves gaps untouched, appends and updates index',()=>{
 const f=fixture({c:row(7),a:row(2),b:row(3),d:row(8),e:row(10)},{new:{ID:'new',HORA_INICIO:'08:00',_pendingNew:true}});
 f.ctx.rcoIndexFlush_(f.idx,f.perf);
 assert.deepEqual(f.calls,[{start:2,rows:2},{start:7,rows:2},{start:10,rows:1},{start:1001,rows:1}]);
 assert.deepEqual([...f.written.keys()],[2,3,7,8,10,1001]);assert.equal(f.perf.trackedSheetWrites,4);
 assert.equal(f.idx.byKey.new._row,1001);assert.equal(Object.keys(f.idx.pendingUpserts).length,0);
});
test('time formatting exactly follows old per-row behavior, including mixed types and blanks',()=>{
 const entries={a:row(2),b:row(3),c:row(4,0.5,'19:00'),d:row(5,'','19:00'),e:row(6,'07:00',''),f:row(7,'07:00','')};
 const f=fixture(entries);f.ctx.rcoIndexFlush_(f.idx,f.perf);
 const expected=new Set();for(const o of Object.values(entries))for(const [i,k] of [[2,'HORA_INICIO'],[3,'HORA_FIM']])if(/^\d{2}:\d{2}$/.test(String(o[k])))expected.add(o._row+':'+i);
 assert.deepEqual([...f.formats].sort(),[...expected].sort());assert.deepEqual(f.calls,[{start:2,rows:2},{start:4,rows:2},{start:6,rows:2}]);
});
test('150 contiguous existing updates use one call; long spans are bounded',()=>{
 const rows=Object.fromEntries(Array.from({length:450},(_,i)=>['k'+i,row(i+2)]));
 const f=fixture(rows);f.ctx.rcoIndexFlush_(f.idx,f.perf);assert.deepEqual(f.calls,[{start:2,rows:200},{start:202,rows:200},{start:402,rows:50}]);assert.equal(f.written.size,450);
 const g=fixture(Object.fromEntries(Array.from({length:150},(_,i)=>['k'+i,row(i+2)])));g.ctx.rcoIndexFlush_(g.idx,g.perf);assert.equal(g.perf.trackedSheetWrites,1);
});
test('partial failure retains pending upserts and never marks them complete',()=>{
 const f=fixture({a:row(2),b:row(4)}, {},2);
 assert.throws(()=>f.ctx.rcoIndexFlush_(f.idx,f.perf),/synthetic write failure/);
 assert.equal(Object.keys(f.idx.pendingUpserts).length,2);assert.equal(f.perf.trackedSheetWrites,1);
 f.ctx.rcoIndexFlush_(f.idx,f.perf);assert.equal(Object.keys(f.idx.pendingUpserts).length,0);assert.equal(f.written.size,2);
});
test('the two GAS mirrors remain byte-identical',()=>assert.deepEqual(fs.readFileSync(path.join(root,'apps_script_v10.gs')),fs.readFileSync(path.join(root,'gas_deploy','C\u00f3digo.js'))));

test('inconsistent index mapping fails before any write',()=>{
 const f=fixture({a:row(2),b:{...row(2),ID:'different'}});
 assert.throws(()=>f.ctx.rcoIndexFlush_(f.idx,f.perf),/RCO_INDEX_DUPLICATE_ROW/);
 assert.equal(f.calls.length,0);assert.equal(Object.keys(f.idx.pendingUpserts).length,2);
});
