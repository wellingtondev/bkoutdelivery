const {test}=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('fs');
function load(name,calendar){
 const exports={};
 const code=ts.transpileModule(fs.readFileSync('src/app/core/'+name+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 new Function('exports','require',code)(exports,()=>calendar);
 return exports;
}
const {installments,ledgerRows}=load('fiado',load('shipment-calendar'));
test('Fiado keeps cents and returns to original day after February',()=>{
 const plan=installments(10000,3,'2028-01-31',0);
 assert.deepEqual(plan.map(r=>r.cents),[3334,3333,3333]);
 assert.deepEqual(plan.map(r=>r.date),['2028-01-31','2028-02-29','2028-03-31']);
 const entry={dates:plan.map(r=>r.date),cents:10000,paid:{0:'2028-01-30'}};
 const rows=ledgerRows(entry);
 assert.equal(rows.filter(r=>!r.paid).reduce((s,r)=>s+r.cents,0),6666);
 delete entry.paid[0];
 assert.equal(ledgerRows(entry).filter(r=>!r.paid).length,3);
});
test('Fiado daily interval crosses calendar year',()=>{
 assert.deepEqual(installments(200,2,'2026-12-27',7).map(r=>r.date),['2026-12-27','2027-01-03']);
});
test('Fiado rejects impossible dates, fractional counts and empty installments',()=>{
 for(const args of [[2,3,'2026-01-01',0],[10,1,'2026-02-29',0],[100,1.5,'2026-01-01',0],[100,2,'2026-01-01',-1]])assert.deepEqual(installments(...args),[]);
});
