import { caseParagraphs } from "./comparisons";
import {stickerKinds,stickerSVG} from "./stickers";
import { xml, lines, type BoardDocument, type BoardBlock } from "./svg-text";
import {
  COLS,
  ROWS,
  roadEdges,
  facilityNames,
  cityDeclaration,
  selectedSources,
  planningConcepts,
  planningSources,
  planChecks,
  ideaHistory,
  planReportSections,
  type CityPlan,
  type BoardBlockId,
} from "./model";
const ink = "#293f49",
  sub = "#596870",
  line = "#d2dcd8",
  paper = "#fffefd",
  soft = "#edf5ef";
const colors = {
  home: "#dce8ed",
  service: "#f2eef8",
  park: soft,
  work: "#efdfe0",
  landmark: "#d5e6ce",
};
const font = "'Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic',sans-serif";
function rect(x: number, y: number, w: number, h: number, fill: string, r = 0) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
}
function text(value: string, x: number, y: number, size: number, color = ink, weight = 400) {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}">${xml(value)}</text>`;
}
function paragraph(
  value: string,
  x: number,
  y: number,
  width: number,
  size: number,
  color = ink,
  weight = 400,
  spacing = 1.65,
) {
  const rows = value.split("\n").flatMap((v) => lines(v, width, size)),
    height = rows.length * size * spacing;
  return {
    svg: rows.map((v, i) => text(v, x, y + i * size * spacing, size, color, weight)).join(""),
    height,
  };
}
/** The same facility cells and separate road edges drive preview, report, SVG and PNG. */
export function cityMapSVG(p: CityPlan, x = 0, y = 0, width = 504) {
  const roadSet = new Set(p.roads);
  let s = rect(0, 0, 504, 408, "#eef1eb", 14);
  for (const edge of roadEdges) {
    const [r, c] = edge.from,
      [r2, c2] = edge.to;
    const on = roadSet.has(edge.id);
    s += `<line data-road="${edge.id}" data-present="${on}" x1="${12 + c * 96}" y1="${12 + r * 96}" x2="${12 + c2 * 96}" y2="${12 + r2 * 96}" stroke="${on ? "#526857" : "#d4ded2"}" stroke-width="${on ? 12 : 2}" stroke-linecap="round"${on ? "" : ' stroke-dasharray="3 6"'}/>`;
  }
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const index = r * COLS + c,
        cell = p.cells[index],
        cx = 24 + c * 96,
        cy = 24 + r * 96;
      s += `<g data-cell="${index}" data-type="${cell.type}">${rect(cx, cy, 72, 72, cell.type ? colors[cell.type] : paper, 8)}`;
      if (cell.type) {
        s += text(facilityNames[cell.type], cx + 8, cy + 31, 12, ink, 500);
        if (cell.strategy !== null)
          s += text(`전략 ${cell.strategy + 1}`, cx + 8, cy + 54, 10, sub);
      }
      s += "</g>";
    }
  return `<g transform="translate(${x} ${y}) scale(${width / 504})">${s}</g>`;
}
export function makePlanBoard(p: CityPlan): BoardDocument {
  const width = 1600,
    pad = 72,
    inner = width - pad * 2;
  let y = 88,
    s = rect(0, 0, width, 14, ink);
  const add = (value: string, size: number, color = ink, weight = 400, w = inner, x = pad) => {
    const part = paragraph(value, x, y, w, size, color, weight);
    s += part.svg;
    y += part.height;
  };
  const blocks:BoardBlock[]=[];
  const beginBlock=(id:BoardBlockId,label:string,x:number,top:number,w:number)=>({id,label,x,top,w,start:s.length});
  const endBlock=(b:ReturnType<typeof beginBlock>,bottom:number)=>{
    const h=Math.max(32,bottom-b.top),saved=p.boardLayout?.[b.id];
    const scale=Math.max(.3,Math.min(2,(width-32)/b.w,saved?.scale??1));
    const x=Math.max(16,Math.min(width-16-b.w*scale,b.x+(saved?.x??0)));
    const dy=Math.max(16-b.top,saved?.y??0),top=b.top+dy;
    const part=s.slice(b.start),transform=scale===1?`translate(${x-b.x} ${dy})`:`translate(${x} ${top}) scale(${scale}) translate(${-b.x} ${-b.top})`;
    s=s.slice(0,b.start)+`<g data-board-block="${b.id}" transform="${transform}">${part}</g>`;
    blocks.push({id:b.id,label:b.label,baseX:b.x,baseY:b.top,baseWidth:b.w,baseHeight:h,scale,x,y:top,width:b.w*scale,height:h*scale});
  };
  add("도시 한 장 · 나의 도시 브랜드 보드", 23, sub, 500);
  y += 30;
  const contentWidth=(items:[string,number][],limit=inner)=>Math.min(limit,Math.max(240,...items.flatMap(([value,size])=>value.split("\n").flatMap(part=>lines(part,limit,size).map(row=>Array.from(row).reduce((sum,c)=>sum+(/[\u0020-\u007E]/.test(c)?(/[il.,' ]/.test(c)?.4:.78):1.06)*size,0)+20)))));

  if (p.mark) {
    const symbolBlock=beginBlock("symbol","글자 상징",1399,118,112);
    s += `<circle cx="1455" cy="174" r="56" fill="${soft}"/><text x="1455" y="185" text-anchor="middle" font-size="${Array.from(p.mark).length > 3 ? 22 : 30}" fill="${ink}">${xml(p.mark)}</text>`;
    endBlock(symbolBlock,230);
  }
  const identityBlock=beginBlock("identity","도시명·슬로건·핵심어",pad,y-78,contentWidth([[p.city||"도시 이름 작성 전",78],[p.slogan||"슬로건 작성 전",37],[p.keywords,25]]));
  add(p.city || "도시 이름 작성 전", 78, ink, 600, p.mark ? 1250 : inner);
  y += 8;
  add(p.slogan || "슬로건 작성 전", 37, sub, 500);
  y += 8;
  if (p.keywords.trim()) {
    add(p.keywords, 25, ink, 500);
    y += 20;
  }
  endBlock(identityBlock,y);
  if(p.goodCity.trim()) { const b=beginBlock("definition","좋은 도시의 정의",pad,y-24,contentWidth([["내가 생각하는 좋은 도시",23],[p.goodCity,27]])); add("내가 생각하는 좋은 도시",23,sub,500); y+=8; add(p.goodCity,27); y+=20; endBlock(b,y); }
  if(p.goodCityCriteria.trim()){ const b=beginBlock("criteria","나의 설계 기준",pad,y-24,contentWidth([["좋은 도시를 판단할 나의 기준",23],[p.goodCityCriteria,24]])); add("좋은 도시를 판단할 나의 기준",23,sub,500); y+=8; add(p.goodCityCriteria,24); y+=20; endBlock(b,y); }
  const declarationBlock=beginBlock("declaration","도시 선언",pad,y-31,contentWidth([[cityDeclaration(p)||"도시 선언 미작성",31]]));
  add(cityDeclaration(p) || "도시 선언 미작성", 31);
  y += 30;
  endBlock(declarationBlock,y);
  const top = y,
    mapWidth = 680,
    splitX = 820,
    rightWidth = 708;
  const mapBlock=beginBlock("map","공간 구상도",pad,top-30,mapWidth);
  s += text("내가 계획한 공간", pad, top, 27, ink, 500);
  s += cityMapSVG(p, pad, top + 24, mapWidth);
  const legend = paragraph(
    "큰 칸은 시설, 칸 사이의 선은 도로를 나타낸다.",
    pad,
    top + (mapWidth * 408) / 504 + 70,
    mapWidth,
    20,
    sub,
  );
  s += legend.svg;
  endBlock(mapBlock,top + (mapWidth*408)/504+85+legend.height);
  let ry = top;
  const firstStrategyBlock=beginBlock("strategy-0","전략 1·전략 제목",splitX-16,top-30,rightWidth+24);
  s += text("도시의 약속을 실현할 세 전략", splitX, ry, 27, ink, 500);
  ry += 48;
  p.plans.forEach((strategy, i) => {
    const strategyBlock=i===0?firstStrategyBlock:beginBlock(`strategy-${i}` as BoardBlockId,`전략 ${i+1}`,splitX-16,ry-24,rightWidth+24);
    const noteStart = ry;
    const noteContentStart = s.length;
    s += rect(splitX, ry - 14, rightWidth, 2, line);
    ry += 20;
    const title = paragraph(
      `${i + 1}. ${strategy.action || "공간 전략 작성 전"}`,
      splitX,
      ry,
      rightWidth,
      28,
      ink,
      500,
    );
    s += title.svg;
    ry += title.height + 10;
    if (strategy.place) {
      const place = paragraph(strategy.place, splitX, ry, rightWidth, 23);
      s += place.svg;
      ry += place.height + 9;
    }
    if (strategy.concept) {
      const label = paragraph(
        planningConcepts[strategy.concept].name +
          (strategy.source ? " · " + planningSources[strategy.source].name : ""),
        splitX,
        ry,
        rightWidth,
        19,
        sub,
      );
      s += label.svg;
      ry += label.height + 10;
    }
    ry += 23;
    const noteContent = s.slice(noteContentStart);
    s = s.slice(0, noteContentStart) + rect(splitX - 16, noteStart - 24, rightWidth + 24, ry - noteStart + 6, [soft, "#faeeee", "#eef3fa"][i], 3) + noteContent;
    endBlock(strategyBlock,ry+6);
    ry += 20;
  });
  y = Math.max(ry, top + (mapWidth * 408) / 504 + 85 + legend.height) + 40;
  const columnWidth = 680;
  const note = (id:BoardBlockId,heading: string, value: string, x: number) => {
    const block=beginBlock(id,heading,x,y-28,columnWidth);
    let cy = y;
    s += text(heading, x, cy, 25, ink, 500);
    cy += 44;
    const body = paragraph(
      value || "미작성",
      x,
      cy,
      columnWidth,
      24,
      value ? ink : sub,
    );
    s += body.svg;
    endBlock(block,cy+body.height+8);
    return cy + body.height;
  };
  const a = note("meaning","이름과 상징의 의미", p.meaning, pad),
    b = note("tradeoff","계획에서 고려할 점", p.tradeoff, splitX);
  y = Math.max(a, b) + 42;
  if (p.check) {
    const b=beginBlock("check","운영 중 확인할 점",pad,y-25,inner);
    add("도시를 지으며 확인할 것", 25, ink, 500);
    y += 10;
    add(p.check, 23, sub);
    y += 30;
    endBlock(b,y);
  }
  const referenceBlock=p.modelCity?beginBlock("reference","모델 도시 관찰 메모",pad,y-25,inner):null;
  if (p.modelCity) {
    add("참고한 모델 도시 · " + p.modelCity, 25, ink, 500);
    y += 12;
    if (p.modelLearn) {
      add(p.modelLearn, 23, sub);
      y += 18;
    }
    if (p.modelAdapt) {
      add("내 도시에서 바꿔 볼 점: " + p.modelAdapt, 23, sub);
      y += 18;
    }
  }
  if (p.modelCity && p.referenceSource && !p.referenceImage) {
    add("사진·지도 출처 · " + p.referenceSource, 20, sub);
    y += 18;
  }
  if(referenceBlock)endBlock(referenceBlock,y);
  if (p.referenceImage) {
    const photoBlock=beginBlock("reference-photo","사진·지도와 출처",pad,y-25,inner);
    add("모델 도시의 사진·지도", 25, ink, 500);
    y += 12;
    s += `<image href="${p.referenceImage}" x="${pad}" y="${y}" width="${inner}" height="420" preserveAspectRatio="xMidYMid meet"/>`;
    y += 456;
    add(p.referenceTitle || p.modelCity || "도시·장소 이름 작성 전", 23, ink, 500);
    add("출처: " + (p.referenceSource || "출처 작성 전"), 20, sub);
    y += 12;
    add("설계에 참고한 실제 도시의 모습이다.", 20, sub);
    y += 30;
    endBlock(photoBlock,y);
  }
  const sourcesBlock=beginBlock("sources","출처·작성 상태",pad,y,inner);
  s += rect(pad, y, inner, 2, line);
  y += 44;
  const chosen = selectedSources(p);
  if (chosen.length) {
    add("선택한 참고 자료", 20, sub, 500);
    for (const id of chosen)
      add(`${planningSources[id].name} · DOI ${planningSources[id].doi}`, 19, sub);
    y += 18;
  }
  const required=planChecks(p).filter(c=>!c.optional);
  const done=required.filter(c=>c.done).length;
  add(
    `작성 상태 ${done}/${required.length} · ${p.operation?"운영 결과는 계획 보고서에 실려 있습니다.":"도시를 짓기 전의 계획입니다."}`,
    19,
    sub,
  );
  y += 35;
  endBlock(sourcesBlock,y);
  for(const sticker of p.boardStickers??[]){
    const block=beginBlock(sticker.id as BoardBlockId,stickerKinds[sticker.kind].label+" 스티커",120,320,120);
    s+=`<g data-sticker="${sticker.id}" transform="translate(120 320)">${stickerSVG(sticker)}</g>`;
    endBlock(block,440);
  }
  const height = Math.ceil(Math.max(1500,...blocks.map(b=>b.y+b.height+32)));
  return {
    name: "브랜드 보드",
    blocks,
    width,
    height,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img"><title>${xml(p.city || "나의 도시")} · 브랜드 보드</title><desc>도시의 특징과 설계 전략, 시설 배치와 도로 연결을 나타낸 구상도</desc><style>text{font-family:${font};font-kerning:normal}</style>${rect(0, 0, width, height, paper)}${s}</svg>`,
  };
}

/** Full report output uses the same paragraphs as the readable report, without truncation. */
export function makePlanReport(p: CityPlan): BoardDocument {
  const width = 1600, pad = 100, inner = width - pad * 2;
  let y = 100, s = "";
  const add = (value: string, size = 26, color = ink, weight = 400) => {
    const part = paragraph(value, pad, y, inner, size, color, weight, 1.46);
    s += part.svg;
    y += part.height + 18;
  };
  add("도시 한 장 · 나의 도시 계획 보고서", 24, sub);
  add(p.city || "도시 이름 미작성", 60, ink, 600);
  planReportSections(p, true).forEach((section, index) => {
    y += 32;
    s += rect(pad, y, inner, 2, line);
    y += 54;
    add(`${index + 1}. ${section.title}`, 32, ink, 500);
    const values = section.paragraphs.filter(value => value.trim());
    if (values.length) values.forEach(value => add(value));
    else add("미작성", 24, sub);
    if (index === 1 && p.referenceImage) {
      s += `<image href="${p.referenceImage}" x="${pad}" y="${y}" width="${inner}" height="440" preserveAspectRatio="xMidYMid meet"/>`;
      y += 480;
      add(p.referenceTitle || p.modelCity || "참고 사진", 23, sub);
      add("출처: " + (p.referenceSource || "미작성"), 22, sub);
    }
    if (index === 3) {
      s += cityMapSVG(p, pad, y, 900);
      y += 900 * 408 / 504 + 32;
    }
  });
  const sources = selectedSources(p);
  if (sources.length) {
    y += 24;
    add("참고 자료", 28, ink, 500);
    sources.forEach(id => add(`${planningSources[id].name} · DOI ${planningSources[id].doi}`, 22, sub));
  }
  const height = Math.ceil(Math.max(1500, y + 70));
  return { name: "계획 보고서", width, height,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img"><title>${xml(p.city || "나의 도시")} · 계획 보고서</title><style>text{font-family:${font};font-kerning:normal}</style>${rect(0, 0, width, height, paper)}${s}</svg>` };
}

/** A4 report pages: split text between complete lines; keep pictures and the map whole. */
export function makePlanReportPages(p:CityPlan,mode:"plan"|"reflection"|"lesson"|boolean="plan"):BoardDocument[] {
  if(typeof mode==="boolean")mode=mode?"reflection":"plan";
  const reflection=mode==="reflection",lesson=mode==="lesson";
  const width=1600,height=width*297/210,pad=100,inner=width-pad*2,bottom=height-100;
  const pages:string[]=[];let y=100,s="";
  const next=()=>{pages.push(s);s="";y=100;};
  const ensure=(space:number)=>{if(y+space>bottom&&s)next();};
  const add=(value:string,size=26,color=ink,weight=400)=>{
    const rows=value.split("\n").flatMap(v=>lines(v,inner,size));
    rows.forEach((row,i)=>{
      // Keep at least two lines together at the beginning of a paragraph.
      ensure((i===0&&rows.length>1?1.65:0)*size+size*.45);
      s+=text(row,pad,y,size,color,weight);y+=size*1.65;
    });y+=18;
  };
  const label=lesson?"1차시 이론 탐구":reflection?"설계 성찰 기록":"계획 보고서";
  add(lesson?"도시 한 장 · "+label:"도시 한 장 · 나의 도시 "+label,24,sub);
  add(lesson?"내가 생각하는 좋은 도시":p.city||"도시 이름 미작성",60,ink,600);
  const sections=planReportSections(p, true);
  const [before,park,after,reason]=ideaHistory(p);
  const pagesToPrint=lesson?[
    {title:"탐구의 출발점",paragraphs:[before,
      p.theoryConcepts.map(k=>planningConcepts[k].name).join(" · "),
      ...p.theorySources.map(k=>planningSources[k].name)]},
    {title:"관점 비교와 나의 판단",paragraphs:[park,
      p.theoryCommon && "공통점 · "+p.theoryCommon,
      p.theoryTension && "차이 · "+p.theoryTension,
      p.theoryPriority && "우선할 관점 · "+p.theoryPriority]},
    ...(caseParagraphs(p.caseRecords).length?[{title:"비교 탐구에서 내린 판단",paragraphs:caseParagraphs(p.caseRecords)}]:[]),
    {title:"탐구 후 나의 기준",paragraphs:[after,p.goodCityReason,reason,p.goodCityCriteria]},
  ]:reflection?[
    {title:"좋은 도시의 조건과 설계 기준",paragraphs:[...ideaHistory(p),...caseParagraphs(p.caseRecords),p.goodCityCriteria,p.check]},
    {title:"계획의 부담과 배치 점검",paragraphs:[p.tradeoff,p.placementReview]},
    sections[6]
  ]:sections;
  pagesToPrint.forEach((section,index)=>{
    ensure(32+54+32*1.65+18+26*2.1);
    y+=32;s+=rect(pad,y,inner,2,line);y+=54;
    add(`${index+1}. ${section.title}`,32,ink,500);
    const values=section.paragraphs.filter(v=>v.trim());
    if(values.length)values.forEach(value=>add(value));else add("미작성",24,sub);
    if(mode==="plan"&&index===1&&p.referenceImage){
      const title=p.referenceTitle||p.modelCity||"참고 사진",source="출처: "+(p.referenceSource||"미작성");
      const captions=paragraph(title,0,0,inner,23).height+paragraph(source,0,0,inner,22).height+36;
      ensure(480+captions);
      s+=`<image data-report-image="reference" href="${p.referenceImage}" x="${pad}" y="${y}" width="${inner}" height="440" preserveAspectRatio="xMidYMid meet"/>`;
      y+=480;add(title,23,sub);add(source,22,sub);
    }
    if(reflection && index===1){
      const w=p.baseline?670:900,h=w*408/504;
      ensure(h+100);
      if(p.baseline)s+=text("수정 전",pad,y+24,24)+cityMapSVG({...p,...p.baseline},pad,y+52,w);
      const x=p.baseline?pad+730:pad;
      s+=text("현재 구상도",x,y+24,24)+cityMapSVG(p,x,y+52,w);
      y+=h+100;
    }
    if(mode==="plan" && index===3){
      const mapHeight=900*408/504;ensure(mapHeight+32);
      s+=`<g data-report-image="map">${cityMapSVG(p,pad,y,900)}</g>`;y+=mapHeight+32;
    }
  });
  const sources=lesson?p.theorySources:reflection?[]:selectedSources(p);
  if(sources.length){ensure(24+28*1.65+18+22*1.65);y+=24;add("참고 자료",28,ink,500);sources.forEach(id=>add(`${planningSources[id].name} · DOI ${planningSources[id].doi}`,22,sub));}
  if(s)pages.push(s);
  return pages.map((content,i)=>({name:label,width,height,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><title>${xml(p.city||"나의 도시")} · ${label} ${i+1}</title><style>text{font-family:${font};font-kerning:normal}</style>${rect(0,0,width,height,paper)}${content}${text(`${i+1} / ${pages.length}`,width/2-25,height-42,22,sub)}</svg>`}));
}
