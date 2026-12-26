// Notion 이미지 프록시 공통 로직
// 302 redirect 대신 바이너리를 직접 스트리밍한다. redirect는 Notion signed URL
// (1시간 만료)을 클라이언트에 넘기므로 CDN 캐싱이 무의미했고, 카드 하나당 Notion
// API 호출이 매번 발생했다. 스트리밍하면 응답 자체가 CDN에 캐싱되어 캐시 유효
// 기간 동안 Notion 호출이 사라진다.
import { isNotionClientError } from "@notionhq/client";

// 하루 보관 + 일주일간 stale 허용 (만료 후 백그라운드 갱신)
const CACHE_CONTROL = "public, s-maxage=86400, stale-while-revalidate=604800";

// 이미지 부재는 짧게만 캐싱 — 나중에 이미지를 추가해도 곧 반영되도록
const MISS_CACHE_CONTROL = "public, s-maxage=60";

// 조회 오류는 캐싱하지 않는다 — 일시 오류가 "사진 없음"처럼 굳지 않도록
const ERROR_CACHE_CONTROL = "no-store";

// 응답 헤더 이름 — 운영에서 404/5xx 의 원인을 바깥에서도 가를 수 있게 한다
const MISS_HEADER = "X-Image-Miss";

export type ImageRoute = "cover" | "block";

// 이미지를 내주지 못한 까닭
// - no-image: Notion 페이지·블록에 사진이 없음 (404, 짧게 캐싱)
// - not-fully-checked: 커버가 없고 본문 앞 100블록에도 사진이 없으나 블록이 더 있어
//   끝까지 확인하지 못함 (404, 짧게 캐싱 — "사진 없음"과 로그·헤더로 구분)
// - not-configured: NOTION_API_KEY 미설정 (503)
// - lookup-error: Notion API 조회 실패 — 권한·없는 id·rate limit 등 (502)
// - upstream-error: Notion 파일 URL 내려받기 실패 (502)
export type ImageMissReason =
  | "no-image"
  | "not-fully-checked"
  | "not-configured"
  | "lookup-error"
  | "upstream-error";

const STATUS_BY_REASON: Record<ImageMissReason, number> = {
  "no-image": 404,
  "not-fully-checked": 404,
  "not-configured": 503,
  "lookup-error": 502,
  "upstream-error": 502,
};

export function isNotionImageConfigured(): boolean {
  return !!process.env.NOTION_API_KEY?.trim();
}

// 오류에서 로그에 남길 짧은 코드만 뽑는다 (signed URL·본문은 남기지 않음)
function errorCode(error: unknown): string {
  if (isNotionClientError(error)) {
    const status = "status" in error ? ` status=${String(error.status)}` : "";
    return `code=${error.code}${status}`;
  }
  if (error instanceof Error) return `error=${error.name}`;
  return "error=unknown";
}

// 로그 한 줄 — `miss=` 값으로 "사진 없음"과 "조회 오류"를 grep 으로 가를 수 있다
export function logImageMiss(
  route: ImageRoute,
  id: string,
  reason: ImageMissReason,
  detail?: unknown,
): void {
  const base = `[notion-image/${route}] miss=${reason} id=${id}`;
  if (reason === "no-image" || reason === "not-fully-checked") {
    console.info(base);
    return;
  }
  const suffix =
    detail === undefined
      ? ""
      : typeof detail === "string"
        ? ` ${detail}`
        : ` ${errorCode(detail)}`;
  console.error(`${base}${suffix}`);
}

export function imageMissResponse(reason: ImageMissReason): Response {
  return new Response(null, {
    status: STATUS_BY_REASON[reason],
    headers: {
      "Cache-Control":
        reason === "no-image" || reason === "not-fully-checked"
          ? MISS_CACHE_CONTROL
          : ERROR_CACHE_CONTROL,
      [MISS_HEADER]: reason,
    },
  });
}

// 까닭을 로그에 남기고 그에 맞는 응답을 만든다
export function imageMiss(
  route: ImageRoute,
  id: string,
  reason: ImageMissReason,
  detail?: unknown,
): Response {
  logImageMiss(route, id, reason, detail);
  return imageMissResponse(reason);
}

// Notion 이미지 URL을 받아 바이너리를 그대로 흘려보낸다
export async function streamNotionImage(
  route: ImageRoute,
  id: string,
  url: string,
): Promise<Response> {
  let upstream: Response;
  try {
    upstream = await fetch(url);
  } catch (error) {
    return imageMiss(route, id, "upstream-error", error);
  }

  if (!upstream.ok || !upstream.body) {
    return imageMiss(route, id, "upstream-error", `upstream_status=${upstream.status}`);
  }

  const headers = new Headers({
    "Content-Type": upstream.headers.get("content-type") ?? "image/jpeg",
    "Cache-Control": CACHE_CONTROL,
  });

  const contentLength = upstream.headers.get("content-length");
  if (contentLength) headers.set("Content-Length", contentLength);

  return new Response(upstream.body, { status: 200, headers });
}
