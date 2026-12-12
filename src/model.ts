import { caseParagraphs, readCases, type CaseRecords } from "./comparisons";
import {stickerKinds,stickerColors,type BoardSticker} from "./stickers";
export const COLS = 5,
  ROWS = 4;
export const facilityNames = {
  home: "주거",
  service: "생활시설",
  park: "공원",
  work: "일자리",
  landmark: "대표 공간",
} as const;
export type Facility = "" | keyof typeof facilityNames;
export type PlanCell = { type: Facility; strategy: number | null };
export const planFields = {
  firstIdea: {label:"처음 생각한 좋은 도시의 조건", max:200},
  parkNote: {label:"조건을 바꾸자 무엇이 달라졌고, 어떤 문제는 남았을까?",max:300},
  ideaChange: {label:"탐구 후 달라진 생각이나 그대로인 생각과 그 이유", max:300},
  theoryCommon: { label: "두 관점이 모두 중요하게 보는 점", max: 700 },
  theoryTension: { label: "두 관점의 차이", max: 700 },
  theoryPriority: { label: "내 도시에서 우선할 관점과 그 이유", max: 700 },
  goodCity: { label: "내가 생각하는 좋은 도시", max: 500 },
  goodCityReason: { label: "이런 도시에서 살고 싶은 이유", max: 700 },
  goodCityCriteria: { label: "구상도에서 확인할 기준 두 가지 이상", max: 700 },
  modelCity: { label: "참고할 모델 도시", max: 160 },
  modelReason: { label: "이 도시를 고른 이유", max: 700 },
  modelLearn: { label: "사진·지도·자료에서 찾은 특징과 배울 점", max: 700 },
  modelAdapt: { label: "내 도시에 맞게 바꿀 점과 그 이유", max: 700 },
  city: { label: "도시 이름", max: 60 },
  audience: { label: "먼저 생각할 주민", max: 200 },
  problem: { label: "이 주민이 겪거나 겪을 수 있는 불편", max: 300 },
  promise: { label: "이 주민이 누리길 바라는 생활", max: 300 },
  declaration: { label: "도시 선언문", max: 1000 },
  values: { label: "가장 중요하게 생각한 가치와 이유", max: 700 },
  tradeoff: { label: "다른 안과 비교해 이 계획을 선택한 이유와 예상되는 부담", max: 700 },
  check: { label: "도시를 운영하며 확인할 점", max: 700 },
  placementReview: { label: "구상도에서 확인한 점과 더 조사할 점", max: 350 },
  slogan: { label: "슬로건", max: 160 },
  keywords: { label: "핵심어 세 개 (쉼표나 가운데점으로 구분)", max: 80 },
  mark: { label: "글자 상징", max: 4 },
  meaning: { label: "도시 이름과 상징에 담은 의미", max: 700 },
  operation: { label: "가져온 운영 기록", max: 500 },
  comparison: { label: "처음 세운 기준과 운영 결과를 비교하고 다음에 바꿀 점", max: 700 },
  feedback: { label: "받은 질문과 내가 답한 내용", max: 700 },
  revision: { label: "고친 점 또는 유지한 이유", max: 700 },
  referenceTitle: { label: "참고한 도시·장소", max: 160 },
  referenceSource: { label: "사진·지도 출처 (기관명, 웹 주소 등)", max: 600 },
} as const;
export type PlanField = keyof typeof planFields;
export const strategyFields = {
  criterion: { label: "연결한 설계 기준", max: 700 },
  action: { label: "배치 계획 한 문장", max: 160 },
  place: { label: "어디에 놓고 어떻게 연결할지", max: 700 },
  reason: { label: "이 배치를 선택한 이유", max: 700 },
  learning: { label: "연구에서 배운 점과 내 계획에 적용할 방법", max: 700 },
  limit: { label: "그대로 적용하기 어려운 이유나 더 확인할 점", max: 700 },
} as const;
export type StrategyField = keyof typeof strategyFields;
export const planningConcepts = {
  compact: {
    name: "압축 도시·스마트 성장",
    text: "압축 도시는 주거지와 일자리, 생활시설을 가까이 배치해 도시가 외곽으로 무분별하게 확장되는 것을 줄인다. 보행로와 자전거길, 대중교통은 이들 장소를 어떻게 연결할까?",
    textbook: "미래엔 『도시의 미래 탐구』 Ⅳ. 도시의 미래 · 지속가능성과 회복력을 높이는 도시 계획 · 170~171쪽",
  },
  universal: {
    name: "유니버설 디자인",
    text: "나이와 성별, 장애 유무에 관계없이 누구나 공간과 시설을 이용할 수 있도록 설계하는 방식이다. 입구에서 목적지까지 가는 길에 어떤 장벽이 있을까?",
    textbook: "미래엔 『도시의 미래 탐구』 Ⅳ. 도시의 미래 · 유니버설 디자인 사례 · 166쪽",
  },
  place: {
    name: "장소감·도시 정체성",
    text: "장소감은 사람들이 생활하면서 한 장소에 부여한 의미다. 주민들이 자주 찾는 곳에는 어떤 기억이 쌓여 도시만의 특징이 될까?",
    textbook: "미래엔 『도시의 미래 탐구』 Ⅰ. 삶의 공간, 도시 · 도시의 주관적 의미 · 13쪽",
  },
  publicness: {
    name: "도시의 공공성",
    text: "도시의 공간과 자산을 주민이 함께 이용하고 관리하는 문제를 다룬다. 누가 이 공간을 쓸 수 있고, 이용 규칙은 누가 정할까?",
    textbook: "미래엔 『도시의 미래 탐구』 Ⅳ. 도시의 미래 · 도시의 공공성과 도시 민주주의 · 177쪽부터",
  },
  livability: {
    name: "거주 적합성",
    text: "어떤 곳이 살기에 얼마나 알맞은지를 뜻한다. 같은 동네에 살면서도 주민마다 생활 환경을 다르게 평가하는 이유는 무엇일까?",
    textbook: "미래엔 『도시의 미래 탐구』 Ⅰ. 삶의 공간, 도시 · 살기 좋은 도시의 조건 · 38쪽",
  },
  access: {
    name: "접근성",
    text: "필요한 장소에 가거나 서비스를 이용하기 쉬운 정도다. 같은 거리를 이동해도 경로와 시간, 비용에 따라 누가 더 불편할까?",
    textbook: "미래엔 『도시의 미래 탐구』 Ⅲ. 도시 문제와 공간 정의 · 공간 정의와 자원에 대한 접근 · 122쪽",
  },
  justice: {
    name: "공간 정의",
    text: "사는 곳에 따라 혜택과 부담, 의사 결정에 참여할 기회가 공정하게 나뉘는지 살피는 관점이다. 특정 지역이나 주민에게 어떤 부담이 집중될까?",
    textbook: "미래엔 『도시의 미래 탐구』 Ⅲ. 도시 문제와 공간 정의 · 도시 환경 문제와 재난의 공간 불평등 · 122쪽",
  },
  sustainability: {
    name: "지속가능성",
    text: "지금의 주민과 미래 세대가 모두 자원과 환경을 누릴 수 있는지 살피는 관점이다. 이 시설을 오랫동안 유지하려면 어떤 자원이 필요하고, 비용은 누가 부담할까?",
    textbook: "미래엔 『도시의 미래 탐구』 Ⅳ. 도시의 미래 · 도시의 지속가능성과 회복력 · 164~165쪽",
  },
  resilience: {
    name: "회복력",
    text: "도시가 위기 속에서도 필요한 기능을 유지하거나 되찾고 변화에 적응하는 능력이다. 재난이 닥치면 누구에게 어떤 서비스가 가장 먼저 필요할까?",
    textbook: "미래엔 『도시의 미래 탐구』 Ⅳ. 도시의 미래 · 도시의 지속가능성과 회복력 · 165쪽",
  },
  branding: {
    name: "도시 정체성과 브랜딩",
    text: "도시 브랜딩은 도시가 추구하는 가치와 특징을 이름, 상징, 공간, 정책을 통해 주민의 경험과 연결하는 과정이다. 슬로건에 담긴 약속은 어느 공간에서 드러날까?",
    textbook: "미래엔 『도시의 미래 탐구』 Ⅱ. 변화하는 도시 · 도시 브랜딩과 건축 · 69쪽",
  },
  participation: {
    name: "시민 참여",
    text: "계획에 따라 생활이 달라질 주민이 의사 결정에 참여하는 과정이다. 누구의 의견을 어떤 방식으로 듣고, 최종 결정에 얼마나 반영할까?",
    textbook: "미래엔 『도시의 미래 탐구』 Ⅳ. 도시의 미래 · 도시의 공공성과 도시 민주주의 · 177쪽부터",
  },
  inclusion: {
    name: "다양성과 포용",
    text: "생활 조건이 다른 주민도 공간과 서비스를 이용할 기회를 얻을 수 있도록 살피는 관점이다. 나이나 장애, 언어에 따라 어떤 어려움이 생길까?",
    textbook: "미래엔 『도시의 미래 탐구』 Ⅳ. 도시의 미래 · 유니버설 디자인 사례 · 166쪽",
  },
} as const;
export const planningSources = {
  M: {
    name: "Moreno 외(2021) · 15분 도시",
    type: "개념 제안 논문",
    text: "집 가까이에서 일상에 필요한 시설과 서비스를 이용하는 도시를 제안했다. 실제로 어느 범위까지 걸어서 갈 수 있는지는 도시마다 다르다.",
    doi: "10.3390/smartcities4010006",
  },
  K: {
    name: "Kavaratzis(2004) · 도시 브랜딩",
    type: "이론적 틀 제안",
    text: "도시 이미지가 주민의 경험과 어떻게 연결되는지 설명하는 이론을 제시했다. 도시 이름과 상징에 담긴 가치가 실제 공간에서도 드러나는지 살펴볼 수 있다.",
    doi: "10.1057/palgrave.pb.5990005",
  },
  R: {
    name: "Meerow 외(2016) · 도시 회복력",
    type: "문헌 검토 연구",
    text: "여러 문헌에서 도시 회복력을 어떻게 정의하는지 비교했다. 누구의 어떤 생활을 지킬지 정하는 데 참고할 수 있다. 개별 시설의 재난 대응 효과는 별도로 확인해야 한다.",
    doi: "10.1016/j.landurbplan.2015.11.011",
  },
  A: {
    name: "Arnstein(1969) · 시민 참여",
    type: "참여 유형론",
    text: "시민이 의사 결정에 행사하는 권한에 따라 참여 수준을 구분했다. 주민이 의견을 낼 수 있는지, 결정에도 관여할 수 있는지 살펴볼 수 있다.",
    doi: "10.1080/01944366908977225",
  },
  E: {
    name: "Ewing·Cervero(2010) · 도시 공간과 이동",
    type: "메타분석",
    text: "도시 공간의 특성과 주민의 이동 방식 사이의 관계를 다룬 연구들을 종합했다. 시설의 종류와 도로 연결 상태, 목적지까지 가기 쉬운 정도를 함께 살폈다.",
    doi: "10.1080/01944361003766766",
  },
  W: {
    name: "Wolch 외(2014) · 녹지 조성과 환경 정의",
    type: "문헌 검토·도시 녹화 전략 비교",
    text: "녹지 조성이 주민에게 주는 혜택과 주거비 상승으로 기존 주민이 이주해야 할 가능성을 함께 검토했다.",
    doi: "10.1016/j.landurbplan.2014.01.017",
  },
  P: {
    name: "Rigolon(2016) · 공원 접근의 불평등",
    type: "실증 연구 문헌 검토",
    text: "공원까지의 거리, 공원의 면적과 질을 기준으로 주민의 이용 기회가 얼마나 다른지 여러 연구를 비교했다. 공원 수가 같은 두 동네도 이용 조건은 다를 수 있다.",
    doi: "10.1016/j.landurbplan.2016.05.017",
  },

} as const;
export type Strategy = Record<StrategyField, string> & {
  concept: "" | keyof typeof planningConcepts;
  source: "" | keyof typeof planningSources;
};
export type PlanView = "theory" | "criteria" | "reference" | "intro" | "design" | "report" | "board";
export type PlanSection = "research" | "plans" | "values" | "brand" | "reflection";
export const boardBlockIds = ["identity","symbol","definition","criteria","declaration","map","strategy-0","strategy-1","strategy-2","meaning","tradeoff","check","reference","reference-photo","sources"] as const;
export type BoardBlockId = typeof boardBlockIds[number] | `sticker-${string}`;
export type BoardLayout = Partial<Record<BoardBlockId,{x:number;y:number;scale?:number}>>;
export type Layout = { cells: PlanCell[]; roads: string[] };
export type CityPlan = Record<PlanField, string> & {
  version: 1;
  caseRecords: CaseRecords;
  parkLesson: boolean;
  parkOption: number;
  parkLens: number;
  path: "basic" | "advanced";
  baseline: Layout | null;
  boardLayout: BoardLayout;
  boardStickers: BoardSticker[];
  started: boolean;
  view: PlanView;
  section: PlanSection;
  selectedPlan: number;
  theoryConcepts: Exclude<Strategy["concept"], "">[];
  theorySources: Exclude<Strategy["source"], "">[];
  plans: Strategy[];
  cells: PlanCell[];
  roads: string[];
  referenceImage: string;
};
export function newCityPlan(): CityPlan {
  return {
    ...(Object.fromEntries(Object.keys(planFields).map((k) => [k, ""])) as Record<
      PlanField,
      string
    >),
    version: 1,
    caseRecords: {},
    parkLesson: false,
    parkOption: 0,
    parkLens: 0,
    path: "basic",
    baseline: null,
    boardLayout: {},
    boardStickers: [],
    started: false,
    view: "theory",
    theoryConcepts: [],
    theorySources: [],
    section: "plans",
    selectedPlan: 0,
    plans: Array.from({ length: 3 }, () => ({
      criterion: "",
      action: "",
      place: "",
      reason: "",
      learning: "",
      limit: "",
      concept: "",
      source: "",
    })),
    cells: Array.from({ length: COLS * ROWS }, () => ({ type: "", strategy: null })),
    roads: [],
    referenceImage: "",
  } as CityPlan;
}
export type RoadEdge = {
  id: string;
  orientation: "h" | "v";
  row: number;
  col: number;
  from: [number, number];
  to: [number, number];
};
export const roadEdges: RoadEdge[] = [
  ...Array.from({ length: (ROWS + 1) * COLS }, (_, i) => {
    const row = Math.floor(i / COLS),
      col = i % COLS;
    return {
      id: `h:${row}:${col}`,
      orientation: "h" as const,
      row,
      col,
      from: [row, col] as [number, number],
      to: [row, col + 1] as [number, number],
    };
  }),
  ...Array.from({ length: ROWS * (COLS + 1) }, (_, i) => {
    const row = Math.floor(i / (COLS + 1)),
      col = i % (COLS + 1);
    return {
      id: `v:${row}:${col}`,
      orientation: "v" as const,
      row,
      col,
      from: [row, col] as [number, number],
      to: [row + 1, col] as [number, number],
    };
  }),
];
const roadIds = new Set(roadEdges.map((e) => e.id));
export function junctionUsed(roads: ReadonlySet<string>, row: number, col: number) {
  return (
    roads.has(`h:${row}:${col - 1}`) ||
    roads.has(`h:${row}:${col}`) ||
    roads.has(`v:${row - 1}:${col}`) ||
    roads.has(`v:${row}:${col}`)
  );
}
export function setRoad(plan: CityPlan, id: string, present: boolean): CityPlan {
  if (!roadIds.has(id)) throw Error("잘못된 도로 구간입니다.");
  const roads = new Set(plan.roads);
  if (present) roads.add(id);
  else roads.delete(id);
  return { ...plan, roads: [...roads].sort() };
}
function cleanLayout(value: unknown): Layout {
  if (!value || typeof value !== "object") throw Error("구상도 기록을 확인해 주세요.");
  const v = value as Record<string,unknown>;
  if (!Array.isArray(v.cells) || v.cells.length !== COLS * ROWS)
    throw Error("구상도를 확인해 주세요.");
  const cells = v.cells.map((raw) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw Error("시설을 확인해 주세요.");
    const cell = raw as Record<string, unknown>;
    if (
      typeof cell.type !== "string" ||
      (cell.type !== "" && !Object.hasOwn(facilityNames, cell.type)) ||
      (cell.strategy !== null &&
        (!Number.isInteger(cell.strategy) ||
          Number(cell.strategy) < 0 ||
          Number(cell.strategy) > 2))
    )
      throw Error("시설의 종류와 전략 번호를 확인해 주세요.");
    if (!cell.type && cell.strategy !== null)
      throw Error("빈 시설 칸의 전략 번호를 확인해 주세요.");
    return { type: cell.type as Facility, strategy: cell.strategy as number | null };
  });
  if (
    !Array.isArray(v.roads) ||
    v.roads.length > roadEdges.length ||
    v.roads.some((id) => typeof id !== "string" || !roadIds.has(id)) ||
    new Set(v.roads).size !== v.roads.length
  )
    throw Error("도로 구간을 확인해 주세요.");
  return {cells, roads: [...v.roads].sort()};
}
export function cleanCityPlan(value: unknown): CityPlan {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error("도시 계획을 확인해 주세요.");
  const v = value as Record<string, unknown>,
    out = newCityPlan();
  if (
    v.version !== 1 ||
    typeof v.started !== "boolean" ||
    !["theory", "criteria", "reference", "intro", "design", "report", "board"].includes(String(v.view)) ||
    !["research", "plans", "values", "brand", "reflection"].includes(String(v.section)) ||
    !Number.isInteger(v.selectedPlan) ||
    Number(v.selectedPlan) < 0 ||
    Number(v.selectedPlan) > 2
  )
    throw Error("도시 계획 형식을 확인해 주세요.");
  for (const key of Object.keys(planFields) as PlanField[]) {
    const text = v[key] ?? "";
    if (typeof text !== "string" || text.length > planFields[key].max)
      throw Error(`‘${planFields[key].label}’ 항목은 ${planFields[key].max}자 이내로 작성하세요.`);
    out[key] = text;
  }
  function selections(key:string,legacyKey:string,choices:Record<string,unknown>) {
    const legacy=v[legacyKey]??"";
    if(v[key]===undefined && (typeof legacy!=="string" || (legacy!==""&&!Object.hasOwn(choices,legacy))))throw Error("이론적 배경의 개념과 자료를 확인해 주세요.");
    const values=v[key]===undefined?(legacy?[legacy]:[]):v[key];
    if(!Array.isArray(values)||values.length>Object.keys(choices).length||values.some(x=>typeof x!=="string"||!Object.hasOwn(choices,x))||new Set(values).size!==values.length)throw Error("비교할 개념과 연구 선택을 확인해 주세요.");
    return values as string[];
  }
  out.theoryConcepts=selections("theoryConcepts","theoryConcept",planningConcepts) as CityPlan["theoryConcepts"];
  out.theorySources=selections("theorySources","theorySource",planningSources) as CityPlan["theorySources"];
  if (!Array.isArray(v.plans) || v.plans.length !== 3) throw Error("전략 세 개를 확인해 주세요.");
  out.plans = v.plans.map((raw) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw Error("전략을 확인해 주세요.");
    const p = raw as Record<string, unknown>,
      result = { ...out.plans[0] };
    for (const key of Object.keys(strategyFields) as StrategyField[]) {
      const text = p[key] ?? "";
      if (typeof text !== "string" || text.length > strategyFields[key].max)
        throw Error("전략의 글 길이를 확인해 주세요.");
      result[key] = text;
    }
    if (
      typeof p.concept !== "string" ||
      (p.concept !== "" && !Object.hasOwn(planningConcepts, p.concept)) ||
      typeof p.source !== "string" ||
      (p.source !== "" && !Object.hasOwn(planningSources, p.source))
    )
      throw Error("선택한 개념과 자료를 확인해 주세요.");
    result.concept = p.concept as Strategy["concept"];
    result.source = p.source as Strategy["source"];
    return result;
  });
  Object.assign(out, cleanLayout(v));
  if (v.baseline != null) out.baseline = cleanLayout(v.baseline);
  if (v.path !== undefined && v.path !== "basic" && v.path !== "advanced")
    throw Error("탐구 경로를 확인해 주세요.");
  out.path = v.path ?? "basic";
  if(v.parkLesson!==undefined && typeof v.parkLesson!=="boolean") throw Error("탐구 수업 형식을 확인해 주세요.");
  out.caseRecords=readCases(v.caseRecords);
  out.parkLesson=v.parkLesson??false;
  for(const key of ["parkOption","parkLens"] as const){
    const n=v[key]??0;
    if(typeof n!=="number" || !Number.isInteger(n) || n<0 || n>(key==="parkOption"?2:5))
      throw Error("공원 비교 조건을 확인해 주세요.");
    out[key]=n;
  }
  const image = v.referenceImage ?? "";
  if (
    typeof image !== "string" ||
    image.length > 1400000 ||
    (image !== "" && !/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+={0,2}$/.test(image))
  )
    throw Error("참고 사진을 읽지 못했습니다. JPG, PNG, WebP 중 한 가지 형식으로 다시 올리세요.");
  out.referenceImage = image;
  const stickers=v.boardStickers??[];
  if(!Array.isArray(stickers)||stickers.length>40)throw Error("스티커는 40개까지 추가할 수 있습니다.");
  const stickerIds=new Set<string>();
  out.boardStickers=stickers.map(raw=>{
    if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("스티커 형식을 확인해 주세요.");
    const q=raw as Record<string,unknown>;
    if(typeof q.id!=="string"||!/^sticker-[a-zA-Z0-9-]{1,50}$/.test(q.id)||stickerIds.has(q.id)||typeof q.kind!=="string"||!Object.hasOwn(stickerKinds,q.kind)||typeof q.color!=="string"||!Object.hasOwn(stickerColors,q.color)||![0,90,180,270].includes(q.rotation as number))throw Error("스티커 형식을 확인해 주세요.");
    stickerIds.add(q.id);return {id:q.id,kind:q.kind,color:q.color,rotation:q.rotation} as BoardSticker;
  });
  const layout=v.boardLayout===undefined?{}:v.boardLayout;
  if(!layout||typeof layout!=="object"||Array.isArray(layout)||Object.keys(layout).length>boardBlockIds.length+40)throw Error("보드 배치를 확인해 주세요.");
  for(const [id,position] of Object.entries(layout)) {
    if(!(boardBlockIds.some(key=>key===id)||stickerIds.has(id))||!position||typeof position!=="object"||Array.isArray(position))throw Error("보드 배치를 확인해 주세요.");
    const q=position as Record<string,unknown>;
    if(typeof q.x!=="number"||typeof q.y!=="number"||!Number.isFinite(q.x)||!Number.isFinite(q.y)||Math.abs(q.x)>1600||Math.abs(q.y)>10000)throw Error("보드 위치를 확인해 주세요.");
    if(q.scale!==undefined&&(typeof q.scale!=="number"||!Number.isFinite(q.scale)||q.scale<.3||q.scale>2))throw Error("보드 요소 크기를 확인해 주세요.");
    out.boardLayout[id as BoardBlockId]={x:q.x,y:q.y,...(q.scale!==undefined?{scale:q.scale as number}:{})};
  }
  out.started = v.started;
  out.view = v.view as PlanView;
  out.section = v.section as PlanSection;
  out.selectedPlan = Number(v.selectedPlan);
  return out;
}
export const hasText = (s: string) => !!s.trim();
export function placementStatus(p: CityPlan) {
  const occupied = p.cells.filter(cell => !!cell.type);
  if (!occupied.length) return "구상도에 시설을 한 곳 이상 놓으세요.";
  const attached = occupied.flatMap(cell => cell.strategy === null ? [] : [p.plans[cell.strategy]]);
  if (!attached.length) return "시설 한 곳에 전략 번호를 붙이세요.";
  if (!attached.some(strategy => hasText(strategy.place) && hasText(strategy.reason)))
    return "연결한 전략 메모에 시설을 놓은 곳과 그 이유를 적으세요.";
  if (!hasText(p.placementReview)) return "구상도의 배치가 전략에서 밝힌 이유와 맞는지 적으세요.";
  return "";
}
export function criteria(p: CityPlan) {
  return [...new Set(p.goodCityCriteria.split(/[\n;；]+/).map(x=>x.trim()).filter(Boolean))];
}
export function coordinate(i:number) {
  return String.fromCharCode(65+i%COLS)+(Math.floor(i/COLS)+1);
}
export function strategySites(p:CityPlan, n:number) {
  return p.cells.flatMap((c,i)=>c.type && c.strategy===n ? [coordinate(i)+" "+facilityNames[c.type]]:[]);
}
export function changes(p:CityPlan) {
  const before=p.baseline;
  if (!before) return "";
  const count=p.cells.filter((c,i)=>c.type!==before.cells[i].type || c.strategy!==before.cells[i].strategy).length;
  return `수정 전과 비교해 시설이나 전략 번호가 달라진 곳 ${count}칸, 추가한 도로 ${p.roads.filter(x=>!before.roads.includes(x)).length}구간, 지운 도로 ${before.roads.filter(x=>!p.roads.includes(x)).length}구간`;
}
export function startParkLesson(p:CityPlan):CityPlan {
  return {...p,parkLesson:true,
    theoryConcepts:[...new Set<CityPlan["theoryConcepts"][number]>(["access","justice",...p.theoryConcepts])],
    theorySources:[...new Set<CityPlan["theorySources"][number]>(["M","P",...p.theorySources])]};
}
export function parkReady(p:CityPlan){
  return !p.parkLesson || (p.theoryConcepts.includes("access") && p.theoryConcepts.includes("justice") &&
    p.theorySources.includes("M") && p.theorySources.includes("P") && hasText(p.firstIdea) && hasText(p.parkNote));
}
export function ideaHistory(p:CityPlan){
  return [p.firstIdea && "처음 생각한 좋은 도시 · "+p.firstIdea,
    p.parkNote && "공원 조건 비교 · "+p.parkNote,
    p.goodCity && "탐구 후 좋은 도시의 정의 · "+p.goodCity,
    p.ideaChange && "생각을 바꾸거나 유지한 이유 · "+p.ideaChange];
}
export function planChecks(p: CityPlan) {
  return [
    {name:"이론 비교",done:parkReady(p) && p.theoryConcepts.length>=2 && [p.theoryCommon,p.theoryTension,p.theoryPriority].every(hasText)},
    {name:"나의 좋은 도시 기준",done:(!p.parkLesson || hasText(p.ideaChange)) && criteria(p).length>=2 && [p.goodCity,p.goodCityReason,p.goodCityCriteria].every(hasText)},
    {
      name: "모델 도시 살펴보기",
      done: (!p.referenceImage || hasText(p.referenceSource)) && [p.modelCity, p.modelReason, p.modelLearn, p.modelAdapt].every(hasText),
    },
    { name: "도시 선언", done: [p.declaration, p.city, p.audience, p.problem, p.promise].every(hasText) },
    {
      name: "전략 3개와 교과 개념",
      done: p.plans.every((s) => [s.action, s.place, s.reason, s.concept].every(hasText)),
    },
    {
      name: "연구 근거와 한계",
      optional: p.path==="basic" && !p.plans.some(s=>s.source || hasText(s.learning) || hasText(s.limit)),
      done: p.plans.some(s=>!!s.source) &&
        p.plans.every(s=>!s.source ? !hasText(s.learning) && !hasText(s.limit) : [s.learning,s.limit].every(hasText)),
    },
    {
      name: "기준과 시설 연결",
      done: p.plans.every((s,i)=>criteria(p).includes(s.criterion) && strategySites(p,i).length>0),
    },
    { name: "의견과 수정", done: [p.feedback,p.revision].every(hasText) },
    { name: "공간 구상도", done: !placementStatus(p) },
    { name: "가치·부담·확인 계획", done: [p.values, p.tradeoff, p.check].every(hasText) },
    {
      name: "브랜드 표현",
      done:
        [p.slogan, p.mark, p.meaning].every(hasText) &&
        p.keywords.split(/[·,]/).filter((k) => k.trim()).length === 3,
    },
  ];
}
export function particle(value: string, yes: string, no: string) {
  const text = value.trim(),
    n = text.charCodeAt(text.length - 1) - 44032;
  return n >= 0 && n <= 11171 && n % 28 !== 0 ? yes : no;
}
export function cityDeclaration(p: CityPlan) {
  if (hasText(p.declaration)) return p.declaration;
  if (![p.city, p.audience, p.problem, p.promise].every(hasText)) return "";
  return `도시 선언 자동 초안 · ${p.city}\n먼저 생각할 주민 · ${p.audience}\n줄이고 싶은 불편 · ${p.problem}\n바라는 생활 · ${p.promise}`;
}
export function selectedSources(p: CityPlan) {
  return [
    ...new Set([...p.theorySources,...p.plans.map((s) => s.source)].filter((s): s is keyof typeof planningSources => !!s)),
  ];
}
export function planReportSections(p: CityPlan, withPhoto = false) {
  return [
    {title:"이론적 배경과 내가 생각하는 좋은 도시",paragraphs:[
      p.theoryConcepts.length ? "비교한 교과 개념 · " + p.theoryConcepts.map(key=>planningConcepts[key].name).join(", ") : "",
      p.theorySources.length ? "참고한 연구 · " + p.theorySources.map(key=>planningSources[key].name).join(", ") : "",
      p.theoryCommon ? "공통점 · "+p.theoryCommon : "",
      p.theoryTension ? "두 관점의 차이 · "+p.theoryTension : "",
      p.theoryPriority ? "우선할 관점과 이유 · "+p.theoryPriority : "",
      ...caseParagraphs(p.caseRecords),
      ...ideaHistory(p),
      p.goodCityReason ? "그렇게 생각한 이유 · " + p.goodCityReason : "",p.goodCityCriteria ? "설계 기준 · " + p.goodCityCriteria : "",
    ]},
    {
      title: "참고한 모델 도시",
      paragraphs: [p.modelCity, p.modelReason, p.modelLearn, p.modelAdapt, p.referenceSource && !(withPhoto && p.referenceImage) ? "사진·지도 출처 · " + p.referenceSource : ""],
    },
    { title: "도시 선언과 핵심 가치", paragraphs: [cityDeclaration(p), p.values] },
    {
      title: "공간 전략과 선택의 이유",
      paragraphs: [...p.plans.flatMap((s, i) => [
        `${i + 1}. ${s.action || "전략 작성 전"}`,
        s.criterion ? "설계 기준 · "+s.criterion : "",
        strategySites(p,i).length ? "관련 시설 · "+strategySites(p,i).join(", ") : "",
        s.place,
        s.reason,
        s.concept ? "적용한 교과 개념 · " + planningConcepts[s.concept].name : "",
        s.source ? "참고한 연구 · " + planningSources[s.source].name : "",
        s.source ? s.learning : "",
        s.source ? s.limit : "",
      ]), p.placementReview ? "구상도 점검 · " + p.placementReview : ""],
    },
    { title: "계획에 따른 부담과 운영 중 확인할 점", paragraphs: [p.tradeoff, p.check] },
    { title: "도시 브랜드의 표현", paragraphs: [p.slogan, p.keywords, p.mark, p.meaning] },
    { title: "받은 의견과 수정 여부", paragraphs: [changes(p),p.feedback, p.revision, p.operation && "나의 도시 짓기 운영 기록 · "+p.operation, p.comparison && "계획과 운영 비교 · "+p.comparison] },
  ];
}
