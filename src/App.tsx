import {
  useState,
  useEffect,
  useRef,
  useMemo,
  useDeferredValue,
  useCallback,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import {
  blankDocument as emptyDocument,
  startTabActivity,
  endTabActivity,
  writeDocument,
  MAX_FILE_BYTES,
  FILE_SIZE_MESSAGE,
  parseActivityFile,
  activityFile,
  type PlanDocument as Draft,
} from "./storage";
import {
  newCityPlan,
  particle,
  planFields,
  strategyFields,
  planningConcepts,
  planningSources,
  cityDeclaration,
  planChecks,
  parkReady,
  strategySites,
  criteria,
  placementStatus,
  planReportSections,
  selectedSources,
  hasText,
  type CityPlan,
  type PlanField,
  type StrategyField,
  type Strategy,
  type PlanSection,
  type PlanView,
} from "./model";
import { makePlanBoard, makePlanReport, makePlanReportPages } from "./board";
import { createSaveQueue } from "./save-queue";
import CityMap from "./CityMap";
import BoardLayoutEditor from "./BoardLayoutEditor";
import {ConceptReading,ResearchReading} from "./LearningReading";
import {conceptGuides,researchGuides} from "./learning";
import ReferencePhoto, { ReferencePhotoView } from "./ReferencePhoto";
import { exampleFor, comparisonQuestions, type WritingExample } from "./examples";
import {PathPicker,Casebook,Analysis,Criterion,Revision,Review} from "./Inquiry";
import {Teacher,Transfer} from "./Classroom";
import "./style.css";
import "./inquiry.css";
import {Library,ReadTheory,CaseNotes} from "./CityWiki";
import {ParkLab} from "./ParkLab";

const sectionNames: Record<PlanSection, string> = {
  research: "① 개념·연구 검토",
  plans: "② 전략·배치",
  values: "가치·검토",
  brand: "브랜드",
  reflection: "공유·수정",
};
function TextField({
  name,
  label,
  value,
  max,
  onChange,
  short = false,
  help,
  example,
  questions,
  warning,
}: {
  name: string;
  label: string;
  value: string;
  max: number;
  onChange: (value: string) => void;
  short?: boolean;
  help?: string;
  example?: WritingExample;
  questions?: readonly string[];
  warning?: string;
}) {
  const id = "plan-" + name;
  const description = [questions && id+"-questions",warning && id+"-warning"].filter(Boolean).join(" ") || undefined;
  return (
    <div className="plan-field">
      <label htmlFor={id}>{label}</label>
      {questions && <ul className="writing-questions" id={id+"-questions"} aria-label="작성 질문">{questions.map(q=><li key={q}>{q}</li>)}</ul>}
      {short ? (
        <input
          id={id}
          data-field={name}
          aria-invalid={warning ? true : undefined}
          aria-describedby={description}
          value={value}
          maxLength={max}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <textarea
          id={id}
          data-field={name}
          aria-invalid={warning ? true : undefined}
          aria-describedby={description}
          value={value}
          maxLength={max}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {warning && <p className="field-warning" id={id+"-warning"}>{warning}</p>}
      {help && <small>{help}</small>}
      {example && (
        <details className="writing-example">
          <summary>작성 예시</summary>
          <p className="example-text">{example.text}</p>
          <p>{example.note}</p>
        </details>
      )}
    </div>
  );
}
type ComparisonColumn={id:string;title:string;values:ReactNode[];reading:ReactNode};
function ComparisonTable({label,rows,columns}:{label:string;rows:string[];columns:ComparisonColumn[]}) {
  if(!columns.length)return <p className="comparison-empty">위에서 항목을 고르면 비교표가 나타납니다.</p>;
  return <>
    <div className="wiki-links compare-links">{columns.map(c=><ReadTheory key={c.id} id={c.id}>{c.title} 해설</ReadTheory>)}</div>
    <div className="mobile-compare">{rows.map((row,i)=><details key={row} open={i===0}><summary>{row}</summary>{columns.map(c=><div key={c.id}><b>{c.title}</b><div>{c.values[i]}</div></div>)}</details>)}</div>
    <div className="comparison-scroll" tabIndex={0} role="region" aria-label={label+" · 좌우로 비교"}>
    <table className="comparison-table"><caption>{label}</caption><thead><tr><th scope="col">비교 항목</th>{columns.map(c=><th scope="col" key={c.id}>{c.title}</th>)}</tr></thead>
      <tbody>{rows.map((row,i)=><tr key={row}><th scope="row">{row}</th>{columns.map(c=><td key={c.id}>{c.values[i]}</td>)}</tr>)}
      <tr><th scope="row">상세 설명·사례</th>{columns.map(c=><td key={c.id}><details className="comparison-reading"><summary>{c.title} 자세히 보기</summary>{c.reading}</details></td>)}</tr></tbody>
    </table>
  </div></>;
}
function TheoryStart({p,change,field}:{p:CityPlan;change:(p:CityPlan)=>void;field:(key:PlanField,short?:boolean)=>ReactNode}) {
  const conceptColumns=p.theoryConcepts.map(key=>({id:key,title:planningConcepts[key].name,values:[conceptGuides[key].definition,conceptGuides[key].question,conceptGuides[key].distinction,planningConcepts[key].textbook],reading:<ConceptReading concept={key}/>}));
  const researchColumns=p.theorySources.map(key=>({id:key,title:planningSources[key].name,values:[researchGuides[key].question,researchGuides[key].method,<ul key="findings">{researchGuides[key].findings.map(t=><li key={t}>{t}</li>)}</ul>,researchGuides[key].application,researchGuides[key].limitation],reading:<ResearchReading source={key}/>}));
  return <div className="theory-start theory-comparison">
    <section className="research-concept">
      <h2>① 비교할 교과 개념 고르기</h2>
      <fieldset className="comparison-choices"><legend>두 가지 이상 선택 (예시 · 접근성, 공간 정의)</legend>{Object.entries(planningConcepts).map(([key,c])=><label key={key}><input type="checkbox" checked={p.theoryConcepts.includes(key as keyof typeof planningConcepts)} onChange={e=>change({...p,theoryConcepts:e.target.checked?[...p.theoryConcepts,key as keyof typeof planningConcepts]:p.theoryConcepts.filter(k=>k!==key)})}/><span>{c.name}</span></label>)}</fieldset>
      <ComparisonTable label="교과 개념 비교" rows={["개념의 뜻","설계에서 살필 질문","구분해서 이해할 점","교과서 연결"]} columns={conceptColumns}/>
    </section>
    <section className="research-source">
      <h2>② 관련 연구 읽기{p.parkLesson?" · 공원 비교 수업 필수":p.path==="basic"?" · 선택":""}</h2>
      <fieldset className="comparison-choices"><legend>개념과 관련 있는 연구를 고르세요.</legend>{Object.entries(planningSources).map(([key,c])=><label key={key}><input type="checkbox" checked={p.theorySources.includes(key as keyof typeof planningSources)} onChange={e=>change({...p,theorySources:e.target.checked?[...p.theorySources,key as keyof typeof planningSources]:p.theorySources.filter(k=>k!==key)})}/><span>{c.name}</span></label>)}</fieldset>
      <ComparisonTable label="연구 관점 비교" rows={["연구 질문","연구의 성격","핵심 내용","내 설계에 적용할 점","적용의 한계"]} columns={researchColumns}/>
    </section>
    <section className="comparison-notes">
      <h2>③ 두 관점은 무엇을 다르게 볼까?</h2><p className="tiny">두 동네 모두 공원까지 걸어서 10분이 걸린다. 가는 길에 어떤 장벽이 있을까? 어느 동네 주민이 더 불리할까? 앞의 질문은 접근성, 뒤의 질문은 공간 정의와 관련이 있다.</p>
      <p>{p.parkLesson?"접근성과 공간 정의를 비교하세요.":"선택한 개념 중 두 가지를 비교하세요."} 두 개념의 이름을 밝히고 아래 세 칸에 한 문장씩 적으세요.</p>
      {field("theoryCommon")}{field("theoryTension")}{field("theoryPriority")}
    </section>

  </div>;
}
function CriteriaStart({p,field}:{p:CityPlan;field:(key:PlanField,short?:boolean)=>ReactNode}) {
  return <div className="theory-start criteria-start">
    <section className="comparison-recap" aria-label="앞에서 비교한 내용">
      <h2>이론 비교 돌아보기</h2>
      <CaseNotes p={p}/>
      <dl>{(["theoryCommon","theoryTension","theoryPriority"] as const).map(key=><div key={key}><dt>{planFields[key].label}</dt><dd>{p[key] || "미작성"}</dd></div>)}</dl>
    </section>
    <section className="good-city-definition">
      <span className="kicker">나의 기준</span><h2>어떤 도시에서 살고 싶을까?</h2>
      <p className="tiny">‘걷기 편한 도시’를 설계했다면 구상도에서 무엇을 확인할까? 집에서 생활시설까지 길이 끊기지 않고 이어지는지 살펴볼 수 있다.</p>
      {p.firstIdea && <aside className="idea-quote"><strong>나의 첫 생각</strong><p>{p.firstIdea}</p></aside>}
      {p.parkNote && <p className="idea-quote">공원 실험에서 확인한 점 · {p.parkNote}</p>}
      {field("goodCity")}{field("goodCityReason")}
      {(p.firstIdea||p.parkLesson||p.ideaChange) && field("ideaChange")}
      <p>한 줄에 한 가지씩 적으세요. 설계판에서 전략마다 기준을 고를 수 있습니다.</p>
      {field("goodCityCriteria")}<span role="status">서로 다른 기준 {criteria(p).length}개{criteria(p).length===1?" · 기준이 하나여도 다음 단계로 넘어갈 수 있습니다. 제출 전에는 한 가지 더 적으세요.":""}</span>
    </section>
  </div>;
}
function GoodCityCriteria({p}:{p:CityPlan}) {
  if(!p.goodCity.trim())return null;
  return <details className="good-city-reminder"><summary>내가 세운 좋은 도시의 기준</summary><p>{p.goodCity}</p>{p.goodCityCriteria && <p>{p.goodCityCriteria}</p>}</details>;
}
function PlanEditor({
  p,
  change,
  field,
}: {
  p: CityPlan;
  change: (p: CityPlan) => void;
  field: (key: PlanField, short?: boolean) => ReactNode;
}) {
  const i = p.selectedPlan,
    s = p.plans[i];
  const strategyField = (key: StrategyField, short = false) => (
    <TextField
      key={key}
      name={`plans.${i}.${key}`}
      label={strategyFields[key].label}
      max={strategyFields[key].max}
      value={s[key]}
      short={short}
      onChange={(value) => updateStrategy({ [key]: value })}
      example={exampleFor(`plans.${i}.${key}`, s.source)}
    />
  );
  function updateStrategy(patch: Partial<Strategy>) {
    change({
      ...p,
      plans: p.plans.map((plan, index) => (index === i ? { ...plan, ...patch } : plan)),
    });
  }
  return (
    <>
      <nav className="plan-section-tabs" aria-label="설계판에서 작성할 부분">
        {Object.entries(sectionNames).map(([key, label]) => (
          <button
            type="button"
            key={key}
            aria-pressed={p.section === key}
            onClick={() => change({ ...p, section: key as PlanSection })}
          >
            {label}
          </button>
        ))}
      </nav>
      {p.section === "research" && (
        <>
          <div className="plan-number-tabs">
            {[0, 1, 2].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={n === i}
                onClick={() => change({ ...p, selectedPlan: n })}
              >
                전략 {n + 1}
              </button>
            ))}
          </div>
          <h2>전략 {i + 1}의 근거는 무엇일까?</h2><p className="tiny">전략마다 교과 개념을 하나씩 고르세요. {p.path==="advanced"?"심화 탐구에서는 전략 한 가지 이상에 연구를 연결하세요.":"기본 탐구에서는 연구를 생략할 수 있습니다."} 연구를 고르면 적용 방법과 한계도 적으세요.</p>
          <div className="research-layout">
          <section className="research-concept">
            <h3>교과 개념</h3>
            <label htmlFor="planning-concept">적용할 개념</label>
            <select
              id="planning-concept"
              value={s.concept}
              onChange={(e) => updateStrategy({ concept: e.target.value as Strategy["concept"] })}
            >
              <option value="">개념 선택</option>
              {Object.entries(planningConcepts).map(([key, c]) => (
                <option key={key} value={key}>
                  {c.name}
                </option>
              ))}
            </select>
            {s.concept && <ConceptReading concept={s.concept}/>}
          </section>
          <section className="research-source" key={"source-" + i}>
            <h3>연구 근거</h3>
            <label htmlFor="planning-source">참고할 자료</label>
            <select
              id="planning-source"
              value={s.source}
              onChange={(e) => updateStrategy({ source: e.target.value as Strategy["source"] })}
            >
              <option value="">자료 선택</option>
              {Object.entries(planningSources).map(([key, source]) => (
                <option key={key} value={key}>
                  {source.name}
                </option>
              ))}
            </select>
            {s.source && <ResearchReading source={s.source}/>}
            {(s.source || s.learning || s.limit) && (
              <>
                {!s.source && <p role="status">이 메모는 활동 파일에 남습니다. 보고서에 싣고 싶다면 연구를 다시 고르세요. 메모가 필요 없으면 두 칸을 비우세요.</p>}
                {strategyField("learning")}
                {strategyField("limit")}
              </>
            )}
          </section>
          </div>
          <button className="plan-primary research-next" type="button" onClick={() => change({ ...p, section: "plans" })}>전략과 배치 작성 →</button>
        </>
      )}
      {p.section === "plans" && <>
        <h2>전략 {i + 1} · 무엇을 어디에 왜 놓을까?</h2>
        <p className="tiny">한 전략에는 한 가지 배치 계획을 적으세요. 예를 들어 차가 없는 주민도 걸어갈 수 있도록 생활시설을 주거지 옆에 둘 수 있습니다.</p>
        <div className="plan-number-tabs">{[0,1,2].map(n => <button key={n} type="button" aria-pressed={n === i} onClick={() => change({...p, selectedPlan:n})}>전략 {n+1}</button>)}</div>
        <Criterion p={p} change={change}/>
        <CaseNotes p={p} index={i}/>
        <ReadTheory id="comparison-index">비교 탐구에서 전략의 근거 찾기</ReadTheory>
        {strategyField("action", true)}
        {strategyField("place")}
        {strategyField("reason")}
        <button type="button" className="plan-primary" onClick={() => document.getElementById("city-placement-tools")?.focus()}>구상도에 시설 놓기 ↑</button>
        {" "}<button type="button" onClick={() => change({...p,section:"research"})}>이 전략에 개념과 연구 연결</button>
      </>}
      {p.section === "values" && (
        <>
          <h2>이 계획은 누구에게 도움이 되고, 누구에게 부담이 될까?</h2>
          <ReadTheory id="weights">가중치를 바꾸며 두 동네 비교하기</ReadTheory>
          {field("values")}
          <p className="tiny">중심가에 큰 공원 하나를 조성할 수도, 두 동네에 작은 공원을 하나씩 조성할 수도 있다. 각 안에서 공원을 이용하기 편한 주민은 누구일까?</p>
          {field("tradeoff")}
          {field("check")}
        </>
      )}
      {p.section === "brand" && (
        <>
          <h2>도시의 어떤 특징을 이름과 상징에 담을까?</h2>
          {field("slogan", true)}
          {field("keywords", true)}
          {field("mark", true)}
          <p className="tiny">슬로건에 담은 약속을 구상도의 어느 장소에서 확인할 수 있을까?</p>
          {field("meaning")}
          <ReadTheory id="image">야시장 사례로 브랜드 점검하기</ReadTheory>
          <details className="brand-theory"><summary>브랜드의 개념과 연구 살펴보기</summary><ConceptReading concept="branding"/><ResearchReading source="K"/></details>
        </>
      )}
      {p.section === "reflection" && (
        <>
          <h2>친구의 의견을 듣고 무엇을 바꾸거나 유지할까?</h2>
          <Revision p={p} change={change}/>
          {field("feedback")}
          {field("revision")}
        </>
      )}
    </>
  );
}
function Report({
  p,
  edit,
}: {
  p: CityPlan;
  edit: (section: PlanSection | "theory" | "criteria" | "intro" | "reference", plan?: number) => void;
}) {
  const sections = planReportSections(p, true);
  return (
    <article className="plan-document">
      <p className="kicker">도시 한 장 · 나의 도시 계획</p>
      <h1>{p.city || "나의 도시"} 계획 보고서</h1>
      {sections.map((section, i) => (
        <section className="report-section" key={section.title}>
          <h2>
            {i + 1}. {section.title}
          </h2>
          {i === 0 && <button type="button" onClick={()=>edit("criteria")}>나의 기준 수정</button>}
          {i === 1 && <ReferencePhotoView plan={p} />}
          {i === 3 ? (
            <>
              {p.plans.map((s, n) => (
                <section className="report-strategy" key={n}>
                  <h3>
                    전략 {n + 1}
                    {s.action ? " · " + s.action : ""}
                  </h3>
                  {s.criterion && <p>설계 기준 · {s.criterion}</p>}
                  {strategySites(p,n).length>0 && <p>관련 시설 · {strategySites(p,n).join(", ")}</p>}
                  {[s.place, s.reason].map((value, k) =>
                    value.trim() ? (
                      <p key={k}>{value}</p>
                    ) : (
                      <p className="missing" key={k}>
                        {k === 0 ? "배치할 위치와 연결 방법" : "선택한 이유"} · 미작성
                      </p>
                    ),
                  )}
                  {s.concept && (
                    <p className="tiny">적용한 교과 개념 · {planningConcepts[s.concept].name}</p>
                  )}
                  {s.source && (
                    <>
                      <p className="tiny">참고한 연구 · {planningSources[s.source].name}</p>
                      <p>{s.learning || "연구 적용 방법 미작성"}</p>
                      <p>{s.limit || "적용의 한계 미작성"}</p>
                    </>
                  )}
                  <button type="button" onClick={() => edit("plans", n)}>
                    이 전략 수정
                  </button>
                </section>
              ))}
              <CityMap plan={p} readOnly />
              {p.placementReview.trim() && <p><strong>구상도 점검 ·</strong> {p.placementReview}</p>}
            </>
          ) : (
            <>
              {section.paragraphs.some(hasText) ? (
                section.paragraphs.filter(hasText).map((value, n) => <p key={n}>{value}</p>)
              ) : (
                <p className="missing">미작성</p>
              )}
              <button
                type="button"
                onClick={() =>
                  edit(
                    (["theory", "reference", "intro", "plans", "values", "brand", "reflection"] as const)[i],
                  )
                }
              >
                내용 수정
              </button>
            </>
          )}
        </section>
      ))}
      <footer className="report-sources">
        {selectedSources(p).map((id) => (
          <p key={id}>
            {planningSources[id].name} · DOI {planningSources[id].doi}
          </p>
        ))}
        {!p.operation && <p>이 보고서는 도시를 짓기 전의 계획입니다. 도시를 운영한 뒤 계획과 결과를 비교하세요.</p>}
      </footer>
    </article>
  );
}

const readingPreference = "my-city-hanjang:large-text";
function useLargeText() {
  const [large,setLarge] = useState(() => {
    try { return localStorage.getItem(readingPreference) === "1"; }
    catch { return false; }
  });
  function toggle() {
    setLarge(!large);
    try {
      if (large) localStorage.removeItem(readingPreference);
      else localStorage.setItem(readingPreference,"1");
    } catch { /* Keep the choice for this session if storage is unavailable. */ }
  }
  return [large,toggle] as const;
}

export default function CityStudio() {
  const [session, setSession] = useState<number | null>(0);
  useEffect(() => {
    // Do not let a back/forward cache entry bring back the previous student's DOM.
    function hide(e: PageTransitionEvent) {
      if (e.persisted) flushSync(() => setSession(null));
    }
    function show(e: PageTransitionEvent) {
      if (e.persisted) setSession(1);
    }
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", show);
    return () => {
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", show);
    };
  }, []);
  // Remount the entire activity, including pending imports, dialogs and undo history.
  return session === null ? null :
    <Activity key={session} initialEntry={session === 0} onEnd={() => setSession(session + 1)} />;
}

function Activity({initialEntry, onEnd}: {initialEntry: boolean; onEnd: () => void}) {
  const [large,toggleLarge] = useLargeText();
  const [hasDraft,setHasDraft] = useState(false);
  const [invalid,setInvalid] = useState<PlanField | null>(null);
  const [envelope, setEnvelope] = useState<Draft>(emptyDocument),
    [initial] = useState(newCityPlan),
    [ready, setReady] = useState(false),
    [dirty, setDirty] = useState(false),
    [saving, setSaving] = useState(0),
    [exporting, setExporting] = useState(false),
    [activityId, setActivityId] = useState(0),
    [strategyCount, setStrategyCount] = useState(1),
    [message, setMessage] = useState("저장한 기록을 불러오는 중…"),
    [error, setError] = useState(false);
  const latest = useRef(envelope),
    revision = useRef(0),
    exportLock = useRef(false);
  const importInput = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<Draft | null>(null);
  const exitDialog = useRef<HTMLDialogElement>(null);
  const ended = useRef(false);
  const [queue] = useState(() => createSaveQueue<Draft>(async snapshot => {
    if (!ended.current) await writeDocument(snapshot);
  }));
  const p = envelope.planning || initial,
    checks = planChecks(p).filter(c=>!c.optional),
    done = checks.filter((c) => c.done).length;
  const deferred = useDeferredValue(p),
    board = useMemo(() => (deferred.view === "board" ? makePlanBoard(deferred) : null), [deferred]);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => startTabActivity(initialEntry))
      .then((saved) => {
        const draft = saved ?? emptyDocument();
        if (!active) return;
        latest.current = draft;
        setEnvelope(draft);
        setReady(true);
        setHasDraft(!!saved);
        setMessage(saved ? "저장한 활동을 불러왔습니다." : "새 활동입니다. 이어 쓰려면 ‘활동 파일 열기’를 누르세요.");
      })
      .catch((e) => {
        if (active) {
          setError(true);
          setMessage(e instanceof Error ? e.message : "저장한 기록을 불러오지 못했습니다.");
        }
      });
    return () => {
      active = false;
      ended.current = true;
    };
  }, [initialEntry]);
  function finishActivity() {
    try {
      endTabActivity();
    } catch {
      setError(true);
      setMessage("임시 저장을 정리할 수 없습니다. 활동 파일을 보관하고 이 탭을 닫으세요.");
      exitDialog.current?.close();
      return;
    }
    ended.current = true;
    onEnd();
    window.scrollTo(0, 0);
  }
  function change(next: CityPlan) {
    if (ended.current) return;
    setInvalid(null);
    const d = { ...latest.current, planning: next };
    revision.current++;
    latest.current = d;
    setEnvelope(d);
    setDirty(true);
    setError(false);
    setMessage("작성 중 · 잠시 후 자동 저장");
  }
  function show(view: PlanView) {
    requestAnimationFrame(()=>window.scrollTo(0,0));
    change({ ...p, view, started: p.started || ["design", "report", "board"].includes(view) });
  }
  const save = useCallback(
    async (snapshot: Draft, writingRevision: number) => {
      setSaving((n) => n + 1);
      try {
        await queue.enqueue(snapshot);
        if (writingRevision === revision.current) {
          setHasDraft(true);
          setDirty(false);
          setError(false);
          setMessage("이 탭에 임시 저장했습니다.");
        }
        return true;
      } catch (e) {
        setError(true);
        setMessage(e instanceof Error ? e.message : "자동 저장에 실패했습니다. ‘활동 파일 저장’을 눌러 작성한 내용을 보관하세요.");
        return false;
      } finally {
        setSaving((n) => Math.max(0, n - 1));
      }
    },
    [queue],
  );
  useEffect(() => {
    if (!ready || !dirty || exporting) return;
    const timer = setTimeout(
      () => void save(structuredClone(latest.current), revision.current),
      1000,
    );
    return () => clearTimeout(timer);
  }, [envelope, dirty, ready, exporting, save]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const field = (key: PlanField, short = false) => (
    <TextField
      key={key}
      name={key}
      value={p[key]}
      label={planFields[key].label}
      warning={invalid===key ? missingText(key) : undefined}
      max={planFields[key].max}
      short={short}
      example={exampleFor(key)}
      questions={p.path==="basic"?comparisonQuestions[key]?.slice(0,1):comparisonQuestions[key]}
      onChange={(value) => change({ ...(latest.current.planning || initial), [key]: value })}
    />
  );
  function missingText(key:PlanField) {
    if (key==="modelCity") return "참고할 모델 도시의 이름을 적어 주세요.";
    if (key==="ideaChange") return "처음 생각이 달라졌거나 그대로인 이유를 적으세요.";
    if (key==="goodCityCriteria") return "구상도에서 확인할 기준을 적으세요. 제출하려면 서로 다른 기준이 두 가지 이상 필요합니다.";
    const label=planFields[key].label;
    return label+particle(label,"을","를")+" 적어 주세요.";
  }
  function showMissing(key:PlanField) {
    setInvalid(key);
    setError(true);
    setMessage(missingText(key));
    document.getElementById("plan-"+key)?.focus();
  }
  function begin() {
    const missing = (["city", "audience", "problem", "promise"] as const).find(
      (key) => !p[key].trim(),
    );
    if (missing) {
      showMissing(missing);
      return;
    }
    requestAnimationFrame(()=>window.scrollTo(0,0));
    change({ ...p, view: "design", section: "plans" });
  }
  function edit(section: PlanSection | "theory" | "criteria" | "intro" | "reference", index = 0) {
    requestAnimationFrame(()=>document.querySelector(section==="plans" || section==="research" || section==="values" || section==="brand" || section==="reflection"?".plan-editor":".page-heading")?.scrollIntoView({block:"start"}));
    if (section === "theory" || section === "criteria" || section === "intro" || section === "reference") show(section);
    else change({ ...p, view: "design", section, selectedPlan: index });
  }
  function downloadActivity() {
    try {
      const snapshot = structuredClone(latest.current);
      const blob = new Blob([activityFile(snapshot)], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob),
        link = document.createElement("a");
      link.href = url;
      link.download =
        (snapshot.planning.city || "나의 도시").replace(/[\\/:*?"<>|]/g, "_") + "_활동.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setError(false);
      setMessage("활동 파일 다운로드를 요청했습니다. 다른 기기에서 이 파일을 열면 이어서 쓸 수 있습니다.");
    } catch (e) {
      setError(true);
      setMessage(e instanceof Error ? e.message : "활동 파일을 만들지 못했습니다.");
    }
  }
  async function pickFile(file?: File) {
    if (!file) return;
    try {
      if (file.size > MAX_FILE_BYTES) throw Error(FILE_SIZE_MESSAGE);
      const parsed = parseActivityFile(await file.text());
      if (parsed.planning.referenceImage) {
        const image = new Image();
        await new Promise<void>((resolve, reject) => {
          image.onload = () => resolve();
          image.onerror = () =>
            reject(Error("활동 파일에 담긴 참고 사진을 읽지 못했습니다. 원본 파일을 확인하세요."));
          image.src = parsed.planning.referenceImage;
        });
      }
      setPendingImport(parsed);
    } catch (e) {
      setError(true);
      setMessage(e instanceof Error ? e.message : "활동 파일을 읽지 못했습니다.");
    } finally {
      if (importInput.current) importInput.current.value = "";
    }
  }
  async function importActivity() {
    if (!pendingImport || exportLock.current) return;
    exportLock.current = true;
    setExporting(true);
    revision.current++;
    try {
      const next = structuredClone(pendingImport);
      await queue.enqueue(next);
      latest.current = next;
      setEnvelope(next);
      setStrategyCount(1);
      setActivityId(id=>id+1);
      setDirty(false);
      setReady(true);
      setPendingImport(null);
      setHasDraft(true);
      setInvalid(null);
      setError(false);
      setMessage("활동 파일을 불러왔습니다. 이 탭에서 이어서 작성할 수 있습니다.");
    } catch (e) {
      setError(true);
      setMessage(
        e instanceof Error
          ? e.message
          : "파일을 불러오지 못했습니다. 작성 중인 내용은 그대로 남아 있습니다.",
      );
    } finally {
      exportLock.current = false;
      setExporting(false);
    }
  }
  async function download(kind: "png" | "svg" | "pdf",mode:"plan"|"reflection"|"lesson"="plan") {
    if (exportLock.current || !ready) return;
    const current = latest.current.planning;
    if (mode==="plan" && current.referenceImage && !current.referenceSource.trim()) {
      change({ ...current, view: "reference" });
      setError(true);
      setMessage("‘모델 도시’에서 사진·지도 출처를 먼저 적으세요.");
      setTimeout(() => {
        const input = document.getElementById("reference-source");
        input?.focus();
        input?.scrollIntoView({ block: "center" });
      }, 0);
      return;
    }
    exportLock.current = true;
    setExporting(true);
    let svgUrl = "";
    try {
      const snapshot = structuredClone(latest.current),
        rev = revision.current;
      if (!(await save(snapshot, rev))) return;
      const report=snapshot.planning.view==="report";
      const documentForImage=()=>report?makePlanReport(snapshot.planning):makePlanBoard(snapshot.planning);
      let blob: Blob;
      if(kind === "pdf" && (report || mode==="lesson")){
        const {reportPDF}=await import("./pdf-export");
        blob=await reportPDF(makePlanReportPages(snapshot.planning,mode));
      } else if (kind === "svg") blob = new Blob([documentForImage().svg], { type: "image/svg+xml;charset=utf-8" });
      else {
        const document=documentForImage();
        await window.document.fonts.ready;
        svgUrl = URL.createObjectURL(
          new Blob([document.svg], { type: "image/svg+xml;charset=utf-8" }),
        );
        const image = new Image();
        await new Promise<void>((resolve, reject) => {
          image.onload = () => resolve();
          image.onerror = () =>
            reject(Error("이미지를 만들지 못했습니다. ‘SVG 원본 저장’을 선택하세요."));
          image.src = svgUrl;
        });
        const canvas = window.document.createElement("canvas");
        const scale=Math.min(1, 24000/document.height, Math.sqrt(16000000/(document.width*document.height)));
        canvas.width = Math.floor(document.width*scale);
        canvas.height = Math.floor(document.height*scale);
        const context = canvas.getContext("2d");
        if (!context) throw Error("이 기기에서 이미지를 만들지 못했습니다. ‘SVG 원본 저장’을 선택하세요.");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        if(kind === "pdf") {
          const {canvasPDF}=await import("./pdf-export");
          blob=canvasPDF(canvas);
        } else blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(
            (value) =>
              value
                ? resolve(value)
                : reject(Error("PNG 파일을 만들지 못했습니다. ‘SVG 원본 저장’을 선택하세요.")),
            "image/png",
          ),
        );
      }
      const url = URL.createObjectURL(blob),
        link = window.document.createElement("a");
      link.href = url;
      link.download =
        (snapshot.planning?.city || "나의 도시").replace(/[\\/:*?"<>|]/g, "_") +
        (mode==="lesson" ? "_1차시_이론탐구." : mode==="reflection" ? "_설계성찰." : snapshot.planning.view === "report" ? "_계획보고서." : "_브랜드보드.") +
        kind;
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setError(false);
      setMessage(`${kind.toUpperCase()} 파일 다운로드를 요청했습니다. 브라우저의 다운로드 목록을 확인하세요.`);
    } catch (e) {
      setError(true);
      setMessage(
        e instanceof Error ? e.message : "파일을 만들지 못했습니다. 다시 시도하세요.",
      );
    } finally {
      if (svgUrl) URL.revokeObjectURL(svgUrl);
      exportLock.current = false;
      setExporting(false);
    }
  }
  const stageViews = ["theory", "criteria", "reference", "intro", "design", "report", "board"] as const;
  const stageLabels = ["이론 비교", "나의 기준", "모델 도시", "도시 선언", "도시 설계판", "계획 보고서", "브랜드 보드"];
  const stageIndex = stageViews.indexOf(p.view);
  const stageDone = [...checks.slice(0,4).map(c=>c.done),checks.slice(4).every(c=>c.done)];
  const stageHint = [
    p.parkLesson?"좋은 도시에 대한 첫 생각을 적으세요. 두 공원의 이용 조건을 바꿔 보고 두 연구의 관점에서 결과를 비교하세요.":"관심 주제에 맞는 개념 두 가지를 골라 비교하세요. 공원 사례로 탐구하려면 ‘공원 비교 수업 시작’을 누르세요.",
    "어떤 도시에서 살고 싶은지, 그 이유는 무엇인지 적으세요. 제출 전에는 구상도에서 확인할 기준을 두 가지 이상 정하세요.",
    "실제 도시 한 곳을 골라 사진이나 지도에서 찾은 특징을 적으세요. 자료를 첨부할 때는 출처도 적으세요.",
    "메모 네 칸을 채우면 설계를 시작할 수 있습니다. 제출 전에는 도시 선언문을 직접 쓰세요.",
    "전략 1에 시설을 어디에 왜 놓을지 적고, 구상도의 시설에 같은 번호를 붙이세요. 제출 전에는 세 전략에 각각 기준과 개념, 시설을 연결하세요.",
    "보고서에 쓴 배치 이유와 구상도가 맞는지 확인하세요. 파일을 저장한 뒤 선생님이 안내한 방법으로 제출하세요.",
    "‘완성 모습’에서 글과 그림이 겹치지 않는지 확인하세요. 보드를 한 장의 이미지로 받으려면 ‘PNG 이미지 저장’을 누르세요.",
  ][stageIndex];
  const visibleStrategies = Math.max(strategyCount, p.selectedPlan + 1, p.plans.reduce((n, s, i) => Object.values(s).some(Boolean) ? i + 1 : n, 1));
  return (
    <div className="city-plan-app" data-large={large}>
      <Library p={p} change={change}>
      <header className="city-head">
        <span className="city-wordmark">
          <span aria-hidden="true" className="wordmark-note" />도시 한 장</span>
        <button type="button" className="type-toggle" aria-pressed={large} onClick={toggleLarge}>
          <span aria-hidden="true">{large?"가−":"가+"}</span> 큰 글자
        </button>
        <div className="save-actions">
          <span role="status">{!ready ? "불러오는 중" : saving ? "저장 중…" : dirty ? "작성 중" : hasDraft ? "저장됨" : "새 활동"}</span>
          <button type="button" disabled={!ready || exporting} onClick={() => void save(structuredClone(latest.current), revision.current)}>지금 저장</button>
          <button type="button" disabled={!ready || exporting} onClick={downloadActivity}>활동 파일 저장</button>
          <button type="button" disabled={!ready || exporting} onClick={() => importInput.current?.click()}>활동 파일 열기</button>
          {ready && !exporting && <ReadTheory>이론 위키</ReadTheory>}
          {ready && <Teacher p={p} change={change}/>}
          <input ref={importInput} type="file" accept=".json,application/json" hidden onChange={(event) => void pickFile(event.target.files?.[0])} />
        </div>
      </header>
      <nav className="city-view-tabs" aria-label="활동 순서">
        {stageViews.map((view, i) => <button key={view} type="button" aria-label={stageLabels[i]} aria-description={stageDone[i] ? "작성 완료" : undefined} aria-current={p.view === view ? "step" : undefined} aria-pressed={p.view === view} disabled={!ready || exporting} onClick={() => show(view)}>
          <span className="stage-number">{stageDone[i] ? "✓" : i+1}</span><span>{stageLabels[i]}</span></button>)}
      </nav>
      <div className="tab-handoff">
        <span>이 탭에만 임시 저장됩니다. 닫거나 떠나기 전에 활동 파일을 받으세요.</span>
        <button type="button" disabled={exporting || !!saving} onClick={() => exitDialog.current?.showModal()}>활동 종료</button>
      </div>
      <dialog ref={exitDialog} className="tab-exit" aria-labelledby="tab-exit-title">
        <h2 id="tab-exit-title">이 탭의 활동을 종료할까요?</h2>
        <p>종료하면 이 탭의 임시 답안이 사라집니다. 이어서 쓰려면 활동 파일을 개인 보관 장소에 저장한 뒤 종료하세요.</p>
        <p>공용 기기에서는 다른 활동 탭도 각각 종료하고, 내려받은 파일이 기기에 남지 않도록 확인하세요.</p>
        {error && <p role="alert">{message}</p>}
        <button type="button" onClick={() => exitDialog.current?.close()}>취소</button>
        <button type="button" onClick={downloadActivity}>활동 파일 받기</button>
        <button type="button" className="plan-primary" onClick={finishActivity}>종료하고 새로 시작</button>
      </dialog>
      <div className={"city-save-message " + (error ? "save-error" : "")} role={error ? "alert" : "status"} aria-live="polite">
        {message}
        {!ready && error && <button type="button" onClick={() => location.reload()}>다시 불러오기</button>}
      </div>
      {pendingImport && <section className="activity-import" role="dialog" aria-label="활동 파일 불러오기">
        <h2>현재 활동을 파일 내용으로 바꾸시겠습니까?</h2>
        <p>{pendingImport.planning.city || "도시 이름 미작성"} · 불러오면 현재 작성 중인 내용이 바뀝니다. 필요한 내용은 먼저 파일로 저장하세요.</p>
        <button type="button" disabled={exporting} onClick={downloadActivity}>현재 내용 파일로 저장</button>
        <button type="button" className="plan-primary" disabled={exporting} onClick={() => void importActivity()}>파일 내용 불러오기</button>
        <button type="button" disabled={exporting} onClick={() => setPendingImport(null)}>취소</button>
      </section>}
      <main>
        <fieldset key={activityId} className="city-work" disabled={!ready || exporting}>
          <div className="page-heading">
            <div>
              <h1>{["도시를 계획하는 첫 장", "좋은 도시의 기준 세우기", "모델 도시에서 배울 점", "내 도시의 약속", p.city || "생각을 공간으로", "나의 도시 계획 보고서", "나의 도시, 한 장으로"][stageIndex]}</h1>
            </div>
            {(p.view === "report" || p.view === "board") && <div className="download-buttons">
              <button type="button" className="plan-primary" onClick={() => void download("png")}>{exporting ? "이미지 만드는 중…" : "PNG 이미지 저장"}</button>
              <button type="button" onClick={() => void download("pdf")}>PDF 저장</button>
              <button type="button" onClick={() => void download("svg")}>SVG 원본 저장</button>
              {p.view==="report" && <button type="button" onClick={()=>void download("pdf","reflection")}>구상도와 성찰 기록 PDF 저장</button>}
            </div>}
          </div>
          <p className="student-step-guide"><strong>지금 할 일</strong><span>{stageHint}</span></p>
          {p.view==="theory" && <><ParkLab p={p} change={change} initial={field("firstIdea")} note={field("parkNote")}/>
            {!p.parkLesson && <PathPicker p={p} change={change}/>}</>}
          {p.view==="reference" && <Casebook p={p} change={change}/>}
          {["report","board"].includes(p.view) && <Review p={p} edit={edit}/>}
          {p.view==="report" && <Transfer p={p} change={change}/>}
          {p.view === "theory" && <TheoryStart p={p} change={change} field={field} />}
          {p.view === "criteria" && <><button type="button" className="criteria-back" onClick={()=>show("theory")}>← 이론 비교 수정</button><CriteriaStart p={p} field={field}/></>}
          {(["reference","intro","design"] as string[]).includes(p.view) && <GoodCityCriteria p={p} />}
          {p.view === "reference" && <div className="reference-workbench">
            <section className="photo-paper">
              <ReferencePhoto plan={p} onChange={change} disabled={!ready || exporting} />
            </section>
            <div className="note-stack">
              <section className="sticky-note note-lilac">{field("modelCity", true)}{field("modelReason")}</section>
              <section className="sticky-note note-blue">{field("modelLearn")}</section>
              <section className="sticky-note note-green">{field("modelAdapt")}</section>
            </div>
          </div>}
          {p.view === "intro" && <div className="declaration-workbench">
            <section className="sticky-note note-white">{field("city", true)}</section>
            <section className="sticky-note note-green">{field("audience", true)}</section>
            <section className="sticky-note note-pink">{field("problem")}</section>
            <section className="sticky-note note-blue">{field("promise")}</section>
            <section className="declaration-preview">
              {field("declaration")}
              <p className="tiny">누구의 어떤 불편을 줄이고, 어떤 생활을 가능하게 할까? 선언문을 쓰기 전에는 보고서와 브랜드 보드에 메모가 ‘자동 초안’으로 표시됩니다.</p>
              <details><summary>메모로 만든 자동 초안 보기</summary><p>{cityDeclaration({...p,declaration:""}) || "메모 네 칸을 모두 채우면 초안이 나타납니다."}</p></details>
            </section>
          </div>}
          {p.view === "design" && <>
            <div className={"design-columns" + (p.section === "research" ? " research-first" : "")}>
              {p.section !== "research" && <div className="design-left">
                <section className="map-paper">
                  <div className="paper-heading">
                    <h2>도시 구상도</h2>
                    <span>연습용 5 × 4</span>
                  </div>
                  <p className="tiny">구상도에는 시설의 위치와 도로 연결을 표시한다. 실제 거리와 이동 시간은 별도로 조사해야 한다.</p>
                  <CityMap plan={p} onChange={change} disabled={!ready || exporting} />
                  <Analysis p={p}/>
                  <section className="placement-review" aria-label="공간 구상도 점검">
                    <h3>③ 시설 배치가 전략의 목적에 맞을까?</h3>
                    <p>예시 · 전략 1에서 계획한 대로 주거지와 생활시설을 길로 이었다. 걸어서 몇 분이 걸리는지는 더 조사해야 한다.</p>
                    {field("placementReview")}
                    <p className="tiny" data-placement-status role="status">{placementStatus(p) || "배치 점검 기록을 작성했습니다."}</p>
                  </section>
                </section>
                <div className="strategy-notes" aria-label="전략 메모">{p.plans.slice(0, visibleStrategies).map((strategy, i) => <button type="button" className={"strategy-summary note-" + ["green", "pink", "blue"][i]} aria-pressed={p.section === "plans" && p.selectedPlan === i} key={i} onClick={() => change({ ...p, section: "plans", selectedPlan: i })}>
                  <span>전략 0{i + 1}</span>
                  <b>{strategy.action || "새 전략 메모"}</b>
                </button>)}
                  {visibleStrategies < 3 && <button type="button" className="add-strategy" onClick={() => { setStrategyCount(visibleStrategies + 1); change({ ...p, section: "plans", selectedPlan: visibleStrategies }); }}>＋ 전략 메모 붙이기</button>}
                </div>
              </div>}
              <section className={"plan-editor editor-" + p.section}>
                <PlanEditor p={p} change={change} field={field} />
              </section>
            </div>
            <Review p={p} edit={edit}/>
            <details className="completion-details">
              <summary>작성 확인 · {done}/{checks.length}</summary>
              <div className="plan-checks">{checks.map(c => <span key={c.name} data-done={c.done}>{c.done ? "✓" : "○"} {c.name}</span>)}</div>
            </details>
          </>}
          {(p.view === "report" || p.view === "board") && !!placementStatus(p) && (
            <aside className="placement-review" aria-label="출력 전 공간 구상도 확인">
              <strong>출력 전 확인 · 공간 구상도 미완료</strong>
              <p>{placementStatus(p)} 지금 저장하면 작성 중인 내용까지만 파일에 담깁니다.</p>
              <button type="button" onClick={() => edit("plans")}>공간 구상도 다시 확인</button>
            </aside>
          )}
          <div className="student-step-next">
            {p.view === "theory" && <button className="plan-primary" type="button" onClick={()=>{
              if(!parkReady(p)){
                setError(true);setMessage("첫 생각과 실험 기록을 적으세요. 개념은 접근성과 공간 정의, 연구는 Moreno 외와 Rigolon의 두 편을 선택하세요.");
                const target=!p.firstIdea.trim()?"#plan-firstIdea":!p.parkNote.trim()?"#plan-parkNote":".lab-work > button";
                document.querySelector<HTMLElement>(target)?.focus();return;
              }
              if(p.theoryConcepts.length<2){setError(true);setMessage("비교할 교과 개념을 두 가지 이상 고르세요.");document.querySelector<HTMLInputElement>(".comparison-choices input")?.focus();return;}
              const missing=(["theoryCommon","theoryTension","theoryPriority"] as const).find(key=>!p[key].trim());
              if(missing){showMissing(missing);return;}
              show("criteria");
            }}>비교를 바탕으로 나의 기준 정리 →</button>}
            {p.view==="criteria" && <button type="button" onClick={()=>void download("pdf","lesson")}>1차시 탐구 PDF 저장</button>}
            {p.view === "criteria" && <button className="plan-primary" type="button" onClick={()=>{
              const missing=(["goodCity","goodCityReason","goodCityCriteria"] as const).find(key=>!p[key].trim());
              if(missing){showMissing(missing);return;}
              if(p.parkLesson && !p.ideaChange.trim()){
                showMissing("ideaChange");return;
              }
              show("reference");
            }}>이 기준으로 모델 도시 살펴보기 →</button>}
            {p.view === "reference" && <button className="plan-primary" type="button" onClick={() => { if (!p.modelCity.trim()) { showMissing("modelCity"); return; } show("intro"); }}>도시 선언 쓰기 →</button>}
            {p.view === "intro" && <button className="plan-primary" type="button" onClick={begin}>이 약속으로 설계 시작 →</button>}
            {p.view === "design" && p.section !== "research" && <button className="plan-primary" type="button" onClick={() => show("report")}>보고서 미리 보기 →</button>}
          </div>
          {p.view === "report" && <Report p={p} edit={edit} />}
          {p.view === "board" && board && <BoardLayoutEditor plan={p} document={board} onChange={change} disabled={!ready || exporting}/>}
        </fieldset>
      </main>
      <footer className="city-footer">
        <span>이 탭을 닫은 후에는 활동 파일로 이어 쓸 수 있습니다.</span>
        <a href="./privacy.html" target="_blank" rel="noopener noreferrer">개인정보처리방침</a>
      </footer>
      </Library>
    </div>
  );
}
