import type { Metadata } from "next";
import { after } from "next/server";
import { readImageVerdicts, sweepImagePresence } from "@/lib/image-presence";
import { resolveImageState } from "@/lib/image-presence-core";
import { PageHero } from "@/components/layout";
import { ProjectListClient } from "@/components/projects";
import { getProjects, getFilterOptions } from "@/lib/notion";
import { filterProjects } from "@/lib/notion-cache";
import { resolveFeaturedGroups } from "@/data/featured-projects";
import { Project } from "@/types";

export const revalidate = 3600; // ISR: 1시간마다 재검증

// 값이 채워진 실적이 이 비율보다 적은 필터는 숨긴다.
// 마스터 DB 입력 상태(용도 35/355, 구조형식 25/355)에서는 고를 것이 거의 없어서다.
const MIN_FILTER_COVERAGE = 0.3;

export const metadata: Metadata = {
  title: "수행실적",
  description:
    "(주)동양구조의 수행실적입니다. 공동주택, 업무시설, 교육연구시설 등 다양한 분야의 구조설계 실적을 확인하세요.",
};

interface ProjectsPageProps {
  searchParams: Promise<{
    usage?: string;
    structureType?: string;
    status?: string;
  }>;
}

function coverage(projects: Project[], hasValue: (p: Project) => boolean): number {
  if (projects.length === 0) return 0;
  return projects.filter(hasValue).length / projects.length;
}

export default async function ProjectsPage({ searchParams }: ProjectsPageProps) {
  const params = await searchParams;

  const [allProjects, filterOptions, imageVerdicts] = await Promise.all([
    getProjects(),
    getFilterOptions(),
    readImageVerdicts(),
  ]);

  // 응답을 보낸 뒤 사진 유무 확인 차례를 한 번 시도한다 (잠금으로 10분에 한 차례만)
  after(() => sweepImagePresence(allProjects).then(() => undefined));

  // 목록 카드만 사진 상태를 단다. 대표 실적은 allProjects 를 그대로 쓴다
  const projects = filterProjects(allProjects, {
    usage: params.usage,
    structureType: params.structureType,
    status: params.status,
  }).map((p) => ({ ...p, imageState: resolveImageState(p, imageVerdicts) }));

  // 이미 걸린 필터는 숨기지 않는다 (예전 링크로 들어와도 풀 수 있게)
  const visibleFilters = {
    usage:
      !!params.usage ||
      coverage(allProjects, (p) => p.usage.length > 0) >= MIN_FILTER_COVERAGE,
    structureType:
      !!params.structureType ||
      coverage(allProjects, (p) => p.structureType.length > 0) >= MIN_FILTER_COVERAGE,
    status:
      !!params.status ||
      coverage(allProjects, (p) => !!p.status) >= MIN_FILTER_COVERAGE,
  };

  const featuredGroups = resolveFeaturedGroups(allProjects);

  return (
    <>
      <PageHero
        title="수행실적"
        subtitle="다양한 분야의 구조설계 및 안전진단 실적"
      />

      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ProjectListClient
            projects={projects}
            filterOptions={filterOptions}
            visibleFilters={visibleFilters}
            featuredGroups={featuredGroups}
          />
        </div>
      </section>
    </>
  );
}
