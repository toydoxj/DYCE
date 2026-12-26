import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import styles from "./HeroFrameConcept.module.css";

// ③ 첫 화면 시안 — 완공 이미지 위에 구조 골조 선이 겹쳐 나타난다.
// 골조 선은 실제 구조도면이 아니라 개념 표현이다(이미지 속 건물 윤곽에 맞춘 격자).
// 이미지와 SVG 가 같은 viewBox·같은 자르기(cover/slice)를 써서 어떤 화면 폭에서도 겹친 자리가 맞는다.

const VIEW_W = 2137;
const VIEW_H = 1510;

interface Tower {
  left: number;
  right: number;
  top: number;
  bottom: number;
  columns: number; // 기둥 줄 수 (양 끝 포함)
  braceAt?: number; // 가새(X) 를 넣을 높이
}

// hero-main.png 속 세 동의 대략 윤곽 (이미지 픽셀 좌표)
const TOWERS: Tower[] = [
  { left: 762, right: 934, top: 338, bottom: 1205, columns: 4, braceAt: 780 },
  { left: 1012, right: 1260, top: 302, bottom: 1215, columns: 5, braceAt: 770 },
  { left: 1327, right: 1412, top: 304, bottom: 1222, columns: 2 },
  { left: 1412, right: 1664, top: 172, bottom: 1225, columns: 5, braceAt: 760 },
];

const FLOOR_STEP = 52; // 층 보 간격(픽셀)

interface Segment {
  d: string;
  kind: "column" | "beam" | "brace";
  delay: number; // 초
}

function buildSegments(): Segment[] {
  const segments: Segment[] = [];
  TOWERS.forEach((t, ti) => {
    const base = ti * 0.15;
    // 기둥: 아래에서 위로
    for (let c = 0; c < t.columns; c++) {
      const x = t.left + ((t.right - t.left) * c) / (t.columns - 1);
      segments.push({ d: `M${x} ${t.bottom}V${t.top}`, kind: "column", delay: base + c * 0.05 });
    }
    // 보: 아래층부터 차례로
    let i = 0;
    for (let y = t.bottom; y >= t.top; y -= FLOOR_STEP) {
      segments.push({ d: `M${t.left} ${y}H${t.right}`, kind: "beam", delay: base + 0.6 + i * 0.035 });
      i++;
    }
    segments.push({ d: `M${t.left} ${t.top}H${t.right}`, kind: "beam", delay: base + 0.6 + i * 0.035 });
    // 가새: 한 층 높이에 X 자
    if (t.braceAt !== undefined) {
      const y0 = t.braceAt;
      const y1 = t.braceAt + FLOOR_STEP;
      segments.push({ d: `M${t.left} ${y1}L${t.right} ${y0}`, kind: "brace", delay: base + 1.6 });
      segments.push({ d: `M${t.left} ${y0}L${t.right} ${y1}`, kind: "brace", delay: base + 1.7 });
    }
  });
  return segments;
}

const SEGMENTS = buildSegments();

export function HeroFrameConcept() {
  return (
    <section className={`relative flex min-h-screen items-center overflow-hidden bg-navy ${styles.root}`}>
      <Image
        src="/hero-main.png"
        alt="동양구조 프로젝트"
        fill
        priority
        className={`object-cover ${styles.photo}`}
        sizes="100vw"
      />

      {/* 구조 골조 선 (개념 표현) */}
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

      {/* 글자 쪽만 어둡게 — 골조가 보이도록 오른쪽은 밝게 둔다 */}
      <div className="absolute inset-0 bg-gradient-to-r from-navy/90 via-navy/55 to-navy/10 max-lg:bg-gradient-to-t max-lg:from-navy/95 max-lg:via-navy/60 max-lg:to-navy/20" />

      <div className="relative mx-auto w-full max-w-7xl px-4 py-32 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <span className="inline-flex items-center rounded-full bg-brand/15 px-4 py-1.5 text-xs font-semibold text-brand-light backdrop-blur-sm">
            Since 1981
          </span>

          <h1 className="mt-8 font-heading text-5xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-6xl lg:text-7xl">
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

          <p className="mt-8 max-w-xl text-lg leading-relaxed text-white/90">
            40여 년의 경험과 기술력으로 건축물의 안전을 설계합니다.
            최적화된 구조 솔루션을 제공하는 (주)동양구조입니다.
          </p>

          <div className="mt-12 flex flex-wrap items-center gap-4">
            <Link
              href="/business"
              className="inline-flex items-center rounded-full bg-gradient-to-r from-brand to-brand-light px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand/25 hover:shadow-xl hover:shadow-brand/30 transition-shadow"
            >
              사업분야 보기
              <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
            <Link
              href="/projects"
              className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-8 py-3.5 text-sm font-medium text-white backdrop-blur-sm hover:bg-white/10 hover:border-white/30 transition-colors"
            >
              수행실적
            </Link>
          </div>
        </div>
      </div>

      <p className="absolute bottom-4 right-4 rounded-full bg-navy/60 px-3 py-1 text-[11px] text-white/70 backdrop-blur-sm">
        시안 · 골조 선은 개념 표현입니다
      </p>
    </section>
  );
}
