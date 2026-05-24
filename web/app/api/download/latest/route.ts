import { NextResponse } from "next/server";

const REPO = process.env.GITHUB_RELEASES_REPO ?? "cognatious/rocketman";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "rocketman-web",
        ...(process.env.GITHUB_TOKEN
          ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
          : {}),
      },
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      return NextResponse.json({
        ok: false,
        error: "No release published yet. Check GitHub Actions.",
        repo: REPO,
      });
    }

    const release = await res.json();
    const assets = (release.assets ?? [])
      .filter((a: { name?: string }) => a.name?.endsWith(".dmg"))
      .map((a: { name: string; browser_download_url: string; size: number }) => ({
        name: a.name,
        url: a.browser_download_url,
        size: a.size,
        sizeMb: Math.round((a.size / 1024 / 1024) * 10) / 10,
      }));

    return NextResponse.json({
      ok: true,
      version: release.tag_name,
      publishedAt: release.published_at,
      releaseUrl: release.html_url,
      assets,
      repo: REPO,
    });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      error: err instanceof Error ? err.message : "Failed to fetch release",
    });
  }
}
