import {ReadTheory} from "./CityWiki";
import {ParkScene} from "./TheoryArt";
import type {Editor} from "./Inquiry";
import type {ReactNode} from "react";
import {startParkLesson} from "./model";

const lenses=[
  ["접근성","두 동네 모두 집에서 공원 입구까지 도보로 10분 거리다. 휠체어를 이용하는 주민도 같은 길로 공원에 들어가 쉴 수 있을까?"],
  ["공간 정의","두 동네에 공원이 하나씩 있지만 주민 수는 다르다. 1인당 공원 면적과 실제 이용 기회에는 어떤 차이가 있을까?"],
  ["지속가능성","공원을 넓히면 나무에 줄 물과 관리비가 더 필요할 수 있다. 해마다 드는 비용을 누가 어떻게 부담할까?"],
  ["회복력","폭염이 며칠째 이어진다. 공원까지 가기 어려운 주민은 어디에서 더위를 피할 수 있을까?"],
  ["도시 브랜딩","시가 ‘누구나 쉬어 가는 도시’라는 표어를 제안했다. 두 동네의 공원을 이용한 주민들은 이 표어를 어떻게 평가할까?"],
  ["시민 참여","공원을 넓힐지, 그늘과 벤치를 마련할지 주민이 함께 정하기로 했다. 평소 공원에 오기 어려운 주민의 의견은 어떻게 들을 수 있을까?"]
];
const observations=[
  "주민 1인당 공원 면적은 ‘가’ 동네가 10㎡, ‘나’ 동네가 1㎡다. 두 공원까지 걸리는 시간은 같은데, 공원에서 쉴 수 있는 여건은 어떻게 다를까?",
  "두 공원의 면적이 같아졌다. 그런데도 ‘나’ 동네의 1인당 공원 면적은 2㎡로 ‘가’ 동네의 5분의 1에 그친다. 왜 이런 차이가 날까?",
  "‘나’ 동네 공원에도 그늘과 벤치가 생겼다. 1인당 공원 면적은 여전히 1㎡다. 무더운 날 주민이 공원에서 보내는 시간은 어떻게 달라질까?"
];
export function ParkLab({p,change,initial,note}:Editor & {initial:ReactNode;note:ReactNode}){
  const {parkOption:intervention,parkLens:lens}=p;
  const more=intervention===1,shade=intervention===2;
  const selected=p.theorySources.includes("M")&&p.theorySources.includes("P")&&p.theoryConcepts.includes("access")&&p.theoryConcepts.includes("justice");
  return <section className="park-lab">
    <div className="lab-intro">
      <div><span>1차시 · 좋은 도시의 조건</span>
        <h2>두 공원 모두 걸어서 10분<br/>이용 기회도 같을까?</h2>
        <p>두 동네의 공원 면적과 쉴 곳을 비교해 살기 좋은 도시의 조건을 찾아보자.</p>
        <div className="wiki-links">
          <button className="plan-primary" type="button" aria-expanded={p.parkLesson} onClick={()=>change(p.parkLesson?{...p,parkLesson:false}:startParkLesson(p))}>{p.parkLesson?"자유 탐구로 전환":"공원 비교 수업 시작"}</button>
          <ReadTheory>도시 이론 위키 열기</ReadTheory>
          <ReadTheory id="comparison-index">비교 탐구 모아보기</ReadTheory>
        </div>
      </div>
      {!p.parkLesson && <div className="park-cover"><ParkScene large shade/></div>}
    </div>
    {p.parkLesson?<div className="lab-work">
      <p>비교표에 ‘접근성’과 ‘공간 정의’, 아래 연구 두 편을 모두 담아야 합니다. 처음 생각과 공원 비교 결과를 기록하세요. 자유 탐구로 전환해도 기록은 유지됩니다.</p>
      {initial}
      <h3>공원 이용을 살피는 두 가지 관점</h3>
      <div className="pair">
        <article><h4>집에서 공원까지 얼마나 걸릴까?</h4><p>Moreno 등은 집 가까이에서 일하고 배우고 쉴 수 있는 생활권을 제안했다. 공원까지 걸리는 시간은 집에서 출입구까지 실제로 걷는 길을 따라 잰다.</p><ReadTheory id="M">15분 도시 해설 읽기</ReadTheory></article>
        <article><h4>공원이 똑같이 가까워도 이용 여건은 다를까?</h4><p>Rigolon은 공원에 관한 연구 49편을 검토했다. 공원까지의 거리에서는 연구마다 다른 결과가 나왔다. 공원의 면적과 질에서는 주민 집단 간 격차가 뚜렷했다.</p><ReadTheory id="P">공원 접근 연구 해설 읽기</ReadTheory></article>
      </div>
      <h3>‘나’ 동네 공원의 조건을 한 가지 바꾸면 무엇이 달라질까?</h3>
      <p>가상의 두 동네에 공원이 하나씩 있다. 모든 주민이 집에서 공원 입구까지 걸어서 10분 만에 도착한다고 가정한다.</p>
      <div className="pair park-pair">
        {[false,true].map(b=>{
          const people=b?10000:2000,area=b&&!more?10000:20000;
          return <article key={String(b)}><h4>‘{b?"나":"가"}’ 동네 · 주민 {people.toLocaleString("ko-KR")}명</h4>
            <ParkScene large={!b||more} shade={!b||shade}/>
            <p>면적 {area.toLocaleString("ko-KR")}㎡ · 그늘과 벤치 {b&&!shade?"없음":"있음"}</p>
            <strong>1인당 공원 면적 {area/people}㎡</strong></article>;
        })}
      </div>
      <p>두 조건 중 하나를 선택하세요. 각 조건은 처음 상태의 ‘나’ 동네 공원에 따로 적용됩니다.</p>
      <div className="wiki-links" aria-label="나 동네 조건 선택">{["처음 조건","나 동네 공원 면적 두 배","나 동네 그늘·벤치 추가"].map((label,i)=>
        <button type="button" key={label} aria-pressed={intervention===i} onClick={()=>change({...p,parkOption:i})}>{label}</button>)}</div>
      <p className="lab-result" role="status">{observations[intervention]}</p>
      <p className="wiki-note">공원이 실제로 얼마나 붐비는지 알려면 시간대별 이용자 수도 조사해야 한다.</p>
      <h3>여섯 가지 관점으로 본 공원</h3>
      <div className="wiki-links">{lenses.map(([name],i)=><button type="button" key={name} aria-pressed={lens===i} onClick={()=>change({...p,parkLens:i})}>{name}</button>)}</div>
      <p role="status">{lenses[lens][1]}</p>
      {note}
      {!selected&&<button type="button" onClick={()=>change(startParkLesson(p))}>수업 개념과 연구 다시 담기</button>}
      <p>아래 비교표에서 두 관점의 공통점과 차이점을 찾고, 내 도시에서 무엇을 우선할지 적으세요. 설계 주제는 자유롭게 정할 수 있습니다.</p>
    </div>:<details><summary>자유 탐구 전, 좋은 도시의 조건 적기</summary>{initial}</details>}
  </section>;
}
