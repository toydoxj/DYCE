import { NextRequest } from "next/server";
import { Client } from "@notionhq/client";
import {
  streamNotionImage,
  imageMiss,
  isNotionImageConfigured,
} from "@/lib/notion-image";

const notion = new Client({ auth: process.env.NOTION_API_KEY });

// 블록 이미지 프록시: Notion 임시 URL 만료 문제 해결
// /api/notion-image/block/[blockId]
// 응답: 200 이미지 / 404 사진 없음 / 502 조회 오류 / 503 키 미설정 (X-Image-Miss 헤더에 까닭)
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ blockId: string }> },
) {
  const { blockId } = await params;

  if (!isNotionImageConfigured()) {
    return imageMiss("block", blockId, "not-configured");
  }

  let url: string | null = null;
  try {
    const block = await notion.blocks.retrieve({ block_id: blockId });

    if ("type" in block && block.type === "image") {
      const image = block.image;
      if (image.type === "file") url = image.file.url;
      else if (image.type === "external") url = image.external.url;
    }
  } catch (error) {
    return imageMiss("block", blockId, "lookup-error", error);
  }

  if (!url) {
    return imageMiss("block", blockId, "no-image");
  }

  return streamNotionImage("block", blockId, url);
}
