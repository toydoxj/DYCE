import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import styles from "./HeroFrameConcept.module.css";

// ③ 첫 화면 시안 — 완공 사진(익산-대야 복선전철 대야역사, 강구조, 구조설계) 위에 구조 골조 선이 겹쳐 나타난다.
// 골조 선은 실제 구조도면이 아니라 개념 표현이다(사진 속 건물 윤곽·층·기둥 자리에 맞춘 선).
//
// 사진은 출처·공개 허락이 확인되지 않아 저장소에 넣지 않는다. 미리보기 기계의
// public/preview-photos/ 에만 두고(.git/info/exclude), 없으면 이 시안은 사진 없이 보인다.
//
// 제목 글자와 골조가 겹치지 않도록 글자는 왼쪽(모바일은 아래), 사진은 오른쪽(모바일은 위)에 나눠 둔다.
// 사진 칸을 사진과 같은 4:3 으로 두어 SVG 좌표(사진 픽셀)가 어떤 폭에서도 그대로 맞는다.

const PHOTO_SRC = "/preview-photos/326e8498-6c86-80ad-bf24-d1fae174afc0.jpg";
const VIEW_W = 1000;
const VIEW_H = 750;

type Kind = "column" | "beam" | "outline";

interface Segment {
  d: string;
  kind: Kind;
  delay: number; // 초
}

// 사진(1000×750) 픽셀 좌표로 잡은 선. 순서: 기둥 → 층 보 → 지붕·외곽
const SEGMENTS: Segment[] = [
  // 유리 홀(왼쪽 동) 기둥 — 지붕선에서 바닥까지
  { d: "M148 290V498", kind: "column", delay: 0.1 },
  { d: "M200 268V498", kind: "column", delay: 0.15 },
  { d: "M250 246V498", kind: "column", delay: 0.2 },
  { d: "M300 224V499", kind: "column", delay: 0.25 },
  { d: "M345 205V500", kind: "column", delay: 0.3 },
  { d: "M400 230V500", kind: "column", delay: 0.35 },
  { d: "M458 262V505", kind: "column", delay: 0.4 },
  // 역사 본체(오른쪽 상자) 모서리 기둥
  { d: "M800 197V375", kind: "column", delay: 0.45 },
  { d: "M865 262V372", kind: "column", delay: 0.5 },
  // 1층 캐노피 기둥
  { d: "M735 368V590", kind: "column", delay: 0.55 },
  { d: "M770 425V575", kind: "column", delay: 0.6 },
  { d: "M820 432V562", kind: "column", delay: 0.65 },
  { d: "M855 440V552", kind: "column", delay: 0.7 },
  { d: "M883 445V540", kind: "column", delay: 0.75 },
  { d: "M912 450V532", kind: "column", delay: 0.8 },
  // 층 보
  { d: "M148 360L458 352", kind: "beam", delay: 1.0 },
  { d: "M148 438L458 430", kind: "beam", delay: 1.1 },
  { d: "M458 305L800 256", kind: "beam", delay: 1.2 },
  { d: "M458 348L800 316", kind: "beam", delay: 1.3 },
  { d: "M458 392L800 375L865 372", kind: "beam", delay: 1.4 },
  { d: "M400 415L735 410", kind: "beam", delay: 1.5 },
  { d: "M735 370L932 447", kind: "beam", delay: 1.6 },
  { d: "M145 498L620 524", kind: "beam", delay: 1.7 },
  // 지붕·외곽
  { d: "M148 290L345 205L470 262", kind: "outline", delay: 1.9 },
  { d: "M458 262L800 197L865 262", kind: "outline", delay: 2.0 },
];

export function HeroFrameConcept() {
  return (
    <section className={`relative overflow-hidden bg-navy ${styles.root}`}>
      <div className="mx-auto grid min-h-screen w-full max-w-7xl items-center gap-10 px-4 pb-16 pt-20 sm:px-6 lg:grid-cols-[5fr_7fr] lg:gap-12 lg:px-8 lg:pt-28">
        {/* 사진 + 골조 (모바일은 위) */}
        <figure className="relative order-1 lg:order-2">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-navy-light">
            <Image
              src={PHOTO_SRC}
              alt="익산-대야 복선전철 대야역사"
              fill
              priority
              className={`object-cover ${styles.photo}`}
              sizes="(max-width: 1024px) 100vw, 60vw"
            />
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
            >
              <g className={styles.frame}>
                {SEGMENTS.map((s, i) => (
                  <path
                    key={i}
                    d={s.d}
                    pathLength={1}
                    className={`${styles.line} ${styles[s.kind]}`}
                    style={{ animationDelay: `${s.delay.toFixed(2)}s` }}
                  />
                ))}
              </g>
            </svg>
            <span className="absolute bottom-3 right-3 rounded-full bg-navy/70 px-3 py-1 text-[11px] text-white/80 backdrop-blur-sm">
              시안 · 골조 선은 개념 표현입니다
            </span>
          </div>
          <figcaption className="mt-3 text-xs text-white/60">
            익산-대야 복선전철 대야역사 · 강구조 · 구조설계
          </figcaption>
        </figure>

        {/* 글자 (모바일은 아래) */}
        <div className="order-2 lg:order-1">
          <span className="inline-flex items-center rounded-full bg-brand/15 px-4 py-1.5 text-xs font-semibold text-brand-light">
            Since 1981
          </span>

          <h1 className="mt-6 font-heading text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl xl:text-6xl">
            Leading Structural
            <br />
            Design &{" "}
            <span className="text-brand-light">Safety</span>
            <br />
            Inspection.
          </h1>
          <p className="mt-4 text-base font-medium tracking-wide text-white/80">
            역사와 함께한 구조기술, 첨단을 달고 완성하는 건축구조엔지니어링
          </p>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/90">
            40여 년의 경험과 기술력으로 건축물의 안전을 설계합니다.
            최적화된 구조 솔루션을 제공하는 (주)동양구조입니다.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link
              href="/business"
              className="inline-flex items-center rounded-full bg-gradient-to-r from-brand to-brand-light px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand/25 hover:shadow-xl hover:shadow-brand/30 transition-shadow"
            >
              사업분야 보기
              <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
            <Link
              href="/projects"
              className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-8 py-3.5 text-sm font-medium text-white hover:bg-white/10 hover:border-white/30 transition-colors"
            >
              수행실적
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
