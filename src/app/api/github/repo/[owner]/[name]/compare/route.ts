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
    const { searchParams } = new URL(request.url);
    const base = searchParams.get("base");
    const head = searchParams.get("head");

    if (!base || !head) {
      return NextResponse.json(
        { error: "Both 'base' and 'head' query parameters are required" },
        { status: 400 }
      );
    }

    const github = createGitHubClient(session.accessToken);
    const comparison = await github.compareBranches(owner, name, base, head);

    return NextResponse.json(comparison);
  } catch (error) {
    if (error instanceof RateLimitError) {
      return NextResponse.json(
        { error: error.message, resetAt: error.resetAt },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "Failed to compare branches" },
      { status: 500 }
    );
  }
}
