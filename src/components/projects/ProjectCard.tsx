"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Project } from "@/types";
import { formatScale } from "@/lib/project-format";

interface ProjectCardProps {
  project: Project;
}

const CARD_BASE =
  "group flex h-full flex-col overflow-hidden rounded-2xl border border-surface-high bg-white transition-all duration-300 ease-standard motion-reduce:transition-none motion-reduce:hover:translate-y-0 hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)] hover:-translate-y-1";

// 카드 글 부분 (두 카드 공통) — 이름·진행단계·업무내용·규모(층수·연면적). 값이 없는 줄은 숨긴다
// 규모 줄은 카드가 격자 높이만큼 늘어나도 카드 아래에 붙는다
function CardBody({ project }: ProjectCardProps) {
  const scale = formatScale(project);

  return (
    <div className="flex flex-1 flex-col gap-3 p-5">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-heading font-bold text-navy line-clamp-2">
          {project.projectName}
        </h3>
        {project.status && (
          <Badge
            variant="secondary"
            className="shrink-0 rounded-full bg-brand/10 text-brand text-xs border-none"
          >
            {project.status}
          </Badge>
        )}
      </div>

      {project.workScope.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {project.workScope.map((w) => (
            <Badge key={w} variant="secondary" className="rounded-full text-xs font-normal bg-brand/10 text-brand border-none">
              {w}
            </Badge>
          ))}
        </div>
      )}

      {scale && (
        <p className="mt-auto border-t border-surface-high pt-3 text-xs text-slate">
          {scale}
        </p>
      )}
    </div>
  );
}

// 사진 없는 실적의 낮은 카드 — 그림 칸 없음
function CompactProjectCard({ project }: ProjectCardProps) {
  return (
    <Link href={`/projects/${project.id}`} className={`${CARD_BASE} sm:min-h-32`}>
      <CardBody project={project} />
    </Link>
  );
}

// 사진 카드 — 넓은 화면(sm 이상)에서는 격자 두 줄을 차지해 낮은 카드 두 장과 높이를 맞춘다
// 모든 카드가 한 칸 너비라 두 줄을 차지해도 읽는 순서는 바뀌지 않는다
// 사진을 내려받지 못하면(failed) 같은 높이를 유지하고 사진 칸에만 옅은 바탕을 둔다 (아이콘 없음)
function PhotoProjectCard({
  project,
  failed,
  onImageError,
}: ProjectCardProps & { failed: boolean; onImageError: () => void }) {
  return (
    <Link href={`/projects/${project.id}`} className={`${CARD_BASE} sm:row-span-2`}>
      <div
        className={`relative min-h-52 w-full flex-1 overflow-hidden sm:min-h-40 ${failed ? "bg-surface-low" : ""}`}
        data-photo-failed={failed ? "true" : undefined}
      >
        {!failed && (
          <Image
            src={project.coverImage!}
            alt={project.projectName}
            fill
            className="object-cover transition-transform duration-500 ease-standard group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            onError={onImageError}
          />
        )}
      </div>
      <div className="flex flex-none flex-col">
        <CardBody project={project} />
      </div>
    </Link>
  );
}

// 사진 카드로 그릴지 — 판정이 has 이거나, 상태를 달지 않은(unknown) 경우만 사진을 시도한다
function showsPhoto(project: Project): boolean {
  const state = project.imageState ?? "unknown";
  return !!project.coverImage && state !== "none";
}

export function ProjectCard({ project }: ProjectCardProps) {
  // 사진을 내려받지 못해도 카드 높이는 그대로 둔다 (낮은 카드로 줄이지 않음)
  const [imgError, setImgError] = useState(false);

  if (!showsPhoto(project)) {
    return <CompactProjectCard project={project} />;
  }
  return (
    <PhotoProjectCard
      project={project}
      failed={imgError}
      onImageError={() => setImgError(true)}
    />
  );
}
