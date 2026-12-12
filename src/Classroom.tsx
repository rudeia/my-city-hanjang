import starter from "./starter.json";
import {useRef,useState} from "react";
import {planChecks,planReportSections,type CityPlan} from "./model";
import {MAX_FILE_BYTES,parseActivityFile} from "./storage";
import {csv, designCopy, operationSummary, proposal} from "./transfer";
import type {Editor} from "./Inquiry";

function save(filename:string,text:string,type:string) {
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([text],{type}));
  a.download=filename;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
export function Transfer({p,change}:Editor) {
  const [custom,set]=useState<string|null>(null);
  const [notice,announce]=useState("");
  const [busy,setBusy]=useState(false);
  const [result,preview]=useState("");
  const concept=custom??proposal(p);
  const count=Array.from(concept).length;
  const disable=!p.city.trim() || !concept.trim() || count>240;
  async function open(file:File,design:boolean) {
    setBusy(true);announce("");preview("");
    try {
      if(file.size>20_000_000)throw Error("20MB 이하의 도시 파일(JSON)을 선택하세요.");
      const text=await file.text();
      if(design) {
        const copy=designCopy(text,p.city,concept);
        save("도시구상_설계사본.json",copy,"application/json");
        announce("설계 사본 다운로드를 요청했습니다. 받은 파일을 ‘나의 도시 짓기’에서 여세요.");
      } else preview(operationSummary(text));
    }catch(e){announce(e instanceof SyntaxError?"도시 파일을 읽지 못했습니다. JSON 형식을 확인하세요.":String((e as Error).message));}
    finally{setBusy(false);}
  }
  const picker=(design:boolean)=><label>{design?"구상을 확정하기 전의 설계 파일(JSON)로 사본 만들기":"운영한 도시의 파일(JSON)에서 결과 읽기"}
    <input type="file" accept=".json" disabled={busy || (design&&disable)} onChange={e=>{
      const f=e.target.files?.[0];e.target.value="";if(f)void open(f,design);
    }}/></label>;
  return <details className="inquiry transfer"><summary>나의 도시 짓기와 계획·운영 결과 주고받기</summary>
    <p><a href="https://my-city-sigma.vercel.app/" target="_blank" rel="noreferrer">나의 도시 짓기 열기 ↗</a> · 선택한 파일은 이 브라우저에서만 읽습니다.</p>
    <details><summary>도시 이름과 구상 옮기기</summary>
      <p>새 설계 파일은 64×64칸의 평지에 도시 이름과 설명만 담습니다. ‘나의 도시 짓기’를 실행해 ‘저장·백업’에서 파일을 열고 구상도를 보며 시설과 도로를 직접 배치하세요.</p>
      <label>{p.city || "도시 선언에서 이름을 먼저 적으세요."} · 구상 설명 {count}/240자
        <textarea rows={5} value={concept} onChange={e=>set(e.target.value)}/></label>
      {count>240 && <p>설명을 240자 이내로 줄이세요. 보고서 원문은 바뀌지 않습니다.</p>}
      {custom!==null && <button type="button" onClick={()=>set(null)}>보고서 내용으로 다시 채우기</button>}
      <button type="button" className="plan-primary" disabled={disable||busy} onClick={()=>{
        save("도시구상_새도시.json",designCopy(JSON.stringify(starter),p.city,concept),"application/json");
        announce("새 설계 파일 다운로드를 요청했습니다. 받은 파일을 ‘나의 도시 짓기’에서 여세요.");
      }}>새 도시 설계 파일 저장</button>
      <details><summary>기존 설계에 이름과 설명만 옮기기</summary>{picker(true)}</details>
    </details>
    {picker(false)}
    {result && <div><p>{result}</p><button type="button" onClick={()=>{change({...p,operation:result});preview("");announce("보고서에 운영 요약을 추가했습니다.");}}>{p.operation?"기존 운영 요약 교체":"운영 요약 반영"}</button></div>}
    <p role="status">{notice}</p>
    {p.operation && <p>{p.operation} <button type="button" onClick={()=>change({...p,operation:""})}>요약 지우기</button></p>}
    <p>처음 세운 확인 계획 · {p.check||"‘가치·검토’에서 운영 중 확인할 점을 적으세요."}</p>
    <label>운영 결과는 처음 세운 기준과 어떻게 달랐을까? 다음에 바꿀 점은 무엇일까?<textarea rows={4} maxLength={700} value={p.comparison} onChange={e=>change({...p,comparison:e.target.value})}/></label>
  </details>;
}

type Row={file:string;city:string;checks:ReturnType<typeof planChecks>;notes:string;error?:string};
const summarize=(file:string,p:CityPlan):Row=>({
  file,city:p.city||"이름 미작성",checks:planChecks(p),
  notes:planReportSections(p).map(s=>[s.title,...s.paragraphs.filter(Boolean)].join("\n")).join("\n\n")
});
export function Teacher({p,change}:Editor) {
  const ref=useRef<HTMLDialogElement>(null);
  const [rows,set]=useState<Row[]>([]);
  const [busy,load]=useState(false);
  const [ignored,skip]=useState<string[]>([]);
  const [message,status]=useState("");
  const [comments,note]=useState<Record<number,string>>({});
  const names=planChecks(p).map(x=>x.name);
  const lessons: [string,CityPlan["view"],CityPlan["section"]][]=[
    ["이론과 기준","theory","plans"],["모델 도시","reference","plans"],["선언과 설계","intro","plans"],
    ["브랜드","design","brand"],["의견과 수정","design","reflection"],["발표","board","brand"]
  ];
  async function read(files:File[]) {
    if(!files.length)return;
    if(files.length>100){status("한 번에 100개까지 선택하세요.");return;}
    if(rows.length && !confirm("새 파일을 열면 현재 목록과 교사 메모가 사라집니다. 계속하시겠습니까?"))return;
    status("");load(true);
    const collected:Row[]=[];
    for(const f of files) {
      try {
        if(f.size>MAX_FILE_BYTES)throw Error("2MB 초과");
        collected.push(summarize(f.name,parseActivityFile(await f.text()).planning));
      }catch{collected.push({file:f.name,city:"",checks:[],notes:"",error:f.size>MAX_FILE_BYTES?"2MB 초과 · 더 작은 활동 파일을 선택하세요.":"파일 형식 오류 · 도시 한 장 활동 파일(JSON)을 선택하세요."});}
    }
    set(collected);note({});load(false);
  }
  function missing(r:Row){
    return r.checks.filter(x=>!x.optional&&!x.done&&!ignored.includes(x.name)).map(x=>x.name);
  }
  function download() {
    const required=names.filter(n=>!ignored.includes(n));
    const data=rows.map((r,i)=>[r.file,r.city,r.error||missing(r).join(" / ")||"모두 작성",...required.map(n=>{
      const check=r.checks.find(x=>x.name===n);
      return !check?"":check.optional?"선택":check.done?"작성":"확인 필요";
    }),comments[i]||""]);
    save("도시한장_작성현황.csv",csv([["파일","도시","확인할 항목",...required,"교사 메모"],...data]),"text/csv;charset=utf-8");
  }
  return <><button type="button" onClick={()=>ref.current?.showModal()}>교사 도구</button>
    <dialog className="teacher" ref={ref} aria-label="교사 도구">
      <div className="line"><h2>교사 도구</h2><button type="button" onClick={()=>ref.current?.close()}>닫기</button></div>
      <strong>차시별로 이동</strong>
      <div className="lesson-list">{lessons.map(([label,view,section],i)=><button type="button" key={label} onClick={()=>{ref.current?.close();change({...p,view,section});}}>{i+1} · {label}</button>)}</div>
      <h3>활동 파일 모아 보기</h3>
      <p>학생 파일을 열어도 현재 활동은 바뀌지 않습니다. 목록과 메모는 이 창을 닫아도 남지만 새로고침하면 사라집니다. 필요한 기록은 CSV로 저장하고 공용 기기에서는 목록을 비우세요.</p>
      <details><summary>이번에 확인할 항목 선택</summary>
        <div className="line">{names.map(n=><label key={n}><input type="checkbox" checked={!ignored.includes(n)} onChange={()=>skip(ignored.includes(n)?ignored.filter(k=>k!==n):[...ignored,n])}/>{n}</label>)}</div>
        <p>기본 탐구에서 전략에 연결한 연구와 관련 메모가 모두 없으면 ‘연구 근거와 한계’는 선택 항목입니다. 이론 비교에서만 고른 연구는 여기에 포함되지 않습니다.</p>
      </details>
      <input aria-label="학생 활동 파일 여러 개 선택" type="file" multiple accept=".json" disabled={busy} onChange={e=>{void read(Array.from(e.target.files||[]));e.target.value="";}}/>
      <p role="status">{busy?"파일을 읽는 중입니다.":message||("활동 "+rows.filter(r=>!r.error).length+"개 · 읽기 실패 "+rows.filter(r=>r.error).length+"개")}</p>
      {rows.length>0 && <><div className="line"><button type="button" disabled={busy||ignored.length===names.length} onClick={download}>작성 현황 CSV 저장</button>
        <button type="button" disabled={busy} onClick={()=>{if(confirm("목록과 교사 메모를 지우시겠습니까?")){set([]);note({});status("");}}}>목록 비우기</button></div>
        {rows.map((r,i)=><div className="student-row" key={i}>
          <strong>{r.file} · {r.city}</strong>
          <p>{r.error||(ignored.length===names.length?"확인할 항목을 고르세요.":missing(r).join(" · ")||"선택한 항목을 모두 작성했습니다.")}</p>
          {!r.error && <><details><summary>작성 근거 읽기</summary><p className="evidence">{r.notes}</p></details>
            <label>교사 메모 <input value={comments[i]||""} maxLength={500} onChange={e=>note({...comments,[i]:e.target.value})}/></label></>}
        </div>)}</>}
    </dialog></>;
}
