import { Project } from "@/types";

// 대표 실적 — 수행실적 목록 위 큰 사진 영역과 상세의 "프로젝트 요약"에 쓴다.
//
// 지금 목록은 확정 전 "후보" 12건이다(2026-12-26). 고른 기준은 원본 자료에 있는 사실뿐이다:
// 운영 사이트에서 사진이 실제로 나오는지, 용도·구조형식·규모 칸이 채워졌는지, 용도가 겹치지 않는지.
// 확정·순서 변경·사진 공개 허락은 회사가 정한다.
//
// challenge·solution·result(과제 → 구조 해법 → 결과)는 회사가 문구를 줄 때만 채운다.
// 비어 있으면 상세에서 그 칸을 숨긴다. 임의 문구를 넣지 않는다.

export interface FeaturedProjectEntry {
  id: string; // Notion 마스터 DB 페이지 id (= Project.id)
  challenge?: string;
  solution?: string;
  result?: string;
}

export const FEATURED_PROJECTS: FeaturedProjectEntry[] = [
  { id: "325e8498-6c86-8087-b723-dc01b1587850" }, // KCC본사
  { id: "325e8498-6c86-8049-8d76-c89b9680b7a2" }, // 롯데백화점 안산점 신관 신축공사
  { id: "322e8498-6c86-80ed-ba37-c9d0736e9efa" }, // 현대모비스 김천공장 에어백금형동
  { id: "362e8498-6c86-80e6-a661-c948c0467479" }, // 한국은행 인천본부
  { id: "313e8498-6c86-8059-887f-f132f110bc0d" }, // 154kV 북과천변전소 토건공사 설계용역
  { id: "326e8498-6c86-80ad-bf24-d1fae174afc0" }, // 익산-대야 복선전철 대야역사
  { id: "311e8498-6c86-80d6-b73a-e332f6ba1c05" }, // 국립광주박물관
  { id: "327e8498-6c86-8032-9a97-f0d030d053e6" }, // 동해남부선 덕하차량기지
  { id: "326e8498-6c86-80c1-a108-cf25d49a19e3" }, // 오성화학 예산공장
  { id: "340e8498-6c86-80f3-8c17-d4cd1f10868b" }, // 성우하이텍 멕시코 공장
  { id: "365e8498-6c86-8083-a061-f5b6ddbf0177" }, // 크래프톤 정글 프로젝트
  { id: "326e8498-6c86-80eb-b2b1-c4044d9c1e29" }, // 죽미령 알로하평화관
];

const ENTRY_BY_ID = new Map(FEATURED_PROJECTS.map((e) => [e.id, e]));

export function getFeaturedEntry(id: string): FeaturedProjectEntry | null {
  return ENTRY_BY_ID.get(id) ?? null;
}

// 미리보기 전용 사진 — 서버 환경변수 PREVIEW_LOCAL_PHOTOS=1 일 때만 대표 실적 사진을
// public/preview-photos/<id>.jpg 로 바꾼다. 이 폴더는 저장소에 넣지 않는다(사진 출처·공개 허락 미확인).
// 운영(변수 없음)에서는 아무것도 바꾸지 않는다.
export function isPreviewLocalPhotos(): boolean {
  return process.env.PREVIEW_LOCAL_PHOTOS === "1";
}

export function withPreviewPhoto(project: Project): Project {
  if (!isPreviewLocalPhotos() || !ENTRY_BY_ID.has(project.id)) return project;
  return { ...project, coverImage: `/preview-photos/${project.id}.jpg` };
}

// 전체 실적에서 대표 실적을 목록 순서대로 찾는다. 원본에서 빠진 id 는 건너뛴다
export function resolveFeaturedProjects(projects: Project[]): Project[] {
  const byId = new Map(projects.map((p) => [p.id, p]));
  return FEATURED_PROJECTS.map((e) => byId.get(e.id))
    .filter((p): p is Project => p !== undefined)
    .map(withPreviewPhoto);
}
