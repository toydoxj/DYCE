import { Project } from "@/types";

// 대표 실적 — 수행실적 목록 위 큰 사진 영역과 상세의 "프로젝트 요약"에 쓴다.
//
// 구성(2026-12-26 회사 결정 2A): 설계·검토 6건, 점검·진단 3건의 두 묶음.
// 사진은 Notion 원본(이미지 프록시)에서 온다.
//
// challenge·solution·result(과제 → 구조 해법 → 결과)는 회사가 문구를 줄 때만 채운다.
// 비어 있으면 상세에서 그 칸을 숨긴다. 임의 문구를 넣지 않는다.

export interface FeaturedProjectEntry {
  id: string; // Notion 마스터 DB 페이지 id (= Project.id)
  challenge?: string;
  solution?: string;
  result?: string;
}

export interface FeaturedGroup {
  key: string;
  title: string;
  titleEn: string;
  entries: FeaturedProjectEntry[];
}

export const FEATURED_GROUPS: FeaturedGroup[] = [
  {
    key: "design",
    title: "설계·검토",
    titleEn: "Design & Review",
    entries: [
      { id: "325e8498-6c86-8049-8d76-c89b9680b7a2" }, // 롯데백화점 안산점 신관 신축공사
      { id: "326e8498-6c86-80ad-bf24-d1fae174afc0" }, // 익산-대야 복선전철 대야역사
      { id: "326e8498-6c86-80c1-a108-cf25d49a19e3" }, // 오성화학 예산공장
      { id: "340e8498-6c86-80f3-8c17-d4cd1f10868b" }, // 성우하이텍 멕시코 공장
      { id: "327e8498-6c86-8032-9a97-f0d030d053e6" }, // 동해남부선 덕하차량기지
      { id: "326e8498-6c86-80eb-b2b1-c4044d9c1e29" }, // 죽미령 알로하평화관
    ],
  },
  {
    key: "inspection",
    title: "점검·진단",
    titleEn: "Inspection & Diagnosis",
    entries: [
      { id: "325e8498-6c86-8087-b723-dc01b1587850" }, // KCC본사
      { id: "322e8498-6c86-80ed-ba37-c9d0736e9efa" }, // 현대모비스 김천공장 에어백금형동
      { id: "311e8498-6c86-80d6-b73a-e332f6ba1c05" }, // 국립광주박물관
    ],
  },
];

const ENTRY_BY_ID = new Map(
  FEATURED_GROUPS.flatMap((g) => g.entries).map((e) => [e.id, e]),
);

export function getFeaturedEntry(id: string): FeaturedProjectEntry | null {
  return ENTRY_BY_ID.get(id) ?? null;
}

export interface ResolvedFeaturedGroup {
  key: string;
  title: string;
  titleEn: string;
  projects: Project[];
}

// 전체 실적에서 묶음별 대표 실적을 목록 순서대로 찾는다. 원본에서 빠진 id 는 건너뛰고, 빈 묶음은 뺀다
export function resolveFeaturedGroups(projects: Project[]): ResolvedFeaturedGroup[] {
  const byId = new Map(projects.map((p) => [p.id, p]));
  return FEATURED_GROUPS.map((g) => ({
    key: g.key,
    title: g.title,
    titleEn: g.titleEn,
    projects: g.entries
      .map((e) => byId.get(e.id))
      .filter((p): p is Project => p !== undefined),
  })).filter((g) => g.projects.length > 0);
}
