import { ReadTheory } from "./CityWiki";
import { planningConcepts, planningSources } from './model';
import { cityCases, conceptGuides, researchGuides, type CityCaseId } from './learning';

function CaseLinks({ids}:{ids:readonly CityCaseId[]}) {
  return <details className="case-links"><summary>공식 사이트에서 사례 살펴보기 <span>{ids.length}</span></summary>
    <div className="case-list">{ids.map(id=>{const c=cityCases[id];return <article className="city-case" key={id}>
      <p className="case-institution">{c.institution} · {c.language}</p>
      <a href={c.url} target="_blank" rel="noreferrer">{c.title} ↗</a>
      <p>{c.description}</p><div className="case-observe"><b>사례 탐구</b><p>{c.observe}</p></div>
    </article>})}</div>
  </details>;
}
export function ConceptReading({concept}:{concept:keyof typeof planningConcepts}) {
  const c=planningConcepts[concept],g=conceptGuides[concept];
  return <div className="learning-reading concept-reading">
    <h3>{c.name}</h3><ReadTheory id={concept}>개념도와 도시 사례 읽기</ReadTheory><p className="reading-definition">{g.definition}</p>
    <h4>무엇을 살펴볼까?</h4><ul>{g.points.map(p=><li key={p}>{p}</li>)}</ul>
    <div className="reading-question"><h4>내 도시라면?</h4><p>{g.question}</p></div>
    <h4>판단할 때 주의할 점</h4><p>{g.distinction}</p>
    <p className="tiny textbook-reference">교과서 연결<br/>{c.textbook}</p>
    <CaseLinks ids={g.cases}/>
  </div>;
}
export function ResearchReading({source}:{source:keyof typeof planningSources}) {
  const s=planningSources[source],g=researchGuides[source];
  return <div className="learning-reading research-reading">
    <p className="reading-type">{s.type} · 수업용 요약</p><h3>{s.name}</h3><ReadTheory id={source}>연구 해설과 생각 확인</ReadTheory>
    <h4>연구 질문</h4><p>{g.question}</p>
    <h4>연구 방법</h4><p>{g.method}</p>
    <h4>핵심 내용</h4><ul>{g.findings.map(p=><li key={p}>{p}</li>)}</ul>
    <div className="reading-question"><h4>내 도시라면?</h4><p>{g.application}</p></div>
    <h4>연구로 알 수 있는 범위</h4><p>{g.limitation}</p>
    <a className="research-original" href={g.reading.url} target="_blank" rel="noreferrer">{g.reading.label} ↗</a>
    <p className="tiny">DOI {s.doi}</p>
    <p className="case-scope">아래 도시 사례에 이 연구의 관점을 적용하면 무엇이 보일까?</p>
    <CaseLinks ids={g.cases}/>
  </div>;
}
