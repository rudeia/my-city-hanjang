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
 const choose=name=>wiki.getByRole("button",{name,exact:true}).click();
 const snap=async name=>{
   await page.evaluate(()=>document.fonts.ready);
   for(const width of [390,320,1280]){
     await page.setViewportSize({width,height:850});
     await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
     const bounds=await wiki.evaluate(e=>{
       const f=e.querySelector(".case-figure");
       if(f)e.scrollTop+=f.getBoundingClientRect().top-e.getBoundingClientRect().top-e.querySelector(".wiki-bar").offsetHeight-10;
       return [document.documentElement,e,...e.querySelectorAll(".case-figure,.case-switch")].map(n=>[n.clientWidth,n.scrollWidth]);
     });
     for(const [client,scroll] of bounds)assert.ok(scroll<=client+1,JSON.stringify({width,name,client,scroll}));
     if(width!==320)await page.screenshot({path:out+"/"+name+width+".png"});
   }
   await page.setViewportSize({width:390,height:844});
 };
 await page.goto(process.env.BASE_URL||"http://localhost:3013/");
 await page.locator(".park-lab > details > summary").click();
 await field("firstIdea").fill("공원을 많이 만들면 모두가 살기 좋아진다고 생각했다.");
 await click("비교 탐구 모아보기");
 const entries=wiki.locator(".wiki-index button");
 assert.equal(await entries.count(),6);
 await snap("index");
 const notes=["","","","","샘동의 상가 월세 상승률은 들동보다 10%포인트 높다. 공원이 원인인지 알아보려면 떠난 상인에게 계약 조건이 어떻게 바뀌었는지 묻겠다.","비가 50mm 오면 광장에 담지 못하는 물이 200㎥다. 학교와 시장으로 가는 길에 물이 흐르는지 살피고 우회로를 정하겠다."];
 for(const [i,id] of ["weights","structure","flows","image","green","rain"].entries()){
   await entries.nth(i).click();
   const switches=wiki.locator(".case-switch button");
   assert.equal(await switches.count(),3);
   const labels=new Set();
   for(const step of [0,1,2]){
     await switches.nth(step).click();
     assert.equal(await switches.nth(step).getAttribute("aria-pressed"),"true");
     const inquiry=await wiki.locator(".case-figure h4").innerText();
     assert.match(inquiry,/\?$/);
     labels.add(inquiry);
     const solution=wiki.locator(".case-solution p").first();
     assert.ok(!await solution.isVisible(),id+" solution starts closed");
     if(i===0&&step===0)assert.match(inquiry,/종합 점수가 언덕동보다 13점 높은 이유는 무엇일까/);
     if(step===2||id==="structure"||i===0)await snap(id+step);
     await wiki.locator(".case-solution summary").click();
     assert.ok(await solution.isVisible());
     if(i===0&&step===0){
       assert.match(await solution.innerText(),/24점/);
       await snap("weights-open");
     }
   }
   assert.equal(labels.size,3);
   const results=[];
   for(const k of [0,1,2]){
     await wiki.locator(".quiz button").nth(k).click();
     results.push(await wiki.locator(".quiz [role=status]").innerText());
   }
   assert.equal(new Set(results).size,3);
   assert.equal(results.filter(s=>s.startsWith("정답 해설")).length,1);
   if(notes[i]){
     await wiki.locator("#case-note").fill(notes[i]);
     await wiki.locator("#case-strategy").selectOption(String(i-4));
   }
   if(i===4){
     await choose("두 개념을 비교표에 담기");
     await wiki.locator(".case-study .wiki-links button").first().click();
     await wiki.locator(".case-contrast").waitFor();
     await choose("← 이전 글");
     assert.equal(await wiki.locator("#case-note").inputValue(),notes[i]);
   }
   await choose("← 목록");
 }
 assert.equal(await entries.filter({hasText:"기록 있음"}).count(),2);
 await choose("활동으로 돌아가기");
 assert.equal(await page.locator(".comparison-choices input:checked").count(),2);
 for(const i of [3,5]) await page.locator(".comparison-choices").last().locator("input").nth(i).check();
 for(const [key,value] of Object.entries({theoryCommon:"녹지의 혜택을 누리기 어려운 사람이 누구인지 살핀다.",theoryTension:"공간 정의는 혜택과 부담의 분포를, 시민 참여는 결정 과정에서 주민이 가진 권한을 묻는다.",theoryPriority:"새 공원 위치를 정하기 전에 세입자와 상인이 계획을 바꿀 수 있는 자리를 마련한다."}))await field(key).fill(value);
 await click("나의 기준");
 assert.equal(await page.locator(".case-notes p").count(),2);
 await field("goodCity").fill("동네가 좋아진 뒤에도 살던 사람과 일하던 사람이 그곳에 남을 수 있는 도시다.");
 await field("goodCityReason").fill("공원이 가까워져도 월세를 감당하지 못해 떠나면 그 혜택을 누릴 수 없기 때문이다.");
 await field("ideaChange").fill("공원 수를 세는 데서 그치지 않고, 누가 계속 이용할 수 있는지 묻게 됐다.");
 await field("goodCityCriteria").fill("기존 상인의 계약 갱신 여부와 월세 변화\n계획에 반영된 주민 의견\n폭우 때도 안전한 통학로");
 await click("지금 저장");await page.getByText("저장됨",{exact:true}).waitFor();
 await page.reload();
 await page.getByText("저장한 활동을 불러왔습니다.",{exact:true}).waitFor();
 await page.locator(".case-notes button").first().click();
 assert.equal(await wiki.locator("#case-note").inputValue(),notes[4]);
 assert.equal(await wiki.locator("#case-strategy").inputValue(),"0");
 assert.equal(await wiki.locator(".case-switch button").last().getAttribute("aria-pressed"),"true");
 await choose("활동으로 돌아가기");
 const save=async (name,file)=>{
   const dl=page.waitForEvent("download",{timeout:45000});await click(name);await (await dl).saveAs(out+"/"+file);
 };
 await save("1차시 탐구 PDF 저장","comparison.pdf");
 await save("활동 파일 저장","comparison.json");
 const p=JSON.parse(await fs.readFile(out+"/comparison.json","utf8")).planning;
 assert.deepEqual(p.caseRecords.rain,{step:2,note:notes[5],strategy:1});
 await click("도시 설계판");
 for(const i of [0,1,2]){
   await page.locator(".plan-number-tabs button").nth(i).click();
   if(i===2)assert.equal(await page.locator(".case-notes").count(),0);
   else assert.equal(await page.locator(".case-notes p").innerText(),notes[4+i]);
 }
 await click("계획 보고서");
 for(const note of notes.slice(-2))assert.ok((await page.locator(".plan-document").innerText()).includes(note));
 assert.deepEqual(errors,[]);
 console.log("PASS: 18 conditions, quiz feedback, paired concepts, strategy links, reload, report, PDF/JSON, 320/390/1280px");
}finally{await browser.close();}
