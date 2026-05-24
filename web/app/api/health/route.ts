import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "rocketman-web",
    url: "https://rocketman.vercel.app",
  });
}
