// 실적 카드의 사진 유무 판정 — 순수 함수만 둔다 (KV·Notion 을 부르지 않음)
//
// 목록 카드는 화면을 그리기 전에 사진 유무를 알아야 한다. 그래야 회색 칸으로
// 떴다가 줄어드는 움직임이 없다. 판정은 서버가 Notion 을 조금씩 확인해 KV 에
// 쌓아 두고, 목록을 그릴 때는 그 판정표를 한 번만 읽는다.
// 이 파일은 node --test 로 바로 시험할 수 있게 외부 import 를 두지 않는다.

// 카드가 쓰는 사진 상태
// - has: 사진 카드 (그림 칸 있음)
// - none: 낮은 카드 (그림 칸 없음)
// - unknown: 상태를 달지 않은 카드 (목록 페이지 밖) — 사진을 시도하고, 실패하면 낮은 카드로 바뀐다
export type ImageState = "has" | "none" | "unknown";

// 판정표 한 칸 — 마지막으로 확정한 결과와 그 시각(ISO)
export interface ImageVerdict {
  has: boolean;
  at: string;
}

// 프로젝트 id → 판정
export type ImageVerdictMap = Record<string, ImageVerdict>;

// Notion 확인 한 번의 결과
// - found: 커버 또는 본문 첫 단계에서 사진을 찾음
// - none: 커버가 없고 본문 블록을 끝까지 봤는데 사진이 없음
// - truncated: 앞 100블록에 사진이 없지만 블록이 더 있어 끝까지 보지 못함
// - error: 조회 실패 (권한·rate limit·네트워크 등)
export type CheckOutcome = "found" | "none" | "truncated" | "error";

// 판정표 접두 — dy-task 가 사진 종류를 모를 때(unknown·cover) 쓰는 커버 프록시 경로
export const COVER_ROUTE_PREFIX = "/api/notion-image/cover/";

// 확인 결과를 판정으로 바꾼다. 확정이 아닌 결과는 null — 직전 판정을 그대로 둔다
// (조회 오류나 끝까지 못 본 결과를 "사진 없음"으로 저장하지 않기 위함)
export function verdictFromOutcome(outcome: CheckOutcome, now: string): ImageVerdict | null {
  if (outcome === "found") return { has: true, at: now };
  if (outcome === "none") return { has: false, at: now };
  return null;
}

// 판정표 값이 올바른 모양인지 확인 (KV 에 다른 값이 들어 있어도 깨지지 않게)
export function isImageVerdict(value: unknown): value is ImageVerdict {
  if (typeof value !== "object" || value === null) return false;
  const v = value as { has?: unknown; at?: unknown };
  return typeof v.has === "boolean" && typeof v.at === "string";
}

// 카드에 쓸 사진 상태를 정한다
// - coverImage 가 없으면(dy-task 가 "none"으로 확정) 낮은 카드
// - 본문 이미지 블록 경로(dy-task 가 "block"으로 확정)는 사진 카드
// - 커버 프록시 경로(dy-task 가 모름)는 판정표를 따른다. 아직 확인하지 않았으면 낮은 카드
// - 판정표를 읽지 못했으면(verdicts === null, KV 오류·미설정)도 낮은 카드 — 사진을 시도하면
//   대부분 404 로 줄어드는 움직임과 카드마다 Notion 조회가 생기기 때문이다
export function resolveImageState(
  project: { id: string; coverImage: string | null },
  verdicts: ImageVerdictMap | null,
): ImageState {
  if (!project.coverImage) return "none";
  if (!project.coverImage.startsWith(COVER_ROUTE_PREFIX)) return "has";
  if (verdicts === null) return "none";
  const verdict = verdicts[project.id];
  if (!verdict) return "none";
  return verdict.has ? "has" : "none";
}

// 프로젝트 id → 마지막으로 확인을 시도한 시각(ISO). 결과와 상관없이 시도마다 적는다
export type AttemptMap = Record<string, string>;

// 커버 프록시 대상인지 (dy-task 가 사진 종류를 모르는 실적)
function isCoverRoute(p: { coverImage: string | null }): boolean {
  return !!p.coverImage && p.coverImage.startsWith(COVER_ROUTE_PREFIX);
}

// 이번 확인 차례에 볼 프로젝트 id 를 고른다
// 시도한 적 없는 것부터, 그다음 오래전에 시도한 것부터 limit 개.
// 판정 시각이 아니라 시도 시각으로 고르므로, 오류가 이어지는 실적이 앞자리를 계속 차지하지 않는다
export function pickSweepTargets(
  projects: { id: string; coverImage: string | null }[],
  attempts: AttemptMap,
  limit: number,
): string[] {
  const candidates = projects.filter(isCoverRoute);
  const never = candidates.filter((p) => !attempts[p.id]).map((p) => p.id);
  const tried = candidates
    .filter((p) => !!attempts[p.id])
    .sort((a, b) => attempts[a.id].localeCompare(attempts[b.id]))
    .map((p) => p.id);
  return [...never, ...tried].slice(0, Math.max(0, limit));
}

// 표지 주소로 들어온 id 가 실적 목록의 커버 프록시 대상일 때만 판정을 저장한다
// (목록에 없는 페이지 id 로 판정표에 칸이 생기지 않게)
export async function recordIfListed(options: {
  id: string;
  has: boolean;
  projects: { id: string; coverImage: string | null }[];
  save: (id: string, verdict: ImageVerdict) => Promise<void>;
  now: () => string;
}): Promise<boolean> {
  const listed = options.projects.some((p) => p.id === options.id && isCoverRoute(p));
  if (!listed) return false;
  await options.save(options.id, { has: options.has, at: options.now() });
  return true;
}

// 확인 차례 하나를 돈다. 확인 함수와 저장 함수를 밖에서 받는다 (시험에서 가짜를 넣는다)
// - 시도 시각은 결과와 상관없이 적는다 (markAttempt)
// - 판정은 확정 결과만 저장한다. 오류·끝까지 못 봄은 저장하지 않아 직전 판정이 남는다
// - 시간 상한(deadlineMs, Date.now 기준)을 넘으면 남은 대상은 다음 차례로 미룬다
export async function runSweep(options: {
  targets: string[];
  check: (id: string) => Promise<CheckOutcome>;
  save: (id: string, verdict: ImageVerdict) => Promise<void>;
  markAttempt: (id: string, at: string) => Promise<void>;
  now: () => string;
  deadlineMs: number;
  clock?: () => number;
}): Promise<{ checked: number; saved: number; kept: number }> {
  const clock = options.clock ?? Date.now;
  let checked = 0;
  let saved = 0;
  let kept = 0;
  for (const id of options.targets) {
    if (clock() >= options.deadlineMs) break;
    let outcome: CheckOutcome;
    try {
      outcome = await options.check(id);
    } catch {
      outcome = "error";
    }
    checked += 1;
    await options.markAttempt(id, options.now());
    const verdict = verdictFromOutcome(outcome, options.now());
    if (verdict) {
      await options.save(id, verdict);
      saved += 1;
    } else {
      kept += 1;
    }
  }
  return { checked, saved, kept };
}
