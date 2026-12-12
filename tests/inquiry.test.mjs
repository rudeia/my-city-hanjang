import assert from "node:assert/strict";
import fs from "node:fs";
import {loadModule} from "./load-module.mjs";
const m=await loadModule("src/model.ts"), {analyze}=await loadModule("src/analysis.ts"),
  {suggestLayout}=await loadModule("src/templates.ts"), b=await loadModule("src/board.ts"),
  t=await loadModule("src/transfer.ts");
const p=m.newCityPlan();
const old=structuredClone(p);
delete old.path;delete old.baseline;delete old.comparison;delete old.operation;
for(const s of old.plans)delete s.criterion;
assert.deepEqual(m.cleanCityPlan(old),p);
assert.throws(()=>m.cleanCityPlan({...p,path:"extra"}));
assert.throws(()=>m.cleanCityPlan({...p,baseline:{cells:p.cells,roads:["bad"]}}));
Object.assign(p,{theoryCommon:"공통",theoryTension:"차이",theoryPriority:"중요",
  goodCityCriteria:"돌봄 시설\n가까운 공원\n가까운 공원",city:"봄시",audience:"주민",problem:"우회",promise:"짧은 길"});
const check=name=>m.planChecks(p).find(c=>c.name===name);
assert.equal(check("도시 선언").done,false);
assert.equal(check("이론 비교").done,false);
assert.equal(check("연구 근거와 한계").optional,true);
p.path="advanced";
assert.equal(check("연구 근거와 한계").optional,false);
p.theoryConcepts=["justice","access"];p.declaration="주민이 함께 걷는 봄시";
assert.equal(check("이론 비교").done,true);
assert.equal(check("도시 선언").done,true);
assert.equal(m.criteria(p).length,2);
p.cells[0]={type:"home",strategy:0};
p.cells[1]={type:"service",strategy:1};
p.cells[3]={type:"home",strategy:0};
p.cells[4]={type:"park",strategy:2};
p.roads=["v:0:1","v:0:4"];
for(const s of p.plans)s.criterion="가까운 공원";
assert.ok(check("기준과 시설 연결").done);
p.plans[0].criterion="삭제된 기준";
assert.equal(check("기준과 시설 연결").done,false);
assert.equal(analyze(p).groups,2);
assert.deepEqual(analyze(p).access("service").rows.map(x=>x.steps),[1,Infinity]);
assert.deepEqual(analyze(p).access("park").rows.map(x=>x.steps),[Infinity,1]);
p.baseline=structuredClone({cells:p.cells,roads:p.roads});
p.roads.push("h:1:1","h:1:2","h:1:3");
assert.equal(analyze(p).groups,1);
assert.deepEqual(analyze(p).access("service").rows.map(x=>x.steps),[1,3]);
assert.equal(analyze(p).access("service").gap,2);
assert.match(m.changes(p),/추가한 도로 3구간/);
assert.equal(m.cleanCityPlan(p).baseline.roads.length,2);
assert.ok(m.planReportSections(p)[3].paragraphs.some(x=>x.includes("B1 생활시설")));
p.cells[14]={type:"work",strategy:null};
assert.deepEqual(analyze(p).isolated,["E3 일자리"]);
assert.equal(analyze(p).access("work").gap,null);
p.mark="봄";p.modelCity="파리";p.modelLearn="분산";p.meaning="햇빛";p.tradeoff="관리";p.goodCity="산책";p.check="연결 확인";
for(const mode of ["map","inquiry","brand"]){
 const layout=suggestLayout(b.makePlanBoard(p).blocks,mode);
 const blocks=b.makePlanBoard(m.cleanCityPlan({...p,boardLayout:layout})).blocks;
 for(const [i,a] of blocks.entries())for(const z of blocks.slice(i+1)){
   assert.ok(a.x+a.width<=z.x||z.x+z.width<=a.x||a.y+a.height<=z.y||z.y+z.height<=a.y,mode+" "+a.id+" "+z.id);
 }
}
const reflection=b.makePlanReportPages(p,true).map(page=>page.svg).join("");
assert.match(reflection,/수정 전/);
assert.match(reflection,/현재 구상도/);
assert.match(reflection,/추가한 도로 3구간/);
assert.doesNotMatch(reflection,/참고한 모델 도시/);
const template=fs.readFileSync("src/starter.json","utf8");
const copy=JSON.parse(t.designCopy(template,p.city,t.proposal(p)));
assert.equal(copy.city_identity.name,p.city);
assert.equal(copy.city_plan.concept,copy.city_theme);
assert.deepEqual(copy.cells,JSON.parse(template).cells);
assert.throws(()=>t.designCopy(template,"이름","가".repeat(241)));
assert.throws(()=>t.operationSummary(template));
assert.throws(()=>t.designCopy(JSON.stringify({...copy,city_plan:{status:"done"}}),"새","설명"));
const operated={version:36,cells:[{x:0,z:0,kind:"home",residents:9}],population_unit_version:1,size:64,month:2,cash:30,history:[]};
assert.match(t.operationSummary(JSON.stringify(operated)),/인구 9명/);
assert.doesNotMatch(t.operationSummary(JSON.stringify({...operated,population_unit_version:undefined})),/인구/);
assert.throws(()=>t.operationSummary(JSON.stringify({...operated,cells:[...operated.cells,...operated.cells]})));
assert.match(t.csv([["=1+1","a,b"]]),/"'=1\+1","a,b"/);
console.log("PASS: old drafts, criteria, shortest road paths and disconnections, revision, presets, game transfer, CSV");
