import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rocket Man — RPA + E2E Browser",
  description:
    "Proprietary Chromium browser with Playwright-powered record-replay automation and end-to-end testing.",
  metadataBase: new URL("https://rocketman-nine.vercel.app"),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
