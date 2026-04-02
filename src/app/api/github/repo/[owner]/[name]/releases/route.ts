import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createGitHubClient, RateLimitError } from "@/lib/github";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ owner: string; name: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.accessToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { owner, name } = await params;
    const github = createGitHubClient(session.accessToken);

    const [releases, tags] = await Promise.all([
      github.getReleases(owner, name),
      github.getTags(owner, name),
    ]);

    return NextResponse.json({
      releases,
      tags,
    });
  } catch (error) {
    if (error instanceof RateLimitError) {
      return NextResponse.json(
        { error: error.message, resetAt: error.resetAt },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "Failed to fetch releases" },
      { status: 500 }
    );
  }
}
