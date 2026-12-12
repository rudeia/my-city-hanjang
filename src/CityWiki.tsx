import {createContext,useContext,useRef,useState,type ReactNode} from "react";
import {planningConcepts,planningSources} from "./model";
import {conceptGuides,researchGuides,cityCases} from "./learning";
import {lessons,studies,topics,thinkers,type Concept,type Paper,type Quiz} from "./theory";
import type {Editor} from "./Inquiry";
import {ConceptFigure} from "./TheoryArt";
import "./wiki.css";
import {caseIds,comparisons,contrasts,type CaseId} from "./comparisons";
import {ComparisonLab} from "./ComparisonLab";

const categories=["교과 개념","연구 읽기","확장 주제","도시 이론가","비교 탐구"];
const entries=[
  ...Object.entries(lessons).map(([id,g])=>({id,name:planningConcepts[id as Concept].name,group:0,text:[g.hook,g.background,g.mechanism,g.example,contrasts[id as Concept],conceptGuides[id as Concept].definition].join(" ")})),
  ...Object.entries(studies).map(([id,g])=>({id,name:planningSources[id as Paper].name,group:1,text:g.read+" "+g.tryIt+" "+researchGuides[id as Paper].question})),
  ...[...topics,...thinkers].map((g,i)=>({id:"extra"+i,name:g.name,group:i<topics.length?2:3,text:g.body+" "+g.task})),
  ...caseIds.map(id=>{
    const g=comparisons[id];
    return {id,name:g.name,group:4,text:[g.title,g.lead,g.principle,...g.routes.flat(),g.limit,g.prompt].join(" ")};
  })
];
const WikiContext=createContext<(id?:string)=>void>(()=>{});
export function ReadTheory({id,children}:{id?:string;children:ReactNode}){
  const show=useContext(WikiContext);
  return <button type="button" className="read-theory" onClick={()=>show(id)}>{children}</button>;
}
export function CaseNotes({p,index}:{p:Editor["p"];index?:number}){
  const ids=caseIds.filter(id=>{
    const record=p.caseRecords[id];
    return record?.note.trim() && (index===undefined || record.strategy===index);
  });
  if(!ids.length)return null;
  return <aside className="case-notes">
    <strong>{index===undefined?"비교 탐구에서 내린 판단":"전략 "+(index+1)+"에 연결한 판단"}</strong>
    {ids.map(id=><div key={id}>
      <ReadTheory id={id}>{comparisons[id].name}</ReadTheory>
      <p>{p.caseRecords[id]?.note}</p>
    </div>)}
  </aside>;
}
function Check({quiz}:{quiz:Quiz}){
  const [q,a,b,answer,why]=quiz;
  const [choice,select]=useState<number>();
  return <section className="quiz"><h3>생각 확인</h3><p>{q}</p>
    {[a,b].map((value,i)=><button key={value} type="button" aria-pressed={choice===i} onClick={()=>select(i)}>{i===0?"가":"나"} · {value}</button>)}
    <p role="status">{choice!==undefined && <><b>{choice===answer?"정답 해설":"다시 생각할 점"}</b>{why}</>}</p>
  </section>;
}
function Source({url,children}:{url:string;children:ReactNode}){
  return <a href={url} target="_blank" rel="noreferrer">{children} ↗</a>;
}
function Article({id,p,change}:Editor & {id:string}){
  const c=id as Concept,s=id as Paper;
  if(Object.hasOwn(comparisons,id)){
    return <ComparisonLab id={id as CaseId} p={p} change={change}
      link={(key,label)=><ReadTheory key={key} id={key}>{label}</ReadTheory>}/>;
  }
  if(Object.hasOwn(lessons,c)){
    const g=lessons[c],guide=conceptGuides[c],example=cityCases[g.exampleId];
    const picked=p.theoryConcepts.includes(c);
    return <>
      <p className="wiki-lead">{guide.definition}</p>
      <button type="button" disabled={picked} onClick={()=>change({...p,theoryConcepts:[...p.theoryConcepts,c]})}>{picked?"비교표에 담긴 개념":"이 개념을 비교표에 담기"}</button>
      <h3>{g.hook}</h3><p>{g.background}</p>
      <ConceptFigure k={c}/>
      <h3>개념 해설</h3><p>{g.mechanism}</p>
      <h3>{example.title}</h3><p>{g.example}</p>
      <Source url={example.url}>{example.institution} 자료 · {example.language}</Source>
      <h3>판단에 필요한 조건</h3><p>{guide.distinction}</p><p>{g.dilemma}</p>
      <section className="case-contrast">
        <h3>같은 장소, 다른 질문</h3>
        <p>{contrasts[c]}</p>
        <ReadTheory id={g.pair}>{planningConcepts[g.pair].name} 함께 읽기</ReadTheory>
      </section>
      <Check quiz={g.quiz}/>
      <h3>내 도시에서 확인하기</h3><p>{guide.question}</p>
      <ul>{guide.points.map(x=><li key={x}>{x}</li>)}</ul>
      <p className="wiki-note">{planningConcepts[c].textbook}</p>
      <div className="wiki-links">{caseIds.filter(key=>comparisons[key].concepts.includes(c)).map(key=>
        <ReadTheory key={key} id={key}>비교 탐구 · {comparisons[key].name}</ReadTheory>)}<ReadTheory id={g.paper}>함께 읽기 · {planningSources[g.paper].name}</ReadTheory></div>
    </>;
  }
  if(Object.hasOwn(studies,s)){
    const guide=researchGuides[s],study=studies[s],paper=planningSources[s];
    const picked=p.theorySources.includes(s);
    return <>
      <p className="wiki-lead">{guide.question}</p>
      <button type="button" disabled={picked} onClick={()=>change({...p,theorySources:[...p.theorySources,s]})}>{picked?"비교표에 담긴 연구":"이 연구를 비교표에 담기"}</button>
      <h3>어떤 방법으로 연구했을까?</h3><p>{guide.method}</p>
      <h3>연구 해설</h3><p>{study.read}</p>
      <details><summary>핵심 내용 세 가지</summary><ul>{guide.findings.map(x=><li key={x}>{x}</li>)}</ul></details>
      <h3>이 연구로 어디까지 알 수 있을까?</h3><p>{guide.limitation}</p>
      <h3>내 동네에서 조사하기</h3><p>{study.tryIt}</p>
      <Check quiz={study.quiz}/>
      <p className="wiki-note">수업용 해설 · DOI {paper.doi}</p><Source url={"https://doi.org/"+paper.doi}>논문 정보 확인</Source>
      <div className="wiki-links">
        {caseIds.filter(key=>comparisons[key].paper===s).map(key=>
          <ReadTheory key={key} id={key}>비교 탐구 · {comparisons[key].name}</ReadTheory>)}
        {s==="M"&&<ReadTheory id="P">공원의 면적과 질도 살펴보기</ReadTheory>}
        {s==="P"&&<ReadTheory id="M">15분 도시와 비교하기</ReadTheory>}
        {Object.entries(lessons).filter(([,g])=>g.paper===s).map(([key])=><ReadTheory id={key} key={key}>{planningConcepts[key as Concept].name}</ReadTheory>)}
      </div>
    </>;
  }
  const g=[...topics,...thinkers][Number(id.slice(5))];
  return <><p className="wiki-lead">{g.body}</p>
    <ConceptFigure k={g.link}/>
    <h3>이 관점으로 동네 읽기</h3><p>{g.task}</p>
    <Source url={g.url}>{g.source}</Source>
    <div className="wiki-links"><ReadTheory id={g.link}>연결 개념 · {planningConcepts[g.link].name}</ReadTheory></div>
  </>;
}
export function Library({p,change,children}:Editor & {children:ReactNode}){
  const dialog=useRef<HTMLDialogElement>(null),heading=useRef<HTMLHeadingElement>(null);
  const [trail,navigate]=useState<string[]>([]);
  const [query,search]=useState(""),[group,filter]=useState(0);
  const current=entries.find(e=>e.id===trail.at(-1));
  const term=query.trim().toLowerCase().replaceAll(/\s/g,"");
  const list=entries.filter(e=>term?(e.name+" "+e.text).toLowerCase().replaceAll(/\s/g,"").includes(term):e.group===group);
  function display(next:string[]){
    navigate(next);
    if(!dialog.current?.open)dialog.current?.showModal();
    requestAnimationFrame(()=>{if(dialog.current)dialog.current.scrollTop=0;heading.current?.focus({preventScroll:true});});
  }
  function show(id?:string){
    if(id==="comparison-index"){search("");filter(4);display([]);return;}
    if(!dialog.current?.open){search("");filter(entries.find(e=>e.id===id)?.group??0);}
    display(id?[...(dialog.current?.open?trail:[]),id]:[]);
  }
  return <WikiContext.Provider value={show}>{children}
    <dialog ref={dialog} aria-label="도시 이론 위키" className="city-wiki" onClose={()=>navigate([])}>
      <div className="wiki-bar">
        {current?<button type="button" onClick={()=>display(trail.slice(0,-1))}>← {trail.length>1?"이전 글":"목록"}</button>:<strong>도시 이론 위키</strong>}
        {trail.length>1&&<button type="button" onClick={()=>display([])}>전체 목록</button>}
        <button type="button" onClick={()=>dialog.current?.close()}>활동으로 돌아가기</button>
      </div>
      <div className="wiki-body">
        {current && <p className="wiki-note">{categories[current.group]}</p>}
        <h2 ref={heading} tabIndex={-1}>{current?.name||"나는 어떤 도시를 만들고 싶을까?"}</h2>
        {current?<Article key={current.id} id={current.id} p={p} change={change}/>:<>
          <input aria-label="위키 전체 검색" type="search" placeholder="공원, 도시 이미지, 제인 제이콥스…" value={query} onChange={e=>search(e.target.value)}/>
          <div className="wiki-links">{categories.map((name,i)=><button key={name} type="button" aria-pressed={!term&&group===i} onClick={()=>{filter(i);search("");}}>{name} {entries.filter(e=>e.group===i).length}</button>)}</div>
          {term && <p role="status">{list.length?"검색 결과 "+list.length+"건":"검색 결과가 없습니다. 다른 낱말로 검색하세요."}</p>}
          {group===4&&!term&&<p className="wiki-note">조건을 바꿔 가며 자료를 비교하고 판단의 근거를 적으세요. 글쓰기 칸 아래에서 내 기록을 설계판의 전략과 연결할 수 있습니다.</p>}
          <div className="wiki-index">{list.map(e=><button type="button" key={e.id} onClick={()=>show(e.id)}><b>{e.name}{e.group===4 && p.caseRecords[e.id as CaseId]?.note.trim()?" · 기록 있음":""}</b>
            <span>{e.group===0?lessons[e.id as Concept].hook:e.group===1?researchGuides[e.id as Paper].question:e.group===4?comparisons[e.id as CaseId].title:e.text.match(/^.*?[.!?](?=\s|$)/)?.[0]??e.text}</span>
          </button>)}</div>
        </>}
      </div>
    </dialog>
  </WikiContext.Provider>;
}
