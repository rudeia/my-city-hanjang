import assert from "node:assert/strict";
import {loadModule} from "./load-module.mjs";
const m=await loadModule("src/model.ts"),t=await loadModule("src/theory.ts"),b=await loadModule("src/board.ts"),l=await loadModule("src/learning.ts");
assert.deepEqual(Object.keys(t.lessons).sort(),Object.keys(m.planningConcepts).sort());
assert.deepEqual(Object.keys(t.studies).sort(),Object.keys(m.planningSources).sort());
assert.deepEqual([t.topics.length,t.thinkers.length],[8,6]);
for(const g of Object.values(t.lessons)){
  assert.ok(l.cityCases[g.exampleId] && t.studies[g.paper] && t.lessons[g.pair]);
}
for(const g of [...Object.values(t.lessons),...Object.values(t.studies)]){
  const [q,a,z,correct,explanation]=g.quiz;
  assert.ok(q && a && z && a!==z && [0,1].includes(correct) && explanation);
}
for(const item of [...t.topics,...t.thinkers]){
  assert.ok(t.lessons[item.link] && new URL(item.url).protocol==="https:");
}
const old=m.newCityPlan();
for(const key of ["firstIdea","ideaChange","parkNote","parkLesson","parkLens","parkOption"])delete old[key];
assert.deepEqual(m.cleanCityPlan(old),m.newCityPlan());
assert.throws(()=>m.cleanCityPlan({...old,parkLesson:"on"}));
assert.throws(()=>m.cleanCityPlan({...old,parkNote:"나".repeat(301)}));
const p=m.startParkLesson({...m.newCityPlan(),theoryConcepts:["place","access"],theorySources:["A","P"],goodCity:"나중의 도시 기준"});
assert.deepEqual(p.theoryConcepts,["access","justice","place"]);
assert.deepEqual(p.theorySources,["M","P","A"]);
assert.deepEqual(m.startParkLesson(p),p);
assert.ok(!m.parkReady(p));
Object.assign(p,{firstIdea:"처음에는 가까운 공원",parkNote:"면적을 늘려도 그늘이 부족했다",ideaChange:"그늘이 있는지도 확인한다"});
assert.ok(m.parkReady(p));
assert.ok(!m.parkReady({...p,theorySources:["M"]}));
assert.deepEqual(m.cleanCityPlan(JSON.parse(JSON.stringify(p))),p);
for(const svg of [b.makePlanReport(p).svg,...["plan","reflection","lesson"].map(mode=>b.makePlanReportPages(p,mode).map(page=>page.svg).join(""))]){
  for(const key of ["firstIdea","parkNote","goodCity","ideaChange"])assert.ok(svg.includes(p[key]),key);
}
console.log("PASS: wiki coverage, article connections, lesson opt-in, legacy fields, before/after in PNG/SVG/A4 and reflection");

assert.throws(()=>m.cleanCityPlan({...p,parkOption:3}));
assert.throws(()=>m.cleanCityPlan({...p,parkLens:-1}));
const lesson=b.makePlanReportPages({...p,referenceImage:"hidden"},"lesson").map(page=>page.svg).join("");
assert.doesNotMatch(lesson,/data-report-image|도시 이름 미작성/);
assert.match(lesson,/1차시 이론 탐구/);
