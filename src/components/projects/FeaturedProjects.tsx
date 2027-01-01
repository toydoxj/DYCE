"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Building2 } from "lucide-react";
import { Project } from "@/types";
import { formatScale } from "@/lib/project-format";

// 모바일(sm 미만)에서 먼저 보일 장 수 — 나머지는 「더 보기」로 펼친다
const MOBILE_INITIAL_COUNT = 4;

export interface FeaturedProjectGroup {
  key: string;
  title: string;
  titleEn: string;
  projects: Project[];
}

interface FeaturedProjectsProps {
  groups: FeaturedProjectGroup[];
}

// 대표 실적 카드 — 큰 사진 위주. 사진을 못 받으면 자리 표시로 바꾼다
function FeaturedCard({ project, large, mobileHidden }: { project: Project; large: boolean; mobileHidden: boolean }) {
  const [imgError, setImgError] = useState(false);
  const hasImage = !!project.coverImage && !imgError;
  const scale = formatScale(project);
  const tags = [...project.usage, ...project.structureType];

  return (
    <Link
      href={`/projects/${project.id}`}
      className={`group relative block overflow-hidden rounded-2xl bg-navy ${
        large ? "sm:col-span-2 lg:row-span-2" : ""
      } ${mobileHidden ? "max-sm:hidden" : ""}`}
    >
      <div className={`relative w-full ${large ? "aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[28rem]" : "aspect-[4/3]"}`}>
        {hasImage ? (
          <Image
            src={project.coverImage!}
            alt={project.projectName}
            fill
            className="object-cover transition-transform duration-700 ease-standard group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            sizes={large ? "(max-width: 1024px) 100vw, 66vw" : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"}
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-navy-light">
            <Building2 className="h-12 w-12 text-white/15" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
          {tags.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {tags.slice(0, 3).map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
          <h3
            className={`font-heading font-bold leading-snug text-white line-clamp-2 ${
              large ? "text-xl sm:text-2xl" : "text-base sm:text-lg"
            }`}
          >
            {project.projectName}
          </h3>
          {scale && <p className="mt-1.5 text-xs text-white/80 sm:text-sm">{scale}</p>}
        </div>
      </div>
    </Link>
  );
}

// 묶음 하나 — 6건 묶음은 첫 장을 크게(3열 격자를 꽉 채움), 그 밖은 같은 크기
function FeaturedGroupBlock({ group }: { group: FeaturedProjectGroup }) {
  const [expanded, setExpanded] = useState(false);
  const withLarge = group.projects.length >= 6;
  const hiddenCount = expanded ? 0 : Math.max(0, group.projects.length - MOBILE_INITIAL_COUNT);

  return (
    <div>
      <div className="mb-4 flex items-baseline gap-2">
        <h3 className="font-heading text-lg font-bold text-navy">{group.title}</h3>
        <span className="text-xs font-medium tracking-wide text-slate/50">{group.titleEn}</span>
        <span className="text-xs text-slate/60">{group.projects.length}건</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {group.projects.map((project, i) => (
          <FeaturedCard
            key={project.id}
            project={project}
            large={withLarge && i === 0}
            mobileHidden={!expanded && i >= MOBILE_INITIAL_COUNT}
          />
        ))}
      </div>

      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="mt-4 w-full rounded-full bg-surface-low py-3 text-sm font-semibold text-navy transition-colors hover:bg-surface-high sm:hidden"
        >
          {group.title} 더 보기 ({hiddenCount}건)
        </button>
      )}
    </div>
  );
}

export function FeaturedProjects({ groups }: FeaturedProjectsProps) {
  if (groups.length === 0) return null;

  return (
    <section aria-labelledby="featured-projects-title" className="mb-16">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center rounded-full bg-brand/10 px-3.5 py-1 text-xs font-semibold text-brand">
            대표 실적
          </span>
          <h2
            id="featured-projects-title"
            className="mt-3 font-heading text-2xl font-extrabold tracking-tight text-navy sm:text-3xl"
          >
            주요 프로젝트
          </h2>
          <p className="mt-0.5 text-xs font-medium tracking-wide text-slate/50">
            Featured Projects
          </p>
        </div>
      </div>

      <div className="space-y-12">
        {groups.map((group) => (
          <FeaturedGroupBlock key={group.key} group={group} />
        ))}
      </div>
    </section>
  );
}
