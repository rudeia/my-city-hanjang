import assert from "node:assert/strict";
import {loadModule} from "./load-module.mjs";
const m=await loadModule("src/model.ts"),b=await loadModule("src/board.ts");
const c=await loadModule("src/comparisons.ts");
assert.equal(c.caseIds.length,6);
assert.deepEqual(Object.keys(c.contrasts).sort(),Object.keys(m.planningConcepts).sort());
for(const passage of Object.values(c.contrasts))assert.match(passage,/\. .+\?$/);
for(const id of c.caseIds){
  const {routes,concepts,sources,paper,test}=c.comparisons[id];
  assert.ok(m.planningSources[paper] && concepts.length>=2 && concepts.every(k=>m.planningConcepts[k]));
  assert.ok(sources.length && sources.every(([label,url])=>label && new URL(url).protocol==="https:"));
  assert.equal(new Set(routes.map(r=>r[0])).size,3);
  for(const [,inquiry,explanation] of routes){
    assert.match(inquiry,/\. .+\?$/);
    assert.ok(explanation && !inquiry.endsWith("까요?"));
  }
  const [q,options,answer,feedback]=test;
  assert.ok(q && options[answer] && new Set(options).size===3 && new Set(feedback).size===3);
}
for(const i of [0,1,2]){
  const {weights,scores}=c.weightResult(i);
  assert.equal(weights.reduce((a,b)=>a+b),100);
  assert.deepEqual(scores,[[81,68],[65,80],[69,82]][i]);
  if(i<2)assert.ok(c.comparisons.weights.routes[i][1].includes(Math.abs(scores[0]-scores[1])+"점"));
  assert.equal(c.populationResult(i).index,[300,50,100][i]);
  const {inflow,stored,overflow}=c.rainResult(i);
  assert.deepEqual([inflow,stored,overflow],[[80,80,0],[200,200,0],[400,200,200]][i]);
}
const p=m.newCityPlan(),legacy={...p};
delete legacy.caseRecords;
assert.deepEqual(m.cleanCityPlan(legacy),p);
const entry={step:2,note:"근거를 확인 <가상> & 비교",strategy:1};
for(const invalid of [null,[],{bad:entry},...[{step:3},{strategy:-1},{note:"가".repeat(281)}].map(patch=>({rain:{...entry,...patch}}))]){
  assert.throws(()=>m.cleanCityPlan({...p,caseRecords:invalid}),/비교 탐구/);
}
p.caseRecords={rain:{...entry,note:"  "}};
assert.deepEqual(m.planReportSections(p),m.planReportSections(m.newCityPlan()));
p.caseRecords.rain=entry;
assert.deepEqual(m.cleanCityPlan(JSON.parse(JSON.stringify(p))),p);
const pictures=mode=>b.makePlanReportPages(p,mode).map(page=>page.svg).join("");
assert.doesNotMatch(pictures("lesson"),/data-report-image/);
assert.match(pictures("plan"),/data-report-image="map"/);
for(const svg of [b.makePlanReport(p).svg,...["plan","lesson","reflection"].map(k=>b.makePlanReportPages(p,k).map(page=>page.svg).join(""))]){
  assert.match(svg,/전략 2의 근거/);
  assert.match(svg,/근거를 확인/);
  assert.doesNotMatch(svg,/<가상>/);
}
console.log("PASS: 6 comparisons, calculations, optional records, legacy drafts, invalid inputs, report exports");
