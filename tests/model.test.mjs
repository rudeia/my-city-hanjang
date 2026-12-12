import assert from "node:assert/strict";
import { loadModule } from "./load-module.mjs";
const m = await loadModule("src/model.ts"),
  b = await loadModule("src/board.ts");
let p = m.newCityPlan();
assert.equal(p.city, "");
assert.equal(p.view,"theory");
assert.equal(p.goodCity,"");
assert.equal(p.section, "plans");
assert.equal(m.cleanCityPlan({...p,section:"plans"}).section,"plans");
assert.equal(m.cleanCityPlan({...p,section:"research"}).section,"research");
assert.equal(p.cells.length, 20);
assert.equal(p.roads.length, 0);
assert.equal(p.plans.length, 3);
assert.equal(m.planChecks(p).filter((x) => x.done).length, 0);
assert.deepEqual(m.cleanCityPlan(p), p);
assert.equal(m.roadEdges.length, 49);
assert.equal(new Set(m.roadEdges.map((e) => e.id)).size, 49);
assert.match(m.placementStatus(p), /시설을 한 곳/);
p.cells[7] = { type: "home", strategy: null };
assert.match(m.placementStatus(p), /전략 번호/);
p.cells[7] = { type: "home", strategy: 0 };
assert.match(m.placementStatus(p), /이유/);
const cells = structuredClone(p.cells);
for (const edge of m.roadEdges) p = m.setRoad(p, edge.id, true);
assert.deepEqual(p.cells, cells);
assert.equal(p.roads.length, 49);
assert.ok(m.junctionUsed(new Set(p.roads), 0, 0));
assert.ok(m.junctionUsed(new Set(p.roads), 4, 5));
assert.deepEqual(m.cleanCityPlan(JSON.parse(JSON.stringify(p))), p);
for (const edge of m.roadEdges) p = m.setRoad(p, edge.id, false);
assert.equal(p.roads.length, 0);
assert.deepEqual(p.cells, cells);
assert.equal(m.junctionUsed(new Set(p.roads), 0, 0), false);
for (const id of ["h:5:0", "h:0:5", "v:4:0", "v:0:6", "road:0", "__proto__"])
  assert.throws(() => m.setRoad(p, id, true));
assert.throws(() =>
  m.cleanCityPlan({
    ...p,
    cells: p.cells.map((c, i) => (i === 0 ? { type: "road", strategy: null } : c)),
  }),
);
assert.throws(() => m.cleanCityPlan({ ...p, roads: ["h:0:0", "h:0:0"] }));
assert.throws(() =>
  m.cleanCityPlan({
    ...p,
    plans: p.plans.map((s, i) => (i === 0 ? { ...s, concept: "toString" } : s)),
  }),
);
assert.throws(() => m.cleanCityPlan({ ...p, city: "가".repeat(61) }));
p = {
  ...p,
  city: "연결시",
  modelCity: "참고 도시",
  modelReason: "배치를 살핀다.",
  modelLearn: "시설 관계를 배운다.",
  modelAdapt: "주민 조건에 맞게 바꾼다.",
  audience: "주민",
  problem: "멀리 돌아가는 불편",
  promise: "가까운 일상",
  values: "형평성",
  tradeoff: "운영 비용을 고려한다.",
  check: "지도와 운영 자료로 확인한다.",
  theoryCommon:"이용 조건을 고려한다.",
  theoryTension:"집중과 분산의 부담을 비교한다.",
  theoryPriority:"취약한 주민을 먼저 고려한다.",
  goodCity:"누구나 필요한 시설을 이용할 수 있는 도시",
  goodCityReason:"접근성을 기준으로 생각한다.",
  goodCityCriteria:"시설의 위치, 연결 경로",
  slogan: "함께 누리는 일상",
  mark: "연결",
  keywords: "함께,일상,연결",
  meaning: "주민의 연결을 표현한다.",
  plans: p.plans.map((s, i) => ({
    ...s,
    action: `전략 ${i + 1}`,
    place: "주거와 생활시설을 연결한다.",
    reason: "주민의 생활을 고려한다.",
    concept: "access",
    source: i === 0 ? "M" : "",
    learning: i === 0 ? "근접성을 위치 계획에 적용한다." : "",
    limit: i === 0 ? "보행시간을 직접 판정하지 않는다." : "",
  })),
};
p = m.setRoad(p, "h:1:2", true);
p = m.setRoad(p, "v:1:2", true);
assert.match(m.placementStatus(p), /배치가 전략에서 밝힌 이유/);
assert.equal(m.planChecks(p).find(x=>x.name === "공간 구상도").done,false);
p.placementReview = "주거에서 생활시설까지 길이 이어지지만 실제 걸리는 시간은 확인할 수 없다.";
assert.equal(m.placementStatus(p), "");
assert.deepEqual(m.planChecks(p).filter(x=>!x.done).map(x=>x.name),
  ["이론 비교","나의 좋은 도시 기준","도시 선언","기준과 시설 연결","의견과 수정"]);
assert.equal(m.cleanCityPlan(JSON.parse(JSON.stringify(p))).placementReview, p.placementReview);
assert.ok(m.cityDeclaration(p).includes("도시 선언 자동 초안 · 연결시"));
const report = m.planReportSections(p);
assert.ok(report.flatMap((s) => s.paragraphs).includes(p.plans[0].reason));
const map = b.cityMapSVG(p);
assert.ok(map.includes('data-road="h:1:2" data-present="true"'));
assert.ok(map.includes('data-cell="7" data-type="home"'));
const output = b.makePlanBoard(p);
assert.ok(output.svg.includes(p.slogan));
assert.ok(output.svg.includes(p.plans[0].place));
assert.ok(output.svg.includes("10.3390/smartcities4010006"));
const reportImage = b.makePlanReport(p);
for (const value of [p.city, p.plans[0].reason, p.plans[0].learning, p.plans[0].limit, p.placementReview, "10.3390/smartcities4010006"])
  assert.ok(reportImage.svg.includes(value));
assert.ok(reportImage.svg.includes('data-road="h:1:2" data-present="true"'));
const hostileReport = b.makePlanReport({ ...p, city: "<script>bad</script>" });
assert.ok(!hostileReport.svg.includes("<script>"));
assert.ok(hostileReport.svg.includes("&lt;script&gt;"));
const hostile = b.makePlanBoard({ ...p, city: "<script>bad</script>", meaning: '&< >"' });
assert.ok(!hostile.svg.includes("<script>"));
assert.ok(hostile.svg.includes("&lt;script&gt;"));
const maximum = structuredClone(p);
for (const key of Object.keys(m.planFields)) maximum[key] = "한".repeat(m.planFields[key].max);
for (const plan of maximum.plans)
  for (const key of Object.keys(m.strategyFields))
    plan[key] = "한".repeat(m.strategyFields[key].max);
const maxDoc = b.makePlanBoard(maximum);
assert.ok(maxDoc.height < 16000);
const maxReport = b.makePlanReport(maximum);
assert.ok(maxReport.height < 24000);
for (const match of maxReport.svg.matchAll(/<text[^>]* y="([\d.]+)"/g))
  assert.ok(Number(match[1]) < maxReport.height);
for (const match of maxDoc.svg.matchAll(/<text[^>]* y="([\d.]+)"/g))
  assert.ok(Number(match[1]) < maxDoc.height);
console.log(
  "PASS: blank plan, 49 independent roads, facility preservation, schema validation, shared report/board, XML escaping and maximum text bounds",
);

assert.throws(() =>
  m.cleanCityPlan({ ...m.newCityPlan(), referenceImage: "data:image/svg+xml,<svg/>" }),
);
const legacyFile = m.newCityPlan();
delete legacyFile.referenceImage;
delete legacyFile.modelCity;
assert.equal(m.cleanCityPlan(legacyFile).referenceImage, "");
assert.equal(m.cleanCityPlan(legacyFile).modelCity, "");

const oldPlan=m.newCityPlan();for(const key of ["goodCity","goodCityReason","goodCityCriteria","theoryConcept","theorySource"])delete oldPlan[key];assert.equal(m.cleanCityPlan(oldPlan).goodCity,"");
assert.ok(b.makePlanBoard(p).svg.includes(p.goodCity));
assert.ok(b.makePlanReport(p).svg.includes(p.goodCity));

const singleLegacy={...m.newCityPlan(),theoryConcept:"access",theorySource:"M"};delete singleLegacy.theoryConcepts;delete singleLegacy.theorySources;
assert.deepEqual(m.cleanCityPlan(singleLegacy).theoryConcepts,["access"]);assert.deepEqual(m.cleanCityPlan(singleLegacy).theorySources,["M"]);
const multi={...m.newCityPlan(),theoryConcepts:["access","justice","universal"],theorySources:["M","A"],theoryCommon:"이용 기회",theoryTension:"집중과 분산",theoryPriority:"취약한 주민의 이용 조건"};
assert.deepEqual(m.cleanCityPlan(JSON.parse(JSON.stringify(multi))),multi);
assert.deepEqual(m.selectedSources(multi),["M","A"]);
assert.deepEqual(m.cleanCityPlan({...singleLegacy,theoryConcepts:[],theorySources:[]}).theoryConcepts,[]);
assert.throws(()=>m.cleanCityPlan({...multi,theoryConcepts:["access","access"]}));assert.throws(()=>m.cleanCityPlan({...multi,theorySources:["wrong"]}));
for(const t of ["이용 기회","집중과 분산","취약한 주민의 이용 조건"])assert.ok(b.makePlanReport(multi).svg.includes(t));

assert.throws(()=>m.cleanCityPlan({...multi,theoryConcepts:null}));

const addedStudies={...m.newCityPlan(),theorySources:["E","W","P"]};assert.deepEqual(m.cleanCityPlan(addedStudies).theorySources,["E","W","P"]);assert.deepEqual(m.selectedSources(addedStudies),["E","W","P"]);for(const id of addedStudies.theorySources)assert.ok(b.makePlanReport(addedStudies).svg.includes(m.planningSources[id].doi));

assert.equal(m.planChecks({...p,theoryCommon:""})[0].done,false);

// Layout offsets round-trip while leaving the report's source content unchanged.
const layoutBase=b.makePlanBoard(p),layoutPlan={...p,boardLayout:{map:{x:640,y:240},'strategy-0':{x:-680,y:500}}};
assert.deepEqual(m.cleanCityPlan(layoutPlan).boardLayout,layoutPlan.boardLayout);
const layoutDoc=b.makePlanBoard(layoutPlan);
assert.ok(layoutDoc.svg.includes('data-board-block="map" transform="translate(640 240)"'));
assert.deepEqual(m.planReportSections(layoutPlan),m.planReportSections(p));
assert.equal(layoutDoc.blocks.find(x=>x.id==='map').x,layoutBase.blocks.find(x=>x.id==='map').x+640);
for(const block of layoutDoc.blocks){assert.ok(block.x>=16);assert.ok(block.x+block.width<=layoutDoc.width-15);assert.ok(block.y+block.height<=layoutDoc.height);}
assert.ok(!layoutDoc.svg.includes('board-layout-handle'));
const deepMove=b.makePlanBoard({...p,boardLayout:{map:{x:0,y:9000}}});assert.ok(deepMove.height>layoutBase.height);
const noOldLayout={...m.newCityPlan()};delete noOldLayout.boardLayout;assert.deepEqual(m.cleanCityPlan(noOldLayout).boardLayout,{});
for(const boardLayout of [null,{unknown:{x:0,y:0}},{map:{x:Infinity,y:0}},{map:{x:0,y:10001}}])assert.throws(()=>m.cleanCityPlan({...m.newCityPlan(),boardLayout}));
console.log('PASS: board layout serialization, legacy defaults, bounds, report independence and exported transforms');

const scaledPlan={...p,boardLayout:{map:{x:240,y:120,scale:.65}}};
assert.deepEqual(m.cleanCityPlan(scaledPlan).boardLayout,scaledPlan.boardLayout);
const scaledDoc=b.makePlanBoard(scaledPlan),scaledMap=scaledDoc.blocks.find(x=>x.id==='map'),originalMap=layoutBase.blocks.find(x=>x.id==='map');
assert.equal(scaledMap.width,originalMap.width*.65);assert.equal(scaledMap.height,originalMap.height*.65);assert.ok(scaledDoc.svg.includes('scale(0.65)'));
for(const scale of [0,2.01,NaN])assert.throws(()=>m.cleanCityPlan({...p,boardLayout:{map:{x:0,y:0,scale}}}));
console.log('PASS: per-element proportional scale and invalid size rejection');

const separated=m.cleanCityPlan({...p,view:"criteria",declaration:"우리 도시는 모든 주민이 필요한 생활시설에 걸어서 닿도록 계획한다."});
assert.equal(separated.view,"criteria");
assert.equal(m.cityDeclaration(separated),separated.declaration);
assert.ok(m.planReportSections(separated).some(s=>s.paragraphs.includes(separated.declaration)));
assert.ok(b.makePlanBoard(separated).svg.includes(separated.declaration));
assert.equal(m.cleanCityPlan(JSON.parse(JSON.stringify(separated))).declaration,separated.declaration);
const legacyDeclaration={...p}; delete legacyDeclaration.declaration;
assert.equal(m.cleanCityPlan(legacyDeclaration).declaration,"");
assert.equal(m.cityDeclaration(m.cleanCityPlan(legacyDeclaration)),m.cityDeclaration({...p,declaration:""}));
console.log("PASS: separate criteria page, declaration round-trip, legacy fallback and report/board linkage");

const stickerPlan=m.cleanCityPlan({...p,boardStickers:[{id:"sticker-test",kind:"arrow",color:"blue",rotation:90}],boardLayout:{"sticker-test":{x:300,y:700,scale:1.5}}});
assert.deepEqual(m.cleanCityPlan(JSON.parse(JSON.stringify(stickerPlan))),stickerPlan);
const stickerBoard=b.makePlanBoard(stickerPlan),stickerBlock=stickerBoard.blocks.find(v=>v.id==="sticker-test");
assert.equal(stickerBlock.scale,1.5);assert.equal(stickerBlock.x,420);assert.equal(stickerBlock.y,1020);
assert.ok(stickerBoard.svg.includes('rotate(90 60 60)'));assert.ok(stickerBoard.svg.includes('#527ba0'));
assert.deepEqual(m.planReportSections(stickerPlan),m.planReportSections(p));
const oldStickers={...p};delete oldStickers.boardStickers;assert.deepEqual(m.cleanCityPlan(oldStickers).boardStickers,[]);
for(const update of [{kind:"<script>"},{color:"url(https://example.com)"},{rotation:NaN},{rotation:45},{id:"sticker-<bad>"}])assert.throws(()=>m.cleanCityPlan({...p,boardStickers:[{...stickerPlan.boardStickers[0],...update}]}));
assert.throws(()=>m.cleanCityPlan({...p,boardStickers:[...stickerPlan.boardStickers,...stickerPlan.boardStickers]}));
assert.throws(()=>m.cleanCityPlan({...p,boardStickers:[],boardLayout:{"sticker-test":{x:0,y:0}}}));
assert.throws(()=>m.cleanCityPlan({...p,boardStickers:Array.from({length:41},(_,i)=>({...stickerPlan.boardStickers[0],id:`sticker-${i}`}))}));
console.log("PASS: sticker portable state, SVG placement/color/rotation, legacy default and invalid/duplicate/orphan/limit rejection");

for(const draft of [m.newCityPlan(),p,maximum]){
 const pages=b.makePlanReportPages(draft),full=b.makePlanReport(draft);
 const textRows=svg=>[...svg.matchAll(/<text\b[^>]*>(.*?)<\/text>/gs)].map(v=>v[1]);
 assert.deepEqual(pages.flatMap(page=>textRows(page.svg).filter(t=>!/^\d+ \/ \d+$/.test(t))),textRows(full.svg));
 for(const page of pages){
  assert.equal(page.width,1600);assert.ok(Math.abs(page.height/page.width-297/210)<1e-9);
  for(const row of page.svg.matchAll(/<text\b[^>]*y="([\d.]+)"[^>]*>/g))assert.ok(Number(row[1])>=100&&Number(row[1])<=page.height-40);
  const map=page.svg.match(/data-report-image="map"><g transform="translate\(100 ([\d.]+)\)/);
  if(map)assert.ok(Number(map[1])+900*408/504<=page.height-100);
  const photo=page.svg.match(/data-report-image="reference"[^>]*y="([\d.]+)"/);
  if(photo)assert.ok(Number(photo[1])+440<=page.height-100);
 }
 assert.equal(pages.filter(page=>page.svg.includes('data-report-image="map"')).length,1);
}
assert.ok(b.makePlanReportPages(maximum).length>1);
console.log('PASS: A4 pagination preserves all text rows, page margins, and complete maps/photos');
const examples=await loadModule('src/examples.ts');
for(const key of ['keywords','mark','meaning','declaration']){
 assert.ok(examples.fieldExamples[key]?.text);
 assert.ok(!examples.fieldExamples[key].text.includes('note:'));
 assert.ok(!examples.fieldExamples[key].text.includes('\\n'));
}
console.log('PASS: brand and declaration examples remain separate readable text fields');

// The teacher's text-only view needs the photo credit. Illustrated reports print it with the photo.
const detached={...p,city:"한강1",declaration:"",referenceImage:"data:image/jpeg;base64,YWJj",referenceSource:"자료제공자XYZ",
  plans:p.plans.map(s=>({...s,source:"",learning:"미연결연구메모",limit:"미연결한계"}))};
const retained=m.cleanCityPlan(JSON.parse(JSON.stringify(detached)));
assert.equal(retained.plans[0].learning,"미연결연구메모");
assert.equal(retained.plans[0].limit,"미연결한계");
for(const output of [
  m.planReportSections(retained).flatMap(s=>s.paragraphs).join("\n"),
  b.makePlanReport(retained).svg,
  b.makePlanReportPages(retained).map(page=>page.svg).join(""),
  b.makePlanBoard(retained).svg
]){
  assert.match(output,/도시 선언 자동 초안 · 한강1/);
  assert.doesNotMatch(output,/한강1는|미연결연구메모|미연결한계/);
  assert.equal(output.split("자료제공자XYZ").length,2);
}
assert.doesNotMatch(b.makePlanBoard(separated).svg,/도시 선언 자동 초안/);
console.log("PASS: labelled auto draft, retained unlinked notes, single credit in teacher and illustrated reports");
