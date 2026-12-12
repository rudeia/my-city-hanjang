import { cleanCityPlan, newCityPlan, type CityPlan } from "./model";
export type PlanDocument = { version: 1; planning: CityPlan };
// Never open or migrate the former shared localStorage draft.
export const STORAGE_KEY = "my-city-hanjang:tab-draft:v1";
export const MAX_FILE_BYTES = 2_000_000;
export const FILE_SIZE_MESSAGE = "활동 파일이 2MB를 넘습니다. 2MB 이하의 활동 파일을 선택하세요.";
export function blankDocument(): PlanDocument {
  return { version: 1, planning: newCityPlan() };
}
export function parseActivityFile(text: string): PlanDocument {
  if (new TextEncoder().encode(text).length > MAX_FILE_BYTES)
    throw Error(FILE_SIZE_MESSAGE);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw Error("JSON 형식을 읽을 수 없습니다. ‘활동 파일 저장’으로 받은 파일을 선택하세요.");
  }
  if (!parsed || typeof parsed !== "object" || (parsed as { version?: number }).version !== 1)
    throw Error("‘도시 한 장’에서 저장한 활동 파일을 선택하세요.");
  return { version: 1, planning: cleanCityPlan((parsed as { planning?: unknown }).planning) };
}
export function endTabActivity() {
  // Only this app's new, tab-scoped draft. Never clear the browser's storage.
  sessionStorage.removeItem(STORAGE_KEY);
}
export function startTabActivity(initialEntry: boolean): PlanDocument | null {
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  // A new tab with an opener can inherit a copy of sessionStorage.
  // Only an ordinary refresh of an existing tab should resume the activity.
  if (initialEntry && navigation?.type === "reload") return readSavedDocument();
  endTabActivity();
  return null;
}
export function readSavedDocument(): PlanDocument | null {
  const text = sessionStorage.getItem(STORAGE_KEY);
  return text === null ? null : parseActivityFile(text);
}
export function readDocument(): PlanDocument {
  return readSavedDocument() ?? blankDocument();
}
export async function writeDocument(document: PlanDocument) {
  const checked = parseActivityFile(JSON.stringify(document));
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(checked));
  } catch {
    throw Error("이 탭에 임시 저장하지 못했습니다. 화면을 닫기 전에 ‘활동 파일 저장’을 눌러 내용을 보관하세요.");
  }
}
export function activityFile(document: PlanDocument) {
  const checked = parseActivityFile(JSON.stringify(document));
  return JSON.stringify(checked, null, 2);
}
