import { Project } from "@/types";

// 층수 문구 — 값이 있는 쪽만 쓴다 (예: "지상 8층 · 지하 5층", "지상 3층")
export function formatFloors(project: Project): string | null {
  const parts: string[] = [];
  if (project.aboveGroundFloors) parts.push(`지상 ${project.aboveGroundFloors}층`);
  if (project.undergroundFloors) parts.push(`지하 ${project.undergroundFloors}층`);
  return parts.length > 0 ? parts.join(" · ") : null;
}

// 연면적 문구 (예: "6,045.51m²")
export function formatFloorArea(project: Project): string | null {
  return project.totalFloorArea
    ? `${project.totalFloorArea.toLocaleString("ko-KR")}m²`
    : null;
}

// 규모 한 줄 — 층수와 연면적 중 있는 것만 잇는다. 둘 다 없으면 null
export function formatScale(project: Project): string | null {
  const parts = [formatFloors(project), formatFloorArea(project)].filter(
    (v): v is string => v !== null,
  );
  return parts.length > 0 ? parts.join(" · ") : null;
}
