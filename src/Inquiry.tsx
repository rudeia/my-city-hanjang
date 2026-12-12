import { useState } from "react";
import { changes, coordinate, criteria, facilityNames, particle, planChecks, planningConcepts, planningSources, strategySites,
  type CityPlan, type PlanSection, type PlanView } from "./model";
import { cityCases } from "./learning";
import { analyze, destinations, type Destination } from "./analysis";
import CityMap from "./CityMap";

export type Editor = {p:CityPlan;change:(next:CityPlan)=>void};
type Topic = [string, CityPlan["theoryConcepts"], CityPlan["theorySources"][number]];
const topics: Topic[]=[
  ["걷기 좋은 도시",["access","compact"],"M"],
  ["누구나 편리한 도시",["justice","universal"],"P"],
  ["기후위기에 강한 도시",["resilience","sustainability"],"R"],
  ["기억에 남는 도시",["place","branding"],"K"],
  ["주민이 만드는 도시",["participation","publicness"],"A"]
];
export function PathPicker({p,change}:Editor) {
  const [index,pick]=useState(0);
  const [,concepts,source]=topics[index];
  const advanced=p.path==="advanced";
  return <section className="inquiry path-picker" aria-label="탐구 경로">
    <div className="line"><strong>탐구 방법 선택</strong>
      <div className="switcher">{(["basic","advanced"] as const).map(key=>
        <button key={key} type="button" aria-pressed={p.path===key} onClick={()=>change({...p,path:key})}>{key==="basic"?"기본":"심화"}</button>)}</div>
    </div>
    <p>{p.parkLesson?"공원 비교 수업에서는 접근성과 공간 정의를 비교하고 Moreno 외와 Rigolon의 연구를 모두 읽으세요.":"교과 개념 두 가지를 비교하고 실제 도시에서 사례를 찾으세요."} {advanced?"심화 탐구에서는 전략 한 가지 이상에 연구를 연결하고 적용 방법과 한계를 적으세요.":p.parkLesson?"기본 탐구에서는 전략에 연구를 연결할지 선택할 수 있습니다.":"기본 탐구에서 연구 읽기는 선택 사항입니다."}</p>
    <div className="line">
      <select aria-label="관심 주제" value={index} onChange={e=>pick(Number(e.target.value))}>{topics.map(([name],i)=><option key={name} value={i}>{name}</option>)}</select>
      <span>{concepts.map(c=>planningConcepts[c].name).join(" + ")}{advanced && " · "+planningSources[source].name}</span>
      <button type="button" disabled={concepts.every(c=>p.theoryConcepts.includes(c)) && (!advanced || p.theorySources.includes(source))}
        onClick={()=>change({...p,theoryConcepts:[...new Set([...p.theoryConcepts,...concepts])],
          theorySources:advanced?[...new Set([...p.theorySources,source])]:p.theorySources})}>추천 자료 추가</button>
    </div>
  </section>;
}
const questions: Record<keyof typeof cityCases,string> = {
  paris:"집 앞에 도서관이 생겼지만 오후 5시에 문을 닫는다면 누가 이용하기 어려울까?",
  toyama:"정류장 주변에 시설을 모으면 외곽 주민의 이동 경로는 어떻게 달라질까?",
  universal:"건물 입구에 경사로가 있다. 휠체어 이용자가 역에서 이곳까지 오려면 어느 구간을 더 살펴야 할까?",
  brand:"도시 홍보물 속 한 장면을 주민의 눈으로 본다면 무엇이 다르게 보일까?",
  water:"광장에 빗물이 차는 동안 주민들은 어디에서 모일 수 있을까?",
  bishan:"하천이 불어 공원 산책로가 잠긴다면 학생들은 어느 길로 등교할 수 있을까?",
  budget:"회의가 열리는 시간에 일하는 주민의 의견은 어떤 방법으로 들을 수 있을까?"
};
export function Casebook({p,change}:Editor) {
  const [id,set]=useState<keyof typeof cityCases>("paris");
  const c=cityCases[id],city=c.title.split(" · ")[0];
  return <details className="inquiry"><summary>모델 도시 사례 7개 살펴보기</summary>
    <select aria-label="사례 선택" value={id} onChange={e=>set(e.target.value as typeof id)}>
      {Object.entries(cityCases).map(([key,info])=><option key={key} value={key}>{info.title}</option>)}</select>
    <p>{c.description}</p><strong>{c.observe}</strong><p>{questions[id]}</p>
    <div className="line"><a href={c.url} target="_blank" rel="noreferrer">{c.institution} 원문 열기 · {c.language}</a>
    {(!p.modelCity.trim() || p.modelCity===city) && <button type="button" disabled={p.modelCity===city} onClick={()=>change({...p,modelCity:city})}>{city} 선택</button>}
    <a href="https://worldcity-hanjang.pages.dev/" target="_blank" rel="noreferrer">세계도시 한 장에서 더 찾기</a></div>
  </details>;
}
export function Criterion({p,change}:Editor) {
  const options=criteria(p), i=p.selectedPlan,s=p.plans[i],sites=strategySites(p,i);
  return <div className="criterion">
    <label>이 전략으로 지킬 기준
      <select value={s.criterion} onChange={e=>change({...p,plans:p.plans.map((a,n)=>n===i?{...a,criterion:e.target.value}:a)})}>
        <option value="">기준 선택</option>
        {s.criterion && !options.includes(s.criterion) && <option value={s.criterion}>이전 기준 · {s.criterion}</option>}
        {options.map(x=><option key={x}>{x}</option>)}
      </select>
    </label>
    {s.criterion && <p>{s.criterion}</p>}
    {(!options.length || (s.criterion && !options.includes(s.criterion))) &&
      <button type="button" onClick={()=>change({...p,view:"criteria"})}>나의 기준 확인하기</button>}
    <p>{s.concept?planningConcepts[s.concept].name:"개념 미선택"} · {sites.join(", ") || "이 전략에 연결한 시설 없음"}</p>
  </div>;
}

export function Analysis({p}:{p:CityPlan}) {
  const [target,set]=useState<Destination>("service");
  const a=analyze(p), {rows,gap,targets}=a.access(target);
  const far=Math.max(...rows.map(x=>x.steps).filter(Number.isFinite));
  return <details className="inquiry analysis">
    <summary>도로 연결과 접근성 살펴보기</summary>
    <div className="switcher">{destinations.map(key=><button key={key} type="button" aria-pressed={target===key} onClick={()=>set(key)}>{facilityNames[key]}</button>)}</div>
    <p>각 주거지에서 가장 가까운 {facilityNames[target]}까지 도로를 몇 구간 지나야 할까?</p>
    {!rows.length || !targets.length ? <p role="status">구상도에 주거지와 {facilityNames[target]}{particle(facilityNames[target],"을","를")} 함께 놓으세요.</p> :
    <><div className="access-map">{p.cells.map((c,i)=>{
      const row=rows.find(r=>r.i===i);
      return <div key={i} className={c.type===target?"target":row?isFinite(row.steps)?"origin":"blocked":""}>
        <small>{coordinate(i)}</small>{row?isFinite(row.steps)?row.steps+"구간":"끊김":c.type?facilityNames[c.type]:""}
      </div>;
    })}</div>
    <p role="status">{rows.filter(r=>isFinite(r.steps)).length}/{rows.length}곳 연결
    {gap!==null && " · 연결된 주거지 간 최대 차이 "+gap+"구간"}</p>
    {rows.some(r=>!isFinite(r.steps)) && <p>목적지까지 길이 끊긴 주거지 · {rows.filter(r=>!isFinite(r.steps)).map(r=>coordinate(r.i)).join(", ")}. 어느 구간을 이으면 목적지에 닿을까?</p>}
    {gap!==null && gap>0 && <p>도로가 연결된 주거지 중 {rows.filter(r=>r.steps===far).map(r=>coordinate(r.i)).join(", ")}에서 가장 많은 구간({far}구간)을 지나야 한다. 어느 길을 이으면 구간 수를 줄일 수 있을까?</p>}</>}
    <p>{a.groups? "서로 이어진 도로 묶음 "+a.groups+"개":"아직 도로가 없습니다."}
      {!!a.isolated.length && " · 도로가 닿지 않는 곳 "+a.isolated.join(", ")}</p>
    <p className="tiny">주거지와 목적지에 맞닿은 도로 사이에서 가장 적게 거치는 구간 수를 센다. 두 칸이 같은 도로에 접하면 1구간이다. 실제 거리와 이동 시간은 별도로 조사해야 한다.</p>
    <details><summary>전체 20칸의 토지 이용</summary>{[...a.counts,{name:"빈칸",count:p.cells.filter(c=>!c.type).length}].map(({name,count})=>
      <div className="land" key={name}><span>{name}</span><meter min={0} max={20} value={count}/><span>{count}칸 · {count*5}%</span></div>)}</details>
  </details>;
}
const perspectives=[
  "휠체어로 집에서 생활시설까지 갈 때 어느 구간에 턱이나 계단이 있는지 확인해야 할까?",
  "초등학생이 등굣길에 차가 많은 도로를 건너야 한다면 어디에 횡단보도가 필요할까?",
  "오래 걷기 힘든 어르신이 집에서 공원까지 가는 길에 어디서 쉴 수 있을까?",
  "어느 길을 이으면 주민들이 동네 가게에 들르기 쉬워질까?",
  "외곽과 중심가에서 같은 시설까지 가는 길은 어떻게 다를까?"
];
export function Revision({p,change}:Editor) {
  const [index,set]=useState(0);
  return <section className="inquiry">
    <label>주민의 입장에서 다시 보기
      <select value={index} onChange={e=>set(Number(e.target.value))}>{["휠체어 이용자","초등학생","고령자","자영업자","외곽 주민"].map((x,i)=><option key={x} value={i}>{x}</option>)}</select>
    </label><p>{perspectives[index]}</p>
    {!p.baseline?<><p>친구에게 의견을 듣기 전에 현재 구상도를 남겨 두세요. 수정한 뒤 두 그림을 비교할 수 있습니다.</p>
      <button type="button" disabled={!p.cells.some(c=>c.type)} onClick={()=>change({...p,baseline:structuredClone({cells:p.cells,roads:p.roads})})}>수정 전 구상도 남기기</button></>:
      <><strong>수정 전</strong><CityMap plan={{...p,...p.baseline}} readOnly/>
        <strong>현재</strong><CityMap plan={p} readOnly/><p>{changes(p)}</p>
        <button type="button" onClick={()=>{if(confirm("수정 전 구상도를 지우시겠습니까? 현재 설계는 그대로 남습니다."))change({...p,baseline:null});}}>비교 기록 지우기</button></>}
  </section>;
}

export type Location = PlanSection | Exclude<PlanView,"design"|"report"|"board">;
export function Review({p,edit}:{p:CityPlan;edit:(where:Location,index?:number)=>void}) {
  const missingLink=p.plans.findIndex((s,i)=>!criteria(p).includes(s.criterion)||!strategySites(p,i).length);
  const missingPlan=p.plans.findIndex(s=>![s.action,s.place,s.reason,s.concept].every(x=>x.trim()));
  const missingSource=p.plans.findIndex(s=>s.source? !s.limit.trim()||!s.learning.trim():!!(s.limit.trim()||s.learning.trim()));
  const links:Record<string,[Location,string,number?]>={
    "이론 비교":["theory",p.parkLesson?"첫 생각과 실험 기록, 지정 개념과 연구 두 편, 비교 메모 세 칸":"개념 두 가지와 비교 메모 세 칸"],
    "나의 좋은 도시 기준":["criteria",p.parkLesson?"좋은 도시의 조건과 이유, 첫 생각과의 비교, 기준 두 가지 이상":"정의와 이유, 줄을 나눠 쓴 기준 두 가지 이상"],
    "모델 도시 살펴보기":["reference","도시 이름과 조사 기록, 첨부한 사진·지도의 출처"],
    "도시 선언":["intro","메모 네 칸과 직접 쓴 선언문"],
    "전략 3개와 교과 개념":[missingPlan>=0 && !p.plans[missingPlan].concept?"research":"plans","전략별 배치 계획, 위치, 이유와 교과 개념",Math.max(0,missingPlan)],
    "연구 근거와 한계":["research","전략에 연결할 연구와 적용 방법, 한계",Math.max(0,missingSource)],
    "기준과 시설 연결":["plans","전략마다 설계 기준을 선택하고 시설에 같은 번호 붙이기",Math.max(0,missingLink)],
    "의견과 수정":["reflection","실제로 받은 질문과 수정하거나 유지한 이유"],
    "공간 구상도":["plans","전략과 배치가 맞는지 확인한 기록"],
    "가치·부담·확인 계획":["values","가치, 부담, 확인할 일"],
    "브랜드 표현":["brand","슬로건, 상징, 의미와 핵심어 세 개"]
  };
  const checks=planChecks(p).filter(x=>!x.optional),missing=checks.filter(x=>!x.done);
  return <details className="inquiry review">
    <summary>제출 전 점검 · {missing.length ? missing.length+"개 항목 더 살펴보기":"필수 항목 작성 완료"}</summary>
    <p>이 목록은 필수 항목을 작성했는지 표시합니다. 계획의 근거가 타당한지는 친구와 함께 검토하세요. 작성 중에도 저장할 수 있습니다.</p>
    {missing.map(x=>{const [section,label,index]=links[x.name];return <button key={x.name} type="button" onClick={()=>edit(section,index)}><b>{x.name}</b> {label} →</button>;})}
  </details>;
}
