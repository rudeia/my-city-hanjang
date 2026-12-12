import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs/promises";
const { chromium,webkit }=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const out=process.env.QA_OUTPUT||"/private/tmp/hanjang-wiki";
await fs.mkdir(out,{recursive:true});
const browser=process.env.WEBKIT?await webkit.launch({executablePath:process.env.WEBKIT_PATH}):await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});
 const errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 page.setDefaultTimeout(10000);
 const click=name=>page.getByRole("button",{name,exact:true}).click();
 const field=name=>page.locator('[data-field="'+name+'"]');
 const wiki=page.locator("dialog.city-wiki");
 const snap=async name=>{
   await page.evaluate(()=>document.fonts.ready);
   for(const width of [390,320,1280]){
     await page.setViewportSize({width,height:850});
     await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
     const sizes=await page.evaluate(()=>[document.documentElement,document.querySelector(".city-wiki[open]")].filter(Boolean).map(e=>[e.clientWidth,e.scrollWidth]));
     for(const [client,scroll] of sizes)assert.ok(scroll<=client+1,JSON.stringify({name,width,client,scroll}));
     if(width!==320)await page.screenshot({path:out+"/"+name+width+".png"});
   }
   await page.setViewportSize({width:390,height:844});
 };
 await page.goto(process.env.BASE_URL||"http://localhost:3013/");
 await click("공원 비교 수업 시작");
 assert.equal(await page.locator(".comparison-choices input:checked").count(),4);
 await field("firstIdea").fill("살기 좋은 도시는 공원이 가까운 도시다.");
 await click("15분 도시 해설 읽기");
 await click("공원의 면적과 질도 살펴보기");
 assert.match(await wiki.innerText(),/49편/);
 await wiki.locator(".quiz button").first().click();
 assert.match(await wiki.locator(".quiz [role=status]").innerText(),/다시 생각할 점/);
 await wiki.locator(".quiz button").last().click();
 assert.match(await wiki.locator(".quiz [role=status]").innerText(),/정답 해설/);
 await click("전체 목록");
 await snap("index");
 for(const [category,count] of [["확장 주제",8],["도시 이론가",6],["교과 개념",12],["연구 읽기",7]]){
   await click(category+" "+count);
   assert.equal(await wiki.locator(".wiki-index button").count(),count);
   for(let i=0;i<count;i++){
     await wiki.locator(".wiki-index button").nth(i).click();
     assert.ok((await wiki.locator("h2").innerText()).length);
     assert.equal(await wiki.locator("a").count(),1);
     if(category==="교과 개념"){
       assert.equal(await wiki.locator("figure svg").count(),2);
       if(i===0)await snap("concept");
     }
     await click("← 목록");
   }
 }
 await wiki.getByRole("searchbox").fill("브랜딩");
 await wiki.locator(".wiki-index button").filter({hasText:"도시 정체성과 브랜딩"}).first().click();
 await click("이 개념을 비교표에 담기");
 await click("활동으로 돌아가기");
 assert.match(await field("firstIdea").inputValue(),/공원이 가까운/);
 await click("나 동네 공원 면적 두 배");
 assert.match(await page.locator(".lab-result").innerText(),/2㎡/);
 await click("나 동네 그늘·벤치 추가");
 await click("공간 정의");
 assert.match(await page.locator(".lab-result").innerText(),/1㎡/);
 await page.locator(".park-pair").scrollIntoViewIfNeeded();
 await snap("park");
 await field("parkNote").fill("그늘이 생겼지만 한 사람이 쓸 수 있는 면적은 여전히 달랐다.");
 for(const [key,value] of Object.entries({theoryCommon:"공원 이용을 살핀다.",theoryTension:"거리와 면적을 다르게 본다.",theoryPriority:"일하면서도 쉴 수 있어야 한다."}))await field(key).fill(value);
 await click("비교를 바탕으로 나의 기준 정리 →");
 await field("goodCity").fill("집 가까운 공원에 누구나 쉴 그늘이 있는 도시다.");
 await field("goodCityReason").fill("이용자 수가 다르기 때문이다.");
 await field("ideaChange").fill("처음에는 거리를 보았고 면적과 그늘을 더 살피게 됐다.");
 await field("goodCityCriteria").fill("공원 진입로\n그늘의 위치");
 await click("지금 저장");await page.getByText("저장됨",{exact:true}).waitFor();
 await page.reload();
 await page.getByText("저장한 활동을 불러왔습니다.",{exact:true}).waitFor();
 assert.match(await field("ideaChange").inputValue(),/면적과 그늘/);
 const first=page.waitForEvent("download");
 await click("1차시 탐구 PDF 저장");
 await (await first).saveAs(out+"/inquiry.pdf");
 for(const name of ["나의 기준","모델 도시","도시 선언","도시 설계판","브랜드 보드","계획 보고서"]){
  await click(name);await click("이론 위키");await wiki.waitFor();
  await page.keyboard.press("Escape");await wiki.waitFor({state:"hidden"});
  assert.equal(await page.locator('.city-view-tabs button[aria-current="step"]').getAttribute("aria-label"),name);
 }
 const report=await page.locator(".plan-document").innerText();
 for(const phrase of ["공원이 가까운","그늘이 생겼지만","쉴 그늘","면적과 그늘"])assert.ok(report.includes(phrase));
 for(const [button,file] of [["구상도와 성찰 기록 PDF 저장","lesson.pdf"],["활동 파일 저장","lesson.json"]]){
   const dl=page.waitForEvent("download");await click(button);await (await dl).saveAs(out+"/"+file);
 }
 const p=JSON.parse(await fs.readFile(out+"/lesson.json","utf8")).planning;
 assert.equal(p.parkLens,1);assert.equal(p.parkOption,2);
 assert.deepEqual(p.theorySources,["M","P"]);assert.ok(p.parkLesson && p.theoryConcepts.includes("branding"));
 await click("이론 비교");await click("자유 탐구로 전환");await click("공원 비교 수업 시작");
 assert.match(await field("parkNote").inputValue(),/그늘이 생겼지만/);
 assert.deepEqual(errors,[]);
 console.log("PASS: 33 wiki articles, quiz feedback, park lesson, return across 7 stages, persistence, exports, 320/390/1280px");
}finally{await browser.close();}
