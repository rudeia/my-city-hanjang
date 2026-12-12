const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE);
const path=require('node:path'),fs=require('node:fs'),assert=require("node:assert/strict");
const old=process.argv.includes('before'),engine=process.argv.includes('webkit')?'webkit':'chrome';
const root=path.resolve(old?'../검증/before':'dist');
const out=path.resolve('../검증/'+(old?'before':'after')+'-'+engine);
fs.mkdirSync(out,{recursive:true});
const origin='http://127.0.0.1:34871';
const mimetypes={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png'};
const val={old:"합성-강변시",new:"합성-파랑시",next:"합성-새도시",secret:"합성-도보통학학생",oldSecret:"합성-강변주민"};
const logs=[],external=[];
const log=(...args)=>{logs.push(args);console.log(...args);fs.writeFileSync(out+'/result.json',JSON.stringify(logs,null,2))};
const button=(p,n)=>p.getByRole('button',{name:n,exact:true});
const city=p=>p.locator('[data-field="city"]'),aud=p=>p.locator('[data-field="audience"]');
const state=async p=>[await city(p).inputValue(),await aud(p).inputValue()];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function settle(p){await sleep(1350);await p.getByText('저장됨',{exact:true}).waitFor()}
async function start(p){
 await p.goto(origin+'/');await button(p,'도시 선언').waitFor();
 await p.locator('.city-view-tabs button:enabled').first().waitFor()
}
async function enter(p){await button(p,'도시 선언').click();await city(p).waitFor()}
async function shot(p,name){await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:out+'/'+name+'.png',fullPage:true})}
async function back(p){await p.reload();await p.getByText('저장한 활동을 불러왔습니다.',{exact:true}).waitFor();if(!await city(p).count())await enter(p)}
async function file(p){let pending=p.waitForEvent('download');await button(p,'활동 파일 저장').click();const d=await pending;return fs.readFileSync(await d.path())}
async function open(p,buffer){
 await p.locator('input[accept=".json,application/json"]').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer});
 await button(p,'파일 내용 불러오기').click();await p.locator('.activity-import').waitFor({state:'hidden'});await city(p).waitFor()
}
async function blank(p){assert.doesNotMatch(await p.locator('body').innerText(),/합성-/);await enter(p);assert.deepEqual(await state(p),['',''])}
(async()=>{
const browser=engine==='webkit'?await webkit.launch({executablePath:process.env.WEBKIT_PATH}):await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
for(const mobile of [false,true]){
 const mode=mobile?'mobile':'pc';
 const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile,serviceWorkers:'block',acceptDownloads:true});
 // No server, DNS or remote requests. Serve the exact build in memory.
 await ctx.route('**/*',async r=>{
   const u=new URL(r.request().url());if(u.origin!==origin){external.push(u.origin);return r.abort()}
   let name=u.pathname==='/'?'index.html':u.pathname.slice(1);
   const f=path.resolve(root,name);
   if(!f.startsWith(root+'/')||!fs.existsSync(f))return r.fulfill({status:404,body:''});
   return r.fulfill({body:fs.readFileSync(f),contentType:mimetypes[path.extname(f)]||'application/octet-stream'})
 });
 ctx.setDefaultTimeout(5500);
 // Detect unintended access without opening any real browser profile.
 if(!old)await ctx.addInitScript(()=>{
  const events=[];
  window.__legacyCalls=events;
  for(const name of ['getItem','setItem','removeItem','clear']){
    const f=Storage.prototype[name];
    Storage.prototype[name]=function(...args){
      if(name==='clear'||args[0]==='my-city-hanjang:activity:v1')events.push(name);
      return f.apply(this,args)
    }
  }
 });
 const errs=[];ctx.on('page',p=>p.on('pageerror',e=>errs.push(e.message)));
 const a=await ctx.newPage();await start(a);await enter(a);
 await city(a).fill(val.old);await aud(a).fill(val.oldSecret);await settle(a);const original=await file(a);
 const b=await ctx.newPage();await start(b);
 if(old)assert.deepEqual(await state(b),[val.old,val.oldSecret]);
 else{await blank(b);await open(b,original)}
 await city(a).fill(val.new);await aud(a).fill(val.secret);await settle(a);
 await back(a);assert.deepEqual(await state(a),[val.new,val.secret]);await shot(a,mode+'-latest');
 await button(b,'나의 기준').click();await settle(b);
 await back(a);const survived=await state(a);
 log(mode,'A after stale B navigation and reload',survived);await shot(a,mode+'-race');
 assert.deepEqual(survived,old?[val.old,val.oldSecret]:[val.new,val.secret]);
 await settle(a);
 if(!old){
  // The second tab can still open an older file and explicitly save without moving A back.
  await open(b,original);await city(b).fill('합성-B수정');await button(b,'지금 저장').click();await settle(b);
  await back(a);assert.deepEqual(await state(a),[val.new,val.secret]);
  await back(b);assert.deepEqual(await state(b),['합성-B수정',val.oldSecret]);
  const popup=ctx.waitForEvent('page');
  await a.evaluate(()=>{window.open(location.href,'_blank')});
  const pop=await popup;await button(pop,'도시 선언').waitFor();await blank(pop);await pop.close();
  await back(a);assert.deepEqual(await state(a),[val.new,val.secret]);
  for(const tab of [a,b])assert.deepEqual(await tab.evaluate(()=>window.__legacyCalls),[]);
  log(mode,'manual save, stale import, opener copy, independent reload','PASS');
 }
 await a.close();await b.close();
 const c=await ctx.newPage();await start(c);await shot(c,mode+'-reentry');
 const exposed=await city(c).count()?await state(c):null;
 log(mode,'same profile after both tabs closed',exposed);
 if(old)assert.deepEqual(exposed,[val.old,val.oldSecret]);
 else{
  assert.equal(exposed,null);await blank(c);
  await city(c).fill(val.next);await aud(c).fill('합성-새주민');await settle(c);
  await button(c,'활동 종료').click();await button(c,'취소').click();
  assert.deepEqual(await state(c),[val.next,'합성-새주민']);
  await button(c,'활동 종료').click();
  await c.screenshot({path:out+'/'+mode+'-exit.png'});
  const dl=c.waitForEvent("download");await button(c,'활동 파일 받기').click();const backup=fs.readFileSync(await (await dl).path());
  assert.equal(JSON.parse(backup).planning.city,val.next);
  await button(c,'종료하고 새로 시작').click();await c.getByText('새 활동',{exact:true}).waitFor();
  await blank(c);
  await open(c,backup);assert.deepEqual(await state(c),[val.next,'합성-새주민']);
  await city(c).fill("합성-저장 대기");
  await button(c,'활동 종료').click();await button(c,'종료하고 새로 시작').click();
  await c.getByText('새 활동',{exact:true}).waitFor();await sleep(1400);await c.reload();
  await c.getByText('새 활동',{exact:true}).waitFor();await blank(c);
  await city(c).fill("합성-다시 방문");await settle(c);
  await c.goto(origin+"/index.html"); await c.getByText('새 활동',{exact:true}).waitFor();
  await c.reload();await c.getByText('새 활동',{exact:true}).waitFor();await blank(c);
  assert.deepEqual(await c.evaluate(()=>window.__legacyCalls),[]);
  assert.ok(await c.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await city(c).fill("합성-캐시");await settle(c);await back(c);
  // Exercise the browser page-cache lifecycle in a synthetic page only.
  await c.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
  assert.equal(await c.locator('[data-field]').count(),0);
  await c.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await c.getByText('새 활동',{exact:true}).waitFor();await blank(c);
  log(mode,'simulated page cache hide/show','PASS');
  log(mode,'exit, cancel, JSON backup+restore, late autosave, fresh navigation, legacy guard','PASS');
 }
 assert.deepEqual(errs,[]);await ctx.close();
}
assert.deepEqual(external,[]);log("PASS",old?"two failures reproduced":"two protections verified",engine,"external requests",external.length)
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
