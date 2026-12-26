import { NextRequest, NextResponse } from "next/server";
import { isKvConfigured } from "@/lib/kv";
import { getAllProjectsCached, syncProjects } from "@/lib/notion-cache";
import { sweepImagePresence } from "@/lib/image-presence";

export async function GET(req: NextRequest) {
  // CRON_SECRET 인증 (Vercel Cron은 Authorization 헤더로 전달)
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isKvConfigured()) {
    return NextResponse.json({ error: "KV가 설정되지 않았습니다" }, { status: 503 });
  }

  try {
    const result = await syncProjects();

    // 실적 카드 사진 유무 확인 차례 (잠금을 못 잡으면 null — 최근에 이미 돌았음)
    const imageSweep = await sweepImagePresence(await getAllProjectsCached());

    return NextResponse.json({
      ok: true,
      ...result,
      imageSweep,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("프로젝트 동기화 실패:", error);
    return NextResponse.json(
      { error: "동기화 중 오류가 발생했습니다" },
      { status: 500 },
    );
  }
}
