import type {Concept} from "./theory";

function House({x,y,shop=false}:{x:number;y:number;shop?:boolean}){
  return <g transform={`translate(${x} ${y})`} stroke="#38564e" strokeWidth="1.6" strokeLinejoin="round">
    <path d="M-14 1V-19H14V1Z" fill={shop?"#fbe2a8":"#fffaf2"}/>
    <path d={shop?"M-17 -16L-13 -24H13L17 -16Z":"M-18 -18L0 -31L18 -18Z"} fill={shop?"#d8a14d":"#d47b60"}/>
    <path d="M-9 0V-11H-2V0 M3 -11H9V-5H3Z" fill="#92b7ae"/>
    {shop&&<path d="M-12 -20H12" stroke="#fff7eb" strokeDasharray="4 4" strokeWidth="5"/>}
  </g>;
}
function Tree({x,y}:{x:number;y:number}){
  return <g transform={`translate(${x} ${y})`} stroke="#39624f" strokeWidth="1.6">
    <path d="M0 -6C-19 -4 -11 -32 0 -32S18 -5 0 -6Z" fill="#8abb87"/>
    <path d="M0 0V-20M0 -10L-5 -15" fill="none"/>
  </g>;
}
function Bench({x,y}:{x:number;y:number}){
  return <path d={`M${x} ${y}h24m-20 0v7m12 0v-7m-16 -6h24`} fill="none" stroke="#865635" strokeWidth="3"/>;
}
export function ParkScene({large,shade}:{large:boolean;shade:boolean}) {
  return <svg viewBox="0 0 310 129" aria-hidden="true" className="park-scene">
    <rect width="310" height="129" fill="#f3efdf"/>
    <path d="M-20 68H330M73 0V132M173 0V132" stroke="#fffdf8" strokeWidth="19"/>
    <path d="M17 68H210" stroke="#235745" strokeDasharray="6 4" strokeWidth="3"/>
    <path d="M198 63L206 68L198 73" stroke="#235745" strokeWidth="3" fill="none"/>
    <rect x="210" y={large?13:40} width="88" height={large?108:54} rx="8" fill="#d3e7be" stroke="#527a55" strokeWidth="1.5"/>
    <House x={29} y={52}/><House x={104} y={46}/><House x={141} y={48} shop/>
    <House x={32} y={116}/><House x={149} y={115}/><Tree x={102} y={119}/>
    <circle cx="29" cy="68" r="5" fill="#235745"/>
    <text x="126" y="73" textAnchor="middle" paintOrder="stroke" stroke="#fffdf8" strokeWidth="8" fill="#1f5045" fontSize="15" fontWeight="700">도보 10분</text>
    {shade && <><Tree x={233} y={78}/><Tree x={277} y={78}/><Bench x={243} y={78}/></>}
    {large && shade && <><Tree x={258} y={48}/><Tree x={227} y={112}/></>}
    <path d="M218 88h69" stroke="#c29b6b" strokeDasharray="3 3" strokeWidth="2"/>
  </svg>;
}

const labels:Record<Concept,[string,string,string]>={
 access:["집과 공원 사이","담장을 돌아가는 길","점선은 집과 공원 사이의 직선거리를 나타낸다. 공원 입구까지 걸어갈 때는 왜 점선보다 더 먼 길을 가야 할까?"],
 compact:["떨어져 있는 집과 가게","정류장 주변에 모인 집과 가게","두 그림에서 집과 가게의 수는 같다. 집과 가게가 정류장 근처에 모이면 장을 보러 가는 거리는 어떻게 달라질까?"],
 resilience:["물에 잠긴 다리","다른 길이 있는 경우","다리가 물에 잠겼다. 강 건너 진료소에 가려면 어느 길로 돌아갈 수 있을까?"],
 universal:["계단만 있는 입구","경사로가 있는 입구","출입구까지 계단이 이어진다. 옆에 경사로를 놓으면 누구의 이동이 더 편해질까?"],
 justice:["주민 2천 명","주민 1만 명","두 공원의 면적은 각각 2만 ㎡다. 1인당 공원 면적은 왜 왼쪽 동네가 10㎡, 오른쪽 동네가 2㎡일까?"],
 sustainability:["나무를 심을 때","나무를 가꿀 때","올해 예산으로 묘목을 사서 심었다. 내년부터 해마다 어떤 비용이 들까?"],
 livability:["낮의 통학로","밤의 귀갓길","밤이 되자 통학로에 가로등이 켜졌다. 가로등이 비추지 않는 구간을 찾으려면 언제 어디를 살펴야 할까?"],
 place:["시장의 모습","함께 쌓은 기억","한 주민이 이 시장에서 매주 장을 보고 이웃과 안부를 나눠 왔다. 이 주민에게 시장은 어떤 의미가 있을까?"],
 branding:["공원 도시의 상징","주민이 걷는 산책길","도시의 상징에 나무를 그려 넣었다. 주민은 산책길에서 어떤 경험을 할 때 이곳을 ‘공원 도시’라고 느낄까?"],
 participation:["의견 제출","공동 결정","주민이 의견만 내는 경우와 최종안을 함께 정하는 경우를 비교해 보자. 각각 계획을 바꿀 권한은 누구에게 있을까?"],
 publicness:["손님 전용 벤치","누구나 쉬는 벤치","같은 거리에 벤치가 두 개 있다. 물건을 사지 않은 사람은 어느 벤치에서 쉴 수 있을까?"],
 inclusion:["온라인으로만 접수","창구에서도 접수","온라인 신청만 받던 곳에 접수 창구가 생겼다. 어떤 주민이 전보다 쉽게 신청할 수 있을까?"]
};
function Scene({k,right:r}:{k:Concept;right:boolean}){
  const path=(d:string,color="#276350")=><path d={d} stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>;
  const people=(count:number,x:number,y:number)=>Array.from({length:count},(_,i)=><g key={i} transform={`translate(${x+i%5*20} ${y+Math.floor(i/5)*29})`} fill={i%2?"#995236":"#305d69"}><circle cy="-14" r="4"/><path d="M-6 0V-6Q0 -14 6 -6V0Z"/></g>);
  switch(k){
    case "access":return <><House x={26} y={61}/><Tree x={151} y={62}/>{path("M82 9V89","#9d785a")}<path d="M24 67H150" stroke="#705d50" strokeDasharray="4 3" strokeWidth="2"/>{r&&path("M24 67V99H150V67")}</>;
    case "compact":return <>{path("M8 77H170","#b3ae9d")}<House x={r?52:22} y={68}/><House x={r?90:57} y={68}/><House x={r?128:155} y={68} shop/><circle cx="90" cy="77" r="6" fill="#2e6756"/><text x="90" y="101">정류장</text></>;
    case "resilience":return <>{path("M88 0V120","#77b7ce")}{path("M25 76H154","#b3ae9d")}<House x={23} y={64}/><House x={154} y={64}/>{path("M148 54h12m-6 -6v12","#b14030")}{path("M81 69l14 14m0 -14l-14 14","#b14030")}{r&&path("M25 76V99H154V76")}</>;
    case "universal":return <><House x={146} y={41}/>{path("M12 95H53V78H84V61H114V44H162","#98734f")}{r&&path("M12 96L130 45")}{people(1,22,91)}</>;
    case "justice":return <><Tree x={70} y={43}/><Tree x={109} y={43}/>{people(r?10:2,r?50:80,72)}</>;
    case "participation":return <>{people(3,19,73)}{people(1,152,73)}{path("M75 63h56m-8 -7l8 7 -8 7")}{r&&path("M82 56l-7 7 7 7")}<text x="90" y="99">{r?"함께 결정":"의견 전달"}</text></>;
    case "inclusion":return <><rect x={r?22:68} y="24" width="42" height="70" rx="6" fill="#446258"/><rect x={r?26:72} y="31" width="34" height="52" fill="#e4f2ed"/>{r&&<><House x={124} y={67} shop/><text x="124" y="92">창구</text></>}</>;
    case "livability":return <>{r&&<rect width="180" height="117" fill="#365263"/>}<circle cx="140" cy="27" r="13" fill="#f0c763"/>{r&&<circle cx="133" cy="23" r="12" fill="#365263"/>}<House x={40} y={71}/>{people(1,96,74)}{path("M12 80H167","#bcaa84")}{r&&<><path d="M125 75V43H96" fill="none" stroke="white" strokeWidth="2"/><path d="M96 43l-19 36h38Z" fill="#ffe78a" opacity=".55"/></>}</>;
    case "place":return <><House x={58} y={67} shop/><House x={123} y={67} shop/>{r&&people(4,64,90)}{path("M23 96H157","#ba956d")}</>;
    case "branding":return r?<><Tree x={44} y={67}/><Tree x={126} y={67}/><Bench x={74} y={76}/>{people(1,85,73)}{path("M14 89H165","#ba956d")}</>:<><circle cx="90" cy="54" r="34" stroke="#277054" fill="#e2f0dc" strokeWidth="3"/><Tree x={90} y={68}/></>;
    case "publicness":return <><House x={37} y={70} shop/><Tree x={142} y={68}/><Bench x={78} y={72}/><text x="90" y="101">{r?"자유 이용":"손님 전용"}</text></>;
    case "sustainability":return <><Tree x={48} y={68}/><Tree x={90} y={68}/><Tree x={132} y={68}/><text x="90" y="96">{r?"물 · 인력 · 관리비":"묘목 · 공사비"}</text></>;
  }
}
export function ConceptFigure({k}:{k:Concept}){
  const [left,right,caption]=labels[k];
  return <figure className="concept-figure">
    <div>{[left,right].map((s,i)=><div key={s}><svg viewBox="0 0 180 117" aria-hidden="true"><Scene k={k} right={!!i}/></svg><b>{s}</b></div>)}</div>
    <figcaption>개념도 · {caption}</figcaption>
  </figure>;
}
