import type { Metadata } from "next";
import { HeroFrameConcept } from "@/components/preview/HeroFrameConcept";

// ③ 첫 화면 시안 미리보기 — 운영 첫 화면(/)과 분리된 경로. 채택 전까지 검색에 노출하지 않는다
export const metadata: Metadata = {
  title: "첫 화면 시안 (골조)",
  robots: { index: false, follow: false },
};

export default function HeroFramePreviewPage() {
  return <HeroFrameConcept />;
}
