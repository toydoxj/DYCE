// 프로젝트 페이지의 대표 사진 찾기 — 커버 프록시와 사진 유무 판정이 같은 규칙을 쓴다
import { Client } from "@notionhq/client";
import type { PageObjectResponse } from "@notionhq/client/build/src/api-endpoints";

let client: Client | null = null;

// Notion 클라이언트는 처음 쓸 때 만든다 (빌드 시 키가 없어도 깨지지 않게)
function getNotion(): Client {
  if (!client) client = new Client({ auth: process.env.NOTION_API_KEY });
  return client;
}

// 본문에서 찾아볼 최상위 블록 수 — Notion API 한 번에 받을 수 있는 최대치
const BLOCK_SCAN_SIZE = 100;

// 찾은 결과
// - url: 사진 주소 (Notion 임시 URL 또는 외부 URL). 없으면 null
// - truncated: 사진이 없고 앞 100블록 뒤에 블록이 더 있음 — "사진 없음"으로 단정하지 않는다
export interface CoverLookup {
  url: string | null;
  truncated: boolean;
}

// 페이지 본문에서 첫 번째 이미지 URL 추출 (커버 없을 때 폴백)
async function getFirstBlockImage(pageId: string): Promise<CoverLookup> {
  const response = await getNotion().blocks.children.list({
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

// 커버 → 본문 첫 이미지 순으로 찾는다. 조회 실패는 예외로 던진다 (호출하는 쪽이 오류로 처리)
export async function lookupCoverImage(pageId: string): Promise<CoverLookup> {
  const page = (await getNotion().pages.retrieve({ page_id: pageId })) as PageObjectResponse;

  if (page.cover?.type === "file") return { url: page.cover.file.url, truncated: false };
  if (page.cover?.type === "external") return { url: page.cover.external.url, truncated: false };

  return getFirstBlockImage(pageId);
}
