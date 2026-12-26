import type { Metadata } from "next";
import { Inter, Manrope, Noto_Sans_KR } from "next/font/google";
import { Header } from "@/components/layout";
import { Footer } from "@/components/layout";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

// 한글 글꼴 — Inter·Manrope 에 한글 글리프가 없어 OS 기본 글꼴로 떨어지던 것을 고정한다.
// 한글 조각은 unicode-range 로 필요한 것만 받으므로 미리 받기(preload)는 끈다.
// 굵기를 따로 지정하면 굵기마다 한글 조각(약 120개)을 빌드 때 내려받아 파일이 4배가 되므로
// 가변 글꼴(weight 미지정 = variable) 하나로 둔다.
const notoSansKr = Noto_Sans_KR({
  variable: "--font-noto-kr",
  subsets: ["latin"],
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL("https://dyce.kr"),
  title: {
    default: "(주)동양구조 | 구조설계 및 안전진단 전문업체",
    template: "%s | (주)동양구조",
  },
  description:
    "1981년 시작, 1993년 법인 설립. 구조설계 및 안전진단 전문업체 (주)동양구조입니다. 건축구조설계, 구조안전진단, 특수구조설계, 상세구조업무 서비스를 제공합니다.",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "(주)동양구조",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={`${inter.variable} ${manrope.variable} ${notoSansKr.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <TooltipProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </TooltipProvider>
      </body>
    </html>
  );
}
