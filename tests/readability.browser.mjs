import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs/promises";
const { chromium,webkit }=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const out=process.env.QA_OUTPUT||"/private/tmp/hanjang-reading";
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
 const issues=[];
 const size=sel=>page.locator(sel).first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
 const check=async (stage,target="",widths=[320,390,820,1280])=>{
   for(const width of widths){
     await page.setViewportSize({width,height:850});
     await page.evaluate(()=>document.fonts.ready);
     const overflow=await page.evaluate(()=>{
       const root=document.documentElement;
       const elems=[root,...document.querySelectorAll('dialog[open],.facility-grid,.facility-cell,.city-view-tabs button,.save-actions>button,.board-layout-toolbar,.case-figure,.wiki-bar')];
       return elems.filter(e=>e.scrollWidth>e.clientWidth+2||e.matches('.facility-cell')&&(!e.clientHeight||e.scrollHeight>e.clientHeight+2)).map(e=>[e.className||e.localName,e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight]);
     });
     if(overflow.length)issues.push([stage,width,overflow.slice(0,3)]);
     if(target&&[390,1280].includes(width)){
       await page.locator(target).first().evaluate(e=>e.scrollIntoView({block:'center'}));
       await page.screenshot({path:out+'/'+stage+width+'.png'});
     }
   }
 };
 await page.goto(process.env.BASE_URL||"http://localhost:3013/");
 await page.getByText("새 활동",{exact:true}).waitFor();
 assert.equal(await size('.lab-intro p'),17);
 await click('큰 글자');
 assert.equal(await size('.lab-intro p'),20);
 await page.reload();await page.getByText("새 활동",{exact:true}).waitFor();
 assert.equal(await size('.lab-intro p'),20);
 await check('large','.city-head',[320,375,390,430,680,720,768,820,940,1041,1280]);
 await click('비교 탐구 모아보기');
 await wiki.locator('.wiki-index button').first().click();
 await check('compareLarge','.case-figure');
 await wiki.locator('.case-study .wiki-links button').first().click();
 await check('articleLarge','.wiki-lead');
 await click("활동으로 돌아가기");
 await click('공원 비교 수업 시작');
 await check('parkLarge','.park-pair');
 await click('나의 기준');await click('이 기준으로 모델 도시 살펴보기 →');
 assert.equal(await field('goodCity').getAttribute("aria-invalid"),"true");
 assert.equal(await field("goodCity").evaluate(e=>getComputedStyle(e).borderTopWidth),"2px");
 assert.match(await page.locator(".field-warning").innerText(),/도시를/);
 await check('warning','.field-warning');
 await field("goodCity").fill('서로 걸어서 만날 수 있는 도시');
 await click("모델 도시");await check('photo');
 await click("도시 선언");await check('introLarge','.declaration-preview');
 await click('도시 설계판');
 await page.locator(".strategy-label select").selectOption("0");
 for(const [i,title] of ['주거','생활시설','대표 공간','공원','일자리'].entries()){
   await click(title);await page.locator('[data-cell="'+i+'"]').click();
 }
 await click('도로망');await page.locator('[data-road="v:0:1"]').click();
 await check('mapLarge','.facility-grid',[320,375,390,500,680,820,1041,1280]);
 await page.locator('[data-road="h:1:0"]').click();
 await click("① 개념·연구 검토");
 await page.locator('#planning-source').selectOption('M');
 await check('researchLarge','.research-source');
 await click('계획 보고서');await check("reportLarge",".plan-document h1");
 await click("브랜드 보드");await check('editLarge','.board-layout-toolbar');
 await click("완성 모습");await click('보드 확대');
 await check('zoomLarge','.board-layout-toolbar');
 assert.ok(await page.locator('.plan-board-image').evaluate(e=>e.scrollWidth>e.clientWidth));
 await click("배치 편집");assert.equal(await page.locator('.plan-board-image').getAttribute("data-zoom"),"false");
 await click("교사 도구");await check('teacherLarge','dialog.teacher');await page.keyboard.press("Escape");
 await click("큰 글자");
 await click("도시 설계판");await click("② 전략·배치");await check("map",".facility-grid");
 await click('나의 기준');assert.equal(await field('goodCity').inputValue(),'서로 걸어서 만날 수 있는 도시');
 await check("writing",'[data-field="goodCity"]');
 assert.deepEqual(errors,[]);
 if(issues.length)console.log(JSON.stringify(issues));
 assert.equal(issues.length,0);
 console.log('PASS: 17px/20px reading, preference, validation, seven stages, wiki, map, zoom and teacher');
}finally{await browser.close();}
