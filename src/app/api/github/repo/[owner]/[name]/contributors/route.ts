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

    const [contributors, commitActivity] = await Promise.all([
      github.getContributors(owner, name),
      github.getCommitActivity(owner, name),
    ]);

    return NextResponse.json({
      contributors,
      commitActivity,
    });
  } catch (error) {
    if (error instanceof RateLimitError) {
      return NextResponse.json(
        { error: error.message, resetAt: error.resetAt },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "Failed to fetch contributors" },
      { status: 500 }
    );
  }
}
