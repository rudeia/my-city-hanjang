import {useState, type ReactNode} from "react";
import {conditionNames,districts,weightResult,populationResult,rainResult,comparisons,noteLimit,
  type CaseId,type CaseNote} from "./comparisons";
import {planningConcepts,planningSources} from "./model";
import type {Editor} from "./Inquiry";
import "./comparisonLab.css";

const num=(value:number)=>value.toLocaleString("ko-KR");
function WeightTable({step}:{step:number}) {
  const {weights,scores}=weightResult(step);
  return <>
    <table>
      <caption>생활 조건별 점수(100점 만점) · 점수가 높을수록 유리하다.</caption>
      <thead><tr><th>조건</th><th>가중치</th>{districts.map(d=><th key={d.name}>{d.name}</th>)}</tr></thead>
      <tbody>{conditionNames.map((label,i)=><tr key={label} data-active={step===i}>
        <th scope="row">{label}</th><td>{weights[i]}%</td>{districts.map(d=><td key={d.name}>{d.scores[i]}</td>)}
      </tr>)}</tbody>
      <tfoot><tr><th>종합 점수</th><td>100%</td>{scores.map((score,i)=><td key={i}>{score}점</td>)}</tr></tfoot>
    </table>
  </>;
}
function WeightCalculation({step}:{step:number}) {
  const {weights,scores}=weightResult(step);
  return <div className="weight-calculation">
    {districts.map((d,i)=><p key={d.name}><strong>{d.name}</strong> {d.scores.map((v,j)=>v+" × "+weights[j]/100).join(" + ")} = {scores[i]}점</p>)}
  </div>;
}

const structureCaptions=[
  "옛 도심을 둘러싼 동심원",
  "철도를 따라 동쪽으로 뻗은 공업 지역",
  "옛 도심, 대학가, 항구 주변의 세 중심지 후보"
];
function CityModels({step}:{step:number}) {
  const nodes=[[156,128],[102,51],[254,207]];
  return <figure>
    <svg viewBox="0 0 360 248" role="img" aria-label={"해솔시의 토지 이용 · "+structureCaptions[step]}>
      <rect width="360" height="248" fill="#f3efdf"/>
      <g stroke="#fffcf4" strokeWidth="6" fill="none">
        {[31,64,92,122,151,187,221,254,293,329].map((x,i)=><path key={i} d={`M${x} 0l-17 244`}/>)}
        {[22,49,76,107,132,158,187,218].map((y,i)=><path key={i} d={`M0 ${y}l360 10`}/>)}
        <path d="M0 188L156 128L313 0M67 0L156 128L254 207" stroke="#fff" strokeWidth="10"/>
      </g>
      <path fill="#b3d8e5" d="M0 240Q81 211 155 227T256 213L278 197L298 216L360 178V248H0Z"/>
      {step===0&&[99,66,34].map((r,i)=><circle key={r} cx="156" cy="128" r={r} stroke="#35695a" strokeWidth="1.6" fill={["#c9dfaa","#6aa987","#2a775d"][i]} fillOpacity=".42"/>)}
      {step===1&&<path d="M156 128L342 53Q361 104 349 159Z" stroke="#a35937" strokeWidth="2" fill="#efb586" fillOpacity=".7"/>}
      {step===2&&nodes.map(([x,y],i)=><circle key={x} cx={x} cy={y} r={i===0?39:32} fill="#76b7a8" fillOpacity=".6" stroke="#306456" strokeWidth="2"/>)}
      <path d="M156 128L360 104" stroke="#514b45" strokeWidth="5"/>
      <path d="M156 128L360 104" stroke="#fbf8e9" strokeWidth="2" strokeDasharray="5 3"/>
      {[212,253,291,316].map((x,i)=><path key={x} d={`M${x} ${111-i*4}v-12l8 -5v5l8 -5v17Z`} fill="#ad593d" stroke="#703721"/>)}
      {[42,62,82].map(x=><path key={x} d={`M${x} 132v-10l8 -6 8 6v10Z`} fill="#d2a25d" stroke="#845b2d"/>)}
      {nodes.map(([x,y])=><circle key={x} cx={x} cy={y} r="6" stroke="white" strokeWidth="2.5" fill="#174f44"/>)}
      <g className="town-label">
        <text x="156" y="154">옛 도심</text><text x="102" y="39">대학가</text>
        <text x="254" y="192">항구</text><text x="61" y="108">주택</text>
        <text x="256" y="79">공장</text><text x="311" y="134">철도</text>
      </g>
    </svg>
    <figcaption>{structureCaptions[step]} · 색으로 표시한 영역은 모형을 설명하기 위한 예시다.</figcaption>
  </figure>;
}
function Flows({step}:{step:number}) {
  const {night,incoming,outgoing,day,index}=populationResult(step);
  return <>
    <div className="flow-line">
      <span>유입<br/><b>{num(incoming)}명</b></span><span aria-hidden="true">→</span>
      <span>상주인구<br/><b>{num(night)}명</b></span><span aria-hidden="true">→</span>
      <span>유출<br/><b>{num(outgoing)}명</b></span>
    </div>
    <p>주간 인구 = 상주인구 + 유입 − 유출<br/>{num(night)} + {num(incoming)} − {num(outgoing)} = <strong>{num(day)}명</strong></p>
    <p className="case-outcome">주간 인구 지수 = {num(day)} ÷ {num(night)} × 100 = {index}</p>
    <p>상주인구 100명당 주간 인구 {index}명</p>
  </>;
}
function Market({step}:{step:number}){
  return <figure className="market-view">
    <svg viewBox="0 0 360 150" aria-hidden="true">
      <rect width="360" height="150" fill="#244556"/>
      <circle cx="310" cy="30" r="17" fill="#fff2bb"/>
      <circle cx="302" cy="24" r="16" fill="#244556"/>
      <path d="M0 47Q90 88 182 39T360 47" fill="none" stroke="#e8ddd2" strokeWidth="1.4"/>
      {[12,42,72,102,132,161,188,217,246].map((x,i)=><circle key={i} cx={x} cy={[53,62,66,65,61,52,40,28,22][i]} r="4" fill="#ffe292"/>)}
      <rect y="116" width="360" height="12" fill="#d4c4a3"/><rect y="128" width="360" height="22" fill="#367395"/>
      {[16,102,188].map((x,i)=><g key={x}>
        <rect x={x} y="84" width="68" height="32" fill="#e6be8c"/>
        <rect x={x+6} y="89" width="32" height="20" fill="#fff1ac"/>
        <rect x={x+44} y="89" width="16" height="27" fill="#6c5546"/>
        <path d={`M${x-6} 86l8 -16h63l9 16Z`} fill={["#d6805c","#69a68b","#ce7b53"][i]}/>
        <path d={`M${x} 137h40m-23 6h52`} stroke="#efd49b" strokeWidth="2"/>
      </g>)}
      <path d="M303 116V69" stroke="#f2ead7" strokeWidth="3"/>
      <rect x="279" y="53" width="48" height="30" rx="3" fill="#fef9e4"/>
      <text x="303" y="73" textAnchor="middle" fontSize="15" fill="#163d45">21:00</text>
      {step===0 && <circle cx="303" cy="68" r="31" fill="none" stroke="#f5b463" strokeWidth="2"/>}
      {step===1 && <g><rect x="14" y="10" width="196" height="48" fill="#faeece" rx="3"/><text x="112" y="41" textAnchor="middle" fill="#1e4945" fontSize="17" fontWeight="bold">밤에도 걷고 싶은 시장</text></g>}
      {step===2 && <g><path fill="#fffefa" d="M8 8H265V59H241L247 73L220 59H8Z"/><text x="23" y="39" fontSize="16" fill="#253e3c">“구경은 좋았는데 막차를 놓쳤어요.”</text></g>}
    </svg>
    <figcaption>{["막차 시각이 밤 9시로 적힌 정류장","시의 홍보 포스터 · 가상 자료","방문객의 후기 · 가상 자료"][step]}</figcaption>
  </figure>;
}
function Renewal({step}:{step:number}){
  if(step===2)return <figure>
    <div className="shop-grid" aria-hidden="true">{Array.from({length:50},(_,i)=><span key={i} className={i<36?"stayed":""}/>)}</div>
    <figcaption>한 칸에 가게 한 곳 · 같은 자리에 남은 가게 36곳(72%), 떠난 가게 14곳(28%)</figcaption>
  </figure>;
  return <table>
    <caption>면적이 같은 점포의 평균 월세(만 원)</caption>
    <thead><tr><th>지역</th><th>개장 전</th><th>개장 후</th><th>상승률</th></tr></thead>
    <tbody><tr><th scope="row">샘동</th><td>100</td><td>130</td><td>30%</td></tr>
    {step===1&&<tr><th scope="row">들동</th><td>100</td><td>120</td><td>20%</td></tr>}</tbody>
  </table>;
}
function Catchment({step}:{step:number}){
  const {rain,capacity,inflow,stored,overflow}=rainResult(step);
  return <>
    <figure>
      <svg viewBox="0 0 340 139" aria-hidden="true">
        <rect width="340" height="139" fill="#deeced"/>
        {Array.from({length:[12,30,60][step]},(_,i)=><path key={i} d={`M${(i*73)%330+4} ${(i*19)%44+2}l-3 7`} stroke="#5b98b4" strokeWidth="2"/>)}
        <path d="M0 61H68L98 119H242L272 61H340V139H0Z" fill="#ab997a"/>
        <path d={`M98 119H242L${242+stored/capacity*30} ${119-stored/capacity*58}H${98-stored/capacity*30}Z`} fill="#3380ab"/>
        {overflow>0&&<path d="M0 60H300m-10 -6l10 6 -10 6" stroke="#176288" strokeWidth="4" fill="none"/>}
        <text x="170" y="113" textAnchor="middle" fill="#fff" fontSize="16">저장 {stored}㎥</text>
      </svg>
      <figcaption>광장의 저장 용량 {capacity}㎥ · 유입 {inflow}㎥ · 남은 용량 {capacity-stored}㎥</figcaption>
    </figure>
    <p className="case-outcome">광장에 담지 못한 빗물 {overflow}㎥</p>
    <details><summary>유입량 계산 과정</summary>
      <p>1㎡에 비가 1mm 내리면 빗물의 양은 1L다. 1만 ㎡에 내린 비의 80%가 광장으로 흘러든다고 가정했다.</p>
      <p>{rain}mm ÷ 1,000 × 10,000㎡ × 0.8 = {inflow}㎥</p>
    </details>
  </>;
}
const figures={weights:WeightTable,structure:CityModels,flows:Flows,image:Market,green:Renewal,rain:Catchment};

export function ComparisonLab({id,p,change,link}:Editor & {id:CaseId;link:(id:string,label:string)=>ReactNode}){
  const info=comparisons[id],Figure=figures[id];
  const record=p.caseRecords[id]??{step:0,note:"",strategy:null};
  const {step,note,strategy}=record;
  const pair=info.concepts.slice(0,2);
  const picked=pair.every(key=>p.theoryConcepts.includes(key));
  const [,inquiry,explanation]=info.routes[step];
  const [choice,select]=useState<number>();
  const [question,options,correct,feedback]=info.test;
  function update(patch:Partial<CaseNote>){
    change({...p,caseRecords:{...p.caseRecords,[id]:{...record,...patch}}});
  }
  return <section className="case-study">
    <p className="wiki-lead">{info.lead}</p>
    <div className="case-figure">
      <small>{id==="structure"?"가상 도시 해솔시":id==="image"?"가상 강변 시장":"수업용 가상 자료"}</small>
      <h3>{info.explore}</h3>
      <div className="case-switch" role="group" aria-label="비교할 조건">
        {info.routes.map(([label],i)=><button key={label} type="button" aria-pressed={step===i} onClick={()=>update({step:i})}>{label}</button>)}
      </div>
      <Figure key={"figure-"+step} step={step}/>
      <div className="case-inquiry" aria-live="polite" aria-atomic="true">
        <h4>{inquiry}</h4>
      </div>
      <details className="case-solution" key={step}>
        <summary>해설 보기</summary>
        <p>{explanation}</p>
        {id==="weights" && <WeightCalculation step={step}/>}
      </details>
    </div>
    <details className="case-principle">
      <summary>관련 개념 · {info.name}</summary>
      <p>{info.principle}</p>
    </details>
    <h3>{id==="image"?"실제 도시와 비교하기":"추가 탐구"}</h3><p>{info.limit}</p>
    <section className="quiz">
      <h3>자료로 판단하기</h3><p>{question}</p>
      {options.map((label,i)=><button type="button" key={label} aria-pressed={choice===i} onClick={()=>select(i)}>{label}</button>)}
      <p role="status">{choice!==undefined && <><b>{choice===correct?"정답 해설":"다시 생각할 점"}</b>{feedback[choice]}</>}</p>
    </section>
    <label htmlFor="case-note">내 도시에 적용할 점</label>
    <p id="case-question">{info.prompt}</p>
    <textarea id="case-note" aria-describedby="case-question" rows={4} value={note} maxLength={noteLimit}
      placeholder="자료에서 확인한 사실과 내 판단을 구분해 적으세요."
      onChange={e=>update({note:e.target.value})}/>
    <label htmlFor="case-strategy">이 기록과 연결할 설계판 전략</label>
    <select id="case-strategy" value={strategy??""} onChange={e=>update({strategy:e.target.value===""?null:Number(e.target.value)})}>
      <option value="">전략 연결 없이 기록</option>
      {p.plans.map((s,i)=><option value={i} key={i}>전략 {i+1}{s.action?" · "+s.action:""}</option>)}
    </select>
    <p className="wiki-note">선택 활동 · {note.length}/{noteLimit}자<br/>이 탐구에서 직접 쓴 글만 1차시 탐구와 보고서에 실립니다. 전략을 연결해도 기존 전략과 답안은 바뀌지 않습니다.</p>
    <h3>두 개념 비교하기</h3>
    <p>{pair.map(key=>planningConcepts[key].name).join(" · ")}</p>
    <button type="button" disabled={picked} onClick={()=>change({...p,theoryConcepts:[...new Set([...p.theoryConcepts,...pair])]})}>
      {picked?"두 개념 모두 비교표에 추가됨":"두 개념을 비교표에 담기"}
    </button>
    <h3>함께 읽기</h3>
    <div className="wiki-links">{info.concepts.map(k=>link(k,planningConcepts[k].name))}{link(info.paper,planningSources[info.paper].name)}</div>
    <h3>자료 출처</h3>
    {info.sources.map(([label,url])=><p key={url}><a href={url} target="_blank" rel="noreferrer">{label} ↗</a></p>)}
  </section>;
}
