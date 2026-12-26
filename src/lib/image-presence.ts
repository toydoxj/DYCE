// 실적 카드 사진 유무 판정 — KV 판정표 읽기·쓰기와 조금씩 확인하는 차례
//
// 흐름
// 1. 목록을 그릴 때 판정표를 KV 에서 한 번 읽는다 (Notion 호출 0)
// 2. 목록 응답을 보낸 뒤(after) 확인 차례를 한 번 시도한다. 잠금으로 10분에 한 차례만,
//    한 차례에 최대 SWEEP_LIMIT 건·SWEEP_BUDGET_MS 안에서만 Notion 을 본다
// 3. 하루 한 번 Cron(/api/revalidate-projects)도 같은 차례를 돈다
// 4. 커버 프록시가 사진을 내주거나 "사진 없음"을 확정하면 그 결과도 판정표에 적는다
//    (실적 목록의 커버 프록시 대상 id 일 때만)
// 확정 결과(사진 있음·사진 없음)만 적고, 조회 오류·끝까지 못 봄은 적지 않는다.
// 확인을 시도한 시각은 판정과 따로 적고, 다음 차례는 오래전에 시도한 순서로 고른다.
import { CACHE_KEYS, isKvConfigured, kvHashGetAll, kvHashSet, kvSetIfAbsent } from "./kv";
import { isNotionImageConfigured } from "./notion-image";
import { lookupCoverImage } from "./notion-cover-lookup";
import { getAllProjectsCached } from "./notion-cache";
import {
  type AttemptMap,
  type CheckOutcome,
  type ImageVerdict,
  type ImageVerdictMap,
  isImageVerdict,
  pickSweepTargets,
  recordIfListed,
  runSweep,
} from "./image-presence-core";

// 한 차례에 확인할 최대 건수 — 확인 1건은 Notion 호출 1~2회
const SWEEP_LIMIT = 40;

// 한 차례의 시간 상한 — 넘으면 남은 대상은 다음 차례로 미룬다
const SWEEP_BUDGET_MS = 20_000;

// 확인 차례 사이 최소 간격(잠금 만료) — 목록을 자주 열어도 Notion 호출이 몰리지 않게
const SWEEP_INTERVAL_S = 10 * 60;

// 이 서버 인스턴스가 마지막으로 읽은 판정표 — KV 조회가 잠깐 실패해도 직전 판정으로 그린다
let lastVerdicts: ImageVerdictMap | null = null;

const nowIso = () => new Date().toISOString();

// 판정표를 읽는다
// - KV 미설정이면 null
// - 조회 실패면 이 인스턴스가 직전에 읽은 판정표, 그것도 없으면 null
//   (null 이면 커버 경로 카드는 낮은 카드로 그린다)
// - 모양이 틀린 칸은 버린다
export async function readImageVerdicts(): Promise<ImageVerdictMap | null> {
  let raw: Record<string, unknown> | null;
  try {
    raw = await kvHashGetAll(CACHE_KEYS.IMAGE_PRESENCE);
  } catch (error) {
    console.error("사진 판정표 조회 실패 — 직전 판정으로 표시:", error);
    return lastVerdicts;
  }
  if (raw === null) return null;

  const verdicts: ImageVerdictMap = {};
  for (const [id, value] of Object.entries(raw)) {
    if (isImageVerdict(value)) verdicts[id] = value;
  }
  lastVerdicts = verdicts;
  return verdicts;
}

// 시도 시각표를 읽는다. 미설정·실패면 null
async function readAttempts(): Promise<AttemptMap | null> {
  let raw: Record<string, unknown> | null;
  try {
    raw = await kvHashGetAll(CACHE_KEYS.IMAGE_ATTEMPTS);
  } catch (error) {
    console.error("사진 확인 시도 시각 조회 실패:", error);
    return null;
  }
  if (raw === null) return null;

  const attempts: AttemptMap = {};
  for (const [id, value] of Object.entries(raw)) {
    if (typeof value === "string") attempts[id] = value;
  }
  return attempts;
}

// 판정 한 칸을 적는다 (다른 칸은 건드리지 않음)
export async function saveImageVerdict(id: string, verdict: ImageVerdict): Promise<void> {
  await kvHashSet(CACHE_KEYS.IMAGE_PRESENCE, id, verdict);
}

// 시도 시각 한 칸을 적는다
async function markAttempt(id: string, at: string): Promise<void> {
  await kvHashSet(CACHE_KEYS.IMAGE_ATTEMPTS, id, at);
}

// 커버 프록시의 확정 결과를 적는다 — 실적 목록의 커버 프록시 대상 id 일 때만
export async function recordCoverVerdict(id: string, has: boolean): Promise<void> {
  if (!isKvConfigured()) return;
  let projects: { id: string; coverImage: string | null }[];
  try {
    projects = await getAllProjectsCached();
  } catch (error) {
    console.error("사진 판정 저장 생략 — 실적 목록 조회 실패:", error instanceof Error ? error.name : "unknown");
    return;
  }
  await recordIfListed({ id, has, projects, save: saveImageVerdict, now: nowIso });
}

// Notion 을 한 번 확인한다
async function checkCoverImage(id: string): Promise<CheckOutcome> {
  try {
    const { url, truncated } = await lookupCoverImage(id);
    if (url) return "found";
    return truncated ? "truncated" : "none";
  } catch (error) {
    console.error(`[image-presence] check=error id=${id}`, error instanceof Error ? error.name : "unknown");
    return "error";
  }
}

// 확인 차례 한 번 — 잠금을 못 잡으면(다른 차례 진행 중·간격 안) 아무것도 하지 않는다
export async function sweepImagePresence(
  projects: { id: string; coverImage: string | null }[],
): Promise<{ checked: number; saved: number; kept: number } | null> {
  if (!isKvConfigured() || !isNotionImageConfigured()) return null;
  if (!(await kvSetIfAbsent(CACHE_KEYS.IMAGE_SWEEP_LOCK, nowIso(), SWEEP_INTERVAL_S))) {
    return null;
  }

  // 시도 시각표를 읽지 못하면 이번 차례는 건너뛴다 (빈 표로 보고 처음부터 다시 보지 않게)
  const attempts = await readAttempts();
  if (attempts === null) return null;

  const targets = pickSweepTargets(projects, attempts, SWEEP_LIMIT);
  const result = await runSweep({
    targets,
    check: checkCoverImage,
    save: saveImageVerdict,
    markAttempt,
    now: nowIso,
    deadlineMs: Date.now() + SWEEP_BUDGET_MS,
  });
  console.info(
    `[image-presence] sweep checked=${result.checked} saved=${result.saved} kept=${result.kept} targets=${targets.length}`,
  );
  return result;
}
