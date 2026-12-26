"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Project } from "@/types";
import { formatScale } from "@/lib/project-format";
import { Building, Ruler, Layers } from "lucide-react";

interface ProjectCardProps {
  project: Project;
}

const CARD_BASE =
  "group overflow-hidden rounded-2xl bg-white transition-all duration-300 hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)] hover:-translate-y-1";

// 이름 + 진행단계 배지 (두 카드 공통)
function CardTitle({ project }: { project: Project }) {
  return (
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
  );
}

// 사진 없는 실적의 낮은 카드 — 그림 칸 없이 이름·진행단계·업무내용·규모만. 값이 없는 줄은 숨긴다
function CompactProjectCard({ project }: ProjectCardProps) {
  const scale = formatScale(project);

  return (
    <Link
      href={`/projects/${project.id}`}
      className={`${CARD_BASE} flex h-full min-h-36 flex-col gap-4 p-5`}
    >
      <CardTitle project={project} />

      {project.workScope.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {project.workScope.map((w) => (
            <Badge key={w} variant="secondary" className="rounded-full text-xs font-normal bg-brand/10 text-brand border-none">
              {w}
            </Badge>
          ))}
        </div>
      )}

      {/* 사진 카드 옆에서 늘어나도 규모 줄은 카드 아래에 붙는다 */}
      {scale && (
        <p className="mt-auto border-t border-surface-high pt-3 text-xs text-slate">
          {scale}
        </p>
      )}
    </Link>
  );
}

// 사진 카드 — 넓은 화면(sm 이상)에서는 격자 두 줄을 차지해 낮은 카드 두 장과 높이를 맞춘다
function PhotoProjectCard({ project, onImageError }: ProjectCardProps & { onImageError: () => void }) {
  return (
    <Link href={`/projects/${project.id}`} className={`${CARD_BASE} flex h-full flex-col sm:row-span-2`}>
      <div className="relative min-h-52 w-full flex-1 overflow-hidden bg-surface-low">
        <Image
          src={project.coverImage!}
          alt={project.projectName}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          onError={onImageError}
        />
      </div>
      <div className="p-5">
        <CardTitle project={project} />

        {project.address && (
          <p className="mt-2 text-xs text-slate line-clamp-1">
            {project.address}
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-1">
          {project.usage.map((u) => (
            <Badge key={u} variant="outline" className="rounded-full text-xs font-normal border-surface-high">
              {u}
            </Badge>
          ))}
          {project.workScope.map((w) => (
            <Badge key={w} variant="secondary" className="rounded-full text-xs font-normal bg-brand/10 text-brand border-none">
              {w}
            </Badge>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
          {project.aboveGroundFloors !== null && (
            <div className="rounded-xl bg-surface px-2 py-2">
              <Building className="mx-auto mb-0.5 h-3.5 w-3.5 text-slate" />
              <span className="text-slate">
                지상 {project.aboveGroundFloors}층
              </span>
            </div>
          )}
          {project.height !== null && (
            <div className="rounded-xl bg-surface px-2 py-2">
              <Ruler className="mx-auto mb-0.5 h-3.5 w-3.5 text-slate" />
              <span className="text-slate">
                {project.height.toLocaleString()}m
              </span>
            </div>
          )}
          {project.totalFloorArea !== null && (
            <div className="rounded-xl bg-surface px-2 py-2">
              <Layers className="mx-auto mb-0.5 h-3.5 w-3.5 text-slate" />
              <span className="text-slate">
                {project.totalFloorArea.toLocaleString()}m²
              </span>
            </div>
          )}
        </div>

        {project.structureType.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {project.structureType.map((s) => (
              <span key={s} className="text-xs font-medium text-brand">
                {s}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}

// 사진 카드로 그릴지 — 판정이 has 이거나, 판정표를 못 읽은(unknown) 경우만 사진을 시도한다
function showsPhoto(project: Project): boolean {
  const state = project.imageState ?? "unknown";
  return !!project.coverImage && state !== "none";
}

export function ProjectCard({ project }: ProjectCardProps) {
  // 사진을 내려받지 못하면 회색 칸 대신 낮은 카드로 바꾼다
  const [imgError, setImgError] = useState(false);

  if (!showsPhoto(project) || imgError) {
    return <CompactProjectCard project={project} />;
  }
  return <PhotoProjectCard project={project} onImageError={() => setImgError(true)} />;
}
