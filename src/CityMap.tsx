import { useState, type CSSProperties } from "react";
import {
  COLS,
  ROWS,
  facilityNames,
  particle,
  roadEdges,
  junctionUsed,
  setRoad,
  type CityPlan,
  type Facility,
} from "./model";
import { cityMapSVG } from "./board";
type Tool = Facility | "road" | "erase";
export default function CityMap({
  plan,
  onChange,
  disabled = false,
  readOnly = false,
}: {
  plan: CityPlan;
  onChange?: (plan: CityPlan) => void;
  disabled?: boolean;
  readOnly?: boolean;
}) {
  const [tool, setTool] = useState<Tool>(""),
    [strategy, setStrategy] = useState<number | null>(null),
    [notice, setNotice] = useState("배치할 시설을 선택하세요.");
  const roads = new Set(plan.roads);
  if (readOnly)
    return (
      <figure className="plan-map-readonly">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 504 408"
          role="img"
          aria-label="학생이 배치한 시설과 칸 사이 도로망"
          dangerouslySetInnerHTML={{ __html: cityMapSVG(plan) }}
        />
        <figcaption>
          큰 칸은 시설, 칸 사이의 선은 도로를 나타낸다. 실제 거리와 이동 시간은 별도로 조사해야 한다.
        </figcaption>
      </figure>
    );
  const roadTool = tool === "road" || tool === "erase";
  function place(index: number) {
    if (!onChange || disabled) return;
    if (!tool) {
      setNotice("먼저 놓을 시설을 골라 주세요.");
      return;
    }
    if (tool === "road") {
      setNotice("도로를 놓으려면 칸 사이의 통로를 누르세요.");
      return;
    }
    const cells = plan.cells.map((c, i) =>
      i === index
        ? tool === "erase"
          ? { type: "" as Facility, strategy: null }
          : { type: tool, strategy }
        : c,
    );
    onChange({ ...plan, cells });
    setNotice(
      tool === "erase"
        ? "시설을 지웠습니다. 도로는 그대로 남습니다."
        : `${facilityNames[tool]}${particle(facilityNames[tool],"을","를")} 배치했습니다.`,
    );
  }
  function road(id: string) {
    if (!onChange || disabled || !roadTool) return;
    const present = tool === "road" && !roads.has(id);
    onChange(setRoad(plan, id, present));
    setNotice(
      present
        ? "도로 한 구간을 연결했습니다."
        : "도로 한 구간을 지웠습니다.",
    );
  }
  const position = (row: number, col: number): CSSProperties => ({ gridRow: row, gridColumn: col });
  return (
    <div className="plan-map-editor">
      <p id="city-placement-tools" tabIndex={-1} className="tiny">① 시설 선택 → ② 전략 번호 선택 → ③ 칸 선택</p>
      <div className="map-tools" aria-label="놓을 요소">
        {Object.entries(facilityNames).map(([key, name]) => (
          <button
            type="button"
            key={key}
            aria-pressed={tool === key}
            onClick={() => {
              setTool(key as Facility);
              setNotice("전략 번호를 고른 뒤 원하는 칸에 시설을 놓으세요.");
            }}
            disabled={disabled}
          >
            <span className={"tool-dot tool-" + key} aria-hidden="true" />{name}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={tool === "road"}
          onClick={() => {
            setTool("road");
            setNotice("칸 사이의 통로를 누르면 도로가 생깁니다. 다시 누르면 지워집니다.");
          }}
          disabled={disabled}
        >
          도로망
        </button>
        <button
          type="button"
          aria-pressed={tool === "erase"}
          onClick={() => {
            setTool("erase");
            setNotice("지울 시설 칸이나 도로 구간을 눌러 주세요.");
          }}
          disabled={disabled}
        >
          지우기
        </button>
      </div>
      <label className="strategy-label">
        시설에 표시할 전략 번호
        <select
          value={strategy ?? ""}
          onChange={(e) => setStrategy(e.target.value === "" ? null : Number(e.target.value))}
          disabled={disabled}
        >
          <option value="">번호 없음</option>
          {[0, 1, 2].map((i) => (
            <option value={i} key={i}>
              전략 {i + 1}
            </option>
          ))}
        </select>
      </label>
      <p className="tiny">이미 놓은 시설에 번호를 붙이려면 같은 시설과 번호를 고른 뒤 그 칸을 다시 누르세요. 도로는 칸 사이를 누르세요.</p>
      <div
        className={"facility-grid " + (roadTool ? "road-mode" : "")}
        aria-label="5열 4행의 시설 칸과 칸 사이 도로망"
      >
        {Array.from({ length: (ROWS + 1) * (COLS + 1) }, (_, i) => {
          const row = Math.floor(i / (COLS + 1)),
            col = i % (COLS + 1);
          return (
            <span
              key={"j" + i}
              className={"road-junction " + (junctionUsed(roads, row, col) ? "present" : "")}
              style={position(row * 2 + 1, col * 2 + 1)}
              aria-hidden="true"
            />
          );
        })}
        {roadEdges.map((edge) => (
          <button
            key={edge.id}
            type="button"
            data-road={edge.id}
            className={
              "road-edge road-" + edge.orientation + (roads.has(edge.id) ? " present" : "")
            }
            style={position(
              edge.row * 2 + (edge.orientation === "h" ? 1 : 2),
              edge.col * 2 + (edge.orientation === "h" ? 2 : 1),
            )}
            aria-label={`${edge.orientation === "h" ? "가로" : "세로"} 도로 ${edge.row + 1}-${edge.col + 1}`}
            aria-pressed={roads.has(edge.id)}
            disabled={disabled || !roadTool}
            onClick={() => road(edge.id)}
          />
        ))}
        {plan.cells.map((cell, i) => (
          <button
            key={i}
            type="button"
            data-selected-strategy={cell.strategy===plan.selectedPlan && plan.section==="plans"}
            data-cell={i}
            data-type={cell.type}
            className="facility-cell"
            style={position(Math.floor(i / COLS) * 2 + 2, (i % COLS) * 2 + 2)}
            aria-label={`${Math.floor(i / COLS) + 1}행 ${(i % COLS) + 1}열 ${cell.type ? facilityNames[cell.type] : "빈 시설 칸"}${cell.strategy !== null ? ", 전략 " + (cell.strategy + 1) : ""}`}
            disabled={disabled}
            onClick={() => place(i)}
          >
            <span className="cell-coordinate" aria-hidden="true">{String.fromCharCode(65 + i % COLS)}{Math.floor(i / COLS) + 1}</span>
            <span className="cell-name">{cell.type==="service" ? <>생활<wbr/>시설</> : cell.type ? facilityNames[cell.type] : "+"}</span>
            {cell.type && cell.strategy !== null && <small>전략 {cell.strategy + 1}</small>}
          </button>
        ))}
      </div>
      <p className="map-notice" role="status" aria-live="polite">
        {notice}
      </p>
      <p className="tiny">
        시설 {plan.cells.filter((c) => c.type).length}/20칸 · 도로 {plan.roads.length}구간
      </p>
    </div>
  );
}
