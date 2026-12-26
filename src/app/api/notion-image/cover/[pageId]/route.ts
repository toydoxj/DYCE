import { NextRequest } from "next/server";
import { Client } from "@notionhq/client";
import type { PageObjectResponse } from "@notionhq/client/build/src/api-endpoints";
import {
  streamNotionImage,
  imageMiss,
  isNotionImageConfigured,
} from "@/lib/notion-image";

const notion = new Client({ auth: process.env.NOTION_API_KEY });

// 본문에서 찾아볼 최상위 블록 수 — Notion API 한 번에 받을 수 있는 최대치
const BLOCK_SCAN_SIZE = 100;

// 페이지 본문에서 첫 번째 이미지 URL 추출 (커버 없을 때 폴백)
// 앞 100블록에 사진이 없고 블록이 더 남았으면 truncated=true — "사진 없음"으로 단정하지 않는다
async function getFirstBlockImage(
  pageId: string,
): Promise<{ url: string | null; truncated: boolean }> {
  const response = await notion.blocks.children.list({
    block_id: pageId,
    page_size: BLOCK_SCAN_SIZE,
  });

  for (const block of response.results) {
    if ("type" in block && block.type === "image") {
      const image = block.image;
      if (image.type === "file") return { url: image.file.url, truncated: false };
      if (image.type === "external") return { url: image.external.url, truncated: false };
    }
  }
  return { url: null, truncated: response.has_more };
}

// 이미지 프록시: 커버 → 본문 첫 이미지 순으로 탐색 후 바이너리 스트리밍
// /api/notion-image/cover/[pageId]
// 응답: 200 이미지 / 404 사진 없음·끝까지 확인하지 못함 / 502 조회 오류 / 503 키 미설정 (X-Image-Miss 헤더에 까닭)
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
    const page = (await notion.pages.retrieve({ page_id: pageId })) as PageObjectResponse;

    // 1순위: 커버 이미지
    if (page.cover?.type === "file") url = page.cover.file.url;
    else if (page.cover?.type === "external") url = page.cover.external.url;

    // 2순위: 본문 첫 이미지 블록
    if (!url) {
      ({ url, truncated } = await getFirstBlockImage(pageId));
    }
  } catch (error) {
    return imageMiss("cover", pageId, "lookup-error", error);
  }

  if (!url) {
    return imageMiss("cover", pageId, truncated ? "not-fully-checked" : "no-image");
  }

  return streamNotionImage("cover", pageId, url);
}
