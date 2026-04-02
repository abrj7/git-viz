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

    const [repo, branches] = await Promise.all([
      github.getRepo(owner, name),
      github.getBranches(owner, name),
    ]);

    const defaultBranch = repo.default_branch;

    const branchesWithComparison = await Promise.all(
      branches.map(async (branch) => {
        // Fetch the commit to get date info
        let commitDate: string | null = null;
        try {
          const commitData = await github.getCommit(owner, name, branch.commit.sha);
          commitDate =
            commitData.commit?.committer?.date ||
            commitData.commit?.author?.date ||
            null;
        } catch {
          // fall through with null date
        }

        if (branch.name === defaultBranch) {
          return {
            ...branch,
            isDefault: true,
            comparison: null,
            files: [],
            commitDate,
          };
        }

        try {
          const comparison = await github.compareBranches(
            owner,
            name,
            defaultBranch,
            branch.name
          );
          const files = (comparison.files || []).map(
            (f: { filename: string }) => f.filename
          );
          return {
            ...branch,
            isDefault: false,
            comparison: {
              aheadBy: comparison.ahead_by,
              behindBy: comparison.behind_by,
              totalCommits: comparison.total_commits,
              status: comparison.status,
            },
            files,
            commitDate,
          };
        } catch {
          return {
            ...branch,
            isDefault: false,
            comparison: null,
            files: [],
            commitDate,
          };
        }
      })
    );

    return NextResponse.json({
      defaultBranch,
      branches: branchesWithComparison,
    });
  } catch (error) {
    if (error instanceof RateLimitError) {
      return NextResponse.json(
        { error: error.message, resetAt: error.resetAt },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "Failed to fetch branches" },
      { status: 500 }
    );
  }
}
