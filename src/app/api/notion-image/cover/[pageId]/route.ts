import { NextRequest, after } from "next/server";
import {
  streamNotionImage,
  imageMiss,
  isNotionImageConfigured,
} from "@/lib/notion-image";
import { lookupCoverImage } from "@/lib/notion-cover-lookup";
import { recordCoverVerdict } from "@/lib/image-presence";

// 확정 결과를 응답 뒤에 사진 판정표에 적는다 (응답을 늦추지 않음)
// 실적 목록의 커버 프록시 대상이 아닌 id 는 적지 않는다
function recordVerdict(pageId: string, has: boolean): void {
  after(() => recordCoverVerdict(pageId, has));
}

// 이미지 프록시: 커버 → 본문 첫 이미지 순으로 탐색 후 바이너리 스트리밍
// /api/notion-image/cover/[pageId]
// 응답: 200 이미지 / 404 사진 없음·끝까지 확인하지 못함 / 502 조회 오류 / 503 키 미설정 (X-Image-Miss 헤더에 까닭)
// 사진을 찾았거나 "사진 없음"이 확정되면 판정표에도 적는다. 오류·끝까지 못 봄은 적지 않는다
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ pageId: string }> },
) {
  const { pageId } = await params;

  if (!isNotionImageConfigured()) {
    return imageMiss("cover", pageId, "not-configured");
  }

  let url: string | null = null;
  let truncated = false;
  try {
    ({ url, truncated } = await lookupCoverImage(pageId));
  } catch (error) {
    return imageMiss("cover", pageId, "lookup-error", error);
  }

  if (!url) {
    if (!truncated) recordVerdict(pageId, false);
    return imageMiss("cover", pageId, truncated ? "not-fully-checked" : "no-image");
  }

  recordVerdict(pageId, true);
  return streamNotionImage("cover", pageId, url);
}
