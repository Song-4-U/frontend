import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/Header";

export const metadata: Metadata = {
  title: "Song 4 U — 음색 트윈/듀엣 파트너 매칭",
  description:
    "당신의 목소리를 분석해 음색이 비슷한 다른 사용자(음색 트윈/듀엣 파트너)를 찾아주는 서비스입니다.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col bg-background text-foreground antialiased">
        <Header />
        <main className="flex w-full flex-1 flex-col items-center justify-center">
          {children}
        </main>
      </body>
    </html>
  );
}
