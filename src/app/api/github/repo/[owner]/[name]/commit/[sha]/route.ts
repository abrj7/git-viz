import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createGitHubClient, RateLimitError } from "@/lib/github";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ owner: string; name: string; sha: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.accessToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { owner, name, sha } = await params;
    const github = createGitHubClient(session.accessToken);
    const commit = await github.getCommit(owner, name, sha);

    return NextResponse.json(commit);
  } catch (error) {
    if (error instanceof RateLimitError) {
      return NextResponse.json(
        { error: error.message, resetAt: error.resetAt },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "Failed to fetch commit" },
      { status: 500 }
    );
  }
}
