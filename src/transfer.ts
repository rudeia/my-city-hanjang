import { cityDeclaration, type CityPlan } from "./model";

function parseCity(text:string) {
  const c=JSON.parse(text,(_,v)=>{
    if(typeof v==="number" && (!Number.isFinite(v) || Math.abs(v)>Number.MAX_SAFE_INTEGER))
      throw Error("파일에 정확하게 옮길 수 없는 숫자가 있습니다.");
    return v;
  });
  if(!c || !Number.isInteger(c.version) || c.version<1 || c.version>36 ||
    ![64,128,192,256].includes(c.size) || !Array.isArray(c.cells) || c.cells.length>c.size*c.size ||
    !Array.isArray(c.history) || !Number.isSafeInteger(c.month) || c.month<0 || !Number.isFinite(c.cash))
    throw Error("나의 도시 짓기에서 저장한 도시 JSON을 골라 주세요.");
  const seen=new Set();
  for(const cell of c.cells) {
    if(!cell || typeof cell.kind!=="string" || !cell.kind.trim() ||
       ![cell.x,cell.z].every(n=>Number.isInteger(n) && n>=-c.size/2 && n<c.size/2) ||
       seen.has(cell.x+","+cell.z)) throw Error("도시 지도의 배치 정보를 확인하세요.");
    seen.add(cell.x+","+cell.z);
  }
  return c;
}

export function operationSummary(text:string) {
  const c=parseCity(text);
  if(c.phase==="design" || (c.phase!==undefined && c.phase!=="operate"))
    throw Error("도시 운영을 시작한 뒤 저장한 파일을 선택하세요.");
  let name=c.city_identity?.name || c.city_name;
  if(!name && typeof c.design_origin==="string") {
    try {
      const origin=JSON.parse(c.design_origin);
      if(origin?.phase==="design")name=origin.city_identity?.name || origin.city_name;
    } catch { /* The original name is unavailable in some legacy saves. */ }
  }
  const parts=[typeof name==="string" && name.trim()?name.slice(0,80):"도시 이름 미기록",
    c.month+"개월 차","보유 자금 "+c.cash.toLocaleString("ko-KR")+"코인"];
  if(c.population_unit_version===1 && c.cells.every((x:{residents:number})=>Number.isSafeInteger(x.residents)&&x.residents>=0)) {
    const total=c.cells.reduce((n:number,x:{residents:number})=>n+x.residents,0);
    if(Number.isSafeInteger(total))parts.push("인구 "+total.toLocaleString("ko-KR")+"명");
  }
  return parts.join(" · ");
}
export function designCopy(text:string,name:string,concept:string) {
  const c=parseCity(text);
  if(c.phase!=="design" || typeof c.city_name!=="string" || typeof c.city_theme!=="string" ||
     (c.city_plan!==undefined && c.city_plan?.status!=="draft") ||
     (c.city_identity!==undefined && c.city_identity?.version!==1))
    throw Error("구상을 확정하기 전의 설계 파일(JSON)을 선택하세요. 확정했거나 운영 중인 도시는 변경할 수 없습니다.");
  if(!name.trim()||name.length>80||!concept.trim()||Array.from(concept).length>240)
    throw Error("도시 이름과 240자 이내의 구상 설명을 확인하세요.");
  c.city_name=name.trim();
  c.city_theme=concept.trim();
  if(c.city_identity)Object.assign(c.city_identity,{name:c.city_name,description:c.city_theme});
  if(c.city_plan)c.city_plan.concept=c.city_theme;
  return JSON.stringify(c);
}
export function proposal(p:CityPlan) {
  return [p.slogan,cityDeclaration(p),p.goodCityCriteria,...p.plans.map(s=>s.action),p.check].filter(x=>x.trim()).join("\n");
}

export function csv(rows:string[][]) {
  return "\ufeff"+rows.map(row=>row.map(value=>{
    const safe=/^[\s\u0000-\u001f]*[=+@-]/.test(value)?"'"+value:value;
    return '"'+safe.replaceAll('"','""')+'"';
  }).join(",")).join("\r\n");
}
