import type { Metadata } from "next";
import { Providers } from "@/shared/providers/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "MBTI client (smoke)",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
