import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { connectionConfig } from "@/config/connection";

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ name: string }> }
) {
  const { name } = await context.params;
  const safeName = path.basename(name);
  const ext = path.extname(safeName).toLowerCase();
  const contentType = MIME_BY_EXT[ext] || "application/octet-stream";

  if (connectionConfig.driver === "github" && connectionConfig.github.token) {
    const { owner, repo, branch, token } = connectionConfig.github;
    const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/public/uploads/${safeName}?ref=${branch}`;

    const res = await fetch(apiUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.raw+json",
      },
      cache: "force-cache",
    });

    if (!res.ok) {
      return new NextResponse("Not found", { status: 404 });
    }

    const buffer = await res.arrayBuffer();
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }

  try {
    const filePath = path.resolve(
      /*turbopackIgnore: true*/ process.cwd(),
      "public",
      "uploads",
      safeName
    );
    const buffer = await fs.readFile(filePath);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
