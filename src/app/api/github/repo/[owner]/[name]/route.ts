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

    const [repo, branches, contributors, commits, pullRequests, tags] =
      await Promise.all([
        github.getRepo(owner, name),
        github.getBranches(owner, name),
        github.getContributors(owner, name),
        github.getCommits(owner, name, 1),
        github.getPullRequests(owner, name, "open"),
        github.getTags(owner, name),
      ]);

    return NextResponse.json({
      repo,
      branchCount: branches.length,
      contributorCount: contributors.length,
      commitCount: commits.length,
      openPRCount: pullRequests.length,
      tagCount: tags.length,
    });
  } catch (error) {
    if (error instanceof RateLimitError) {
      return NextResponse.json(
        { error: error.message, resetAt: error.resetAt },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "Failed to fetch repository summary" },
      { status: 500 }
    );
  }
}
