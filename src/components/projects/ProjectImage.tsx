"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

interface ProjectImageProps {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  // 이미지를 못 받았을 때 대신 보일 것 (없으면 아무것도 그리지 않는다)
  fallback?: ReactNode;
}

// 이미지 프록시가 404(사진 없음)·5xx(조회 오류)를 돌려주면 깨진 그림과 alt 글자가
// 그대로 보였다. 서버 컴포넌트에서는 onError 를 쓸 수 없어 이 작은 클라이언트 조각으로 감싼다.
export function ProjectImage({ src, alt, className, sizes, priority, fallback = null }: ProjectImageProps) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;

  return (
    <Image
      src={src}
      alt={alt}
      fill
      className={className}
      sizes={sizes}
      priority={priority}
      onError={() => setFailed(true)}
    />
  );
}
