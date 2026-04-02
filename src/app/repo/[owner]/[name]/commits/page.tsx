"use client";

import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import "diff2html/bundles/css/diff2html.min.css";
import { html as diff2htmlHtml } from "diff2html";
import CommitGraph from "@/components/CommitGraph";

interface Commit {
  sha: string;
  message: string;
  author: {
    login: string;
    avatar_url: string;
  };
  date: string;
  parents: { sha: string }[];
}

interface CommitDetail {
  sha: string;
  commit: {
    message: string;
    author: {
      name: string;
      date: string;
    };
  };
  author: {
    login: string;
    avatar_url: string;
  } | null;
  files: {
    filename: string;
    status: string;
    additions: number;
    deletions: number;
    patch?: string;
  }[];
  stats: {
    total: number;
    additions: number;
    deletions: number;
  };
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function buildUnifiedDiff(files: CommitDetail["files"]): string {
  return files
    .filter((f) => f.patch)
    .map((f) => {
      return (
        `--- a/${f.filename}\n` +
        `+++ b/${f.filename}\n` +
        f.patch
      );
    })
    .join("\n");
}

export default function CommitsPage() {
  const params = useParams<{ owner: string; name: string }>();
  const owner = params.owner;
  const name = params.name;

  const [commits, setCommits] = useState<Commit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedSha, setSelectedSha] = useState<string | undefined>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [commitDetail, setCommitDetail] = useState<CommitDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchCommits = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/github/repo/${owner}/${name}/commits`);
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || `Failed to fetch commits (${res.status})`);
      }
      const data = await res.json();

      // Normalize the GitHub API response to our Commit shape
      const normalized: Commit[] = data.map(
        (c: {
          sha: string;
          commit: {
            message: string;
            author: { name: string; date: string };
          };
          author: { login: string; avatar_url: string } | null;
          parents: { sha: string }[];
        }) => ({
          sha: c.sha,
          message: c.commit.message,
          author: {
            login: c.author?.login ?? c.commit.author.name,
            avatar_url: c.author?.avatar_url ?? "",
          },
          date: c.commit.author.date,
          parents: c.parents.map((p: { sha: string }) => ({ sha: p.sha })),
        })
      );
      setCommits(normalized);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unknown error occurred");
    } finally {
      setLoading(false);
    }
  }, [owner, name]);

  useEffect(() => {
    fetchCommits();
  }, [fetchCommits]);

  const fetchCommitDetail = useCallback(
    async (sha: string) => {
      setDetailLoading(true);
      setDetailError(null);
      setCommitDetail(null);
      try {
        const res = await fetch(
          `/api/github/repo/${owner}/${name}/commit/${sha}`
        );
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(
            body?.error || `Failed to fetch commit details (${res.status})`
          );
        }
        const data: CommitDetail = await res.json();
        setCommitDetail(data);
      } catch (err) {
        setDetailError(
          err instanceof Error ? err.message : "Failed to load commit"
        );
      } finally {
        setDetailLoading(false);
      }
    },
    [owner, name]
  );

  const handleSelectCommit = useCallback(
    (sha: string) => {
      setSelectedSha(sha);
      setDrawerOpen(true);
      fetchCommitDetail(sha);
    },
    [fetchCommitDetail]
  );

  const handleCloseDrawer = useCallback(() => {
    setDrawerOpen(false);
    setSelectedSha(undefined);
    setCommitDetail(null);
    setDetailError(null);
  }, []);

  const handleCopySha = useCallback(() => {
    if (!selectedSha) return;
    navigator.clipboard.writeText(selectedSha).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [selectedSha]);

  // Render diff HTML
  const diffHtml =
    commitDetail?.files && commitDetail.files.length > 0
      ? diff2htmlHtml(buildUnifiedDiff(commitDetail.files), {
          drawFileList: false,
          matching: "lines",
          outputFormat: "line-by-line",
        })
      : "";

  // Loading skeleton
  if (loading) {
    return (
      <div className="flex flex-col h-screen bg-background">
        <header className="flex items-center gap-3 px-6 py-4 border-b border-border">
          <div className="h-5 w-32 rounded bg-surface animate-pulse" />
          <div className="h-5 w-5 rounded bg-surface animate-pulse" />
          <div className="h-5 w-48 rounded bg-surface animate-pulse" />
        </header>
        <div className="flex-1 p-6 space-y-3">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="h-3 w-20 rounded bg-surface animate-pulse" />
              <div
                className="h-6 w-6 rounded-full bg-surface animate-pulse"
                style={{ opacity: 1 - i * 0.06 }}
              />
              <div
                className="h-3 rounded bg-surface animate-pulse"
                style={{ width: `${200 + Math.random() * 200}px` }}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-background">
        <div className="text-center max-w-md px-6">
          <div className="mb-4 inline-flex items-center justify-center w-14 h-14 rounded-full bg-red-500/10">
            <svg
              className="w-7 h-7 text-red-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
              />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-foreground mb-1">
            Failed to load commits
          </h2>
          <p className="text-sm text-muted mb-6">{error}</p>
          <button
            onClick={fetchCommits}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent/10 text-accent text-sm font-medium hover:bg-accent/20 transition-colors"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <header className="flex items-center gap-2 px-6 py-3 border-b border-border shrink-0">
        <span className="text-muted text-sm font-mono">
          {owner}/{name}
        </span>
        <span className="text-muted text-sm">/</span>
        <h1 className="text-foreground text-sm font-semibold">Commits</h1>
        <span className="ml-2 text-xs text-muted bg-surface px-2 py-0.5 rounded-full">
          {commits.length}
        </span>
      </header>

      {/* Main content area */}
      <div className="flex flex-1 min-h-0 relative">
        {/* Graph area */}
        <div
          className="flex-1 overflow-auto"
          style={{
            marginRight: drawerOpen ? 480 : 0,
            transition: "margin-right 0.3s ease",
          }}
        >
          <CommitGraph
            commits={commits}
            onSelectCommit={handleSelectCommit}
            selectedSha={selectedSha}
          />
        </div>

        {/* Side panel / drawer */}
        <div
          className="fixed top-0 right-0 h-full border-l border-border bg-surface overflow-hidden flex flex-col"
          style={{
            width: 480,
            transform: drawerOpen ? "translateX(0)" : "translateX(100%)",
            transition: "transform 0.3s ease",
            zIndex: 40,
          }}
        >
          {/* Drawer header */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-border shrink-0">
            <h2 className="text-sm font-semibold text-foreground">
              Commit Details
            </h2>
            <button
              onClick={handleCloseDrawer}
              className="p-1.5 rounded-md hover:bg-white/5 transition-colors text-muted hover:text-foreground"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* Drawer body */}
          <div className="flex-1 overflow-y-auto">
            {detailLoading && (
              <div className="p-5 space-y-4">
                <div className="h-4 w-24 rounded bg-background animate-pulse" />
                <div className="h-12 w-full rounded bg-background animate-pulse" />
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-background animate-pulse" />
                  <div className="h-4 w-32 rounded bg-background animate-pulse" />
                </div>
                <div className="h-4 w-40 rounded bg-background animate-pulse" />
                <div className="h-64 w-full rounded bg-background animate-pulse" />
              </div>
            )}

            {detailError && (
              <div className="p-5">
                <div className="text-center py-8">
                  <p className="text-sm text-red-400 mb-3">{detailError}</p>
                  <button
                    onClick={() =>
                      selectedSha && fetchCommitDetail(selectedSha)
                    }
                    className="text-xs text-accent hover:text-accent/80 transition-colors"
                  >
                    Retry
                  </button>
                </div>
              </div>
            )}

            {commitDetail && !detailLoading && !detailError && (
              <div className="p-5 space-y-5">
                {/* SHA */}
                <div>
                  <label className="block text-xs text-muted mb-1.5 uppercase tracking-wider">
                    SHA
                  </label>
                  <div className="flex items-center gap-2">
                    <code className="text-sm font-mono text-accent bg-accent-dim px-2.5 py-1 rounded">
                      {commitDetail.sha.slice(0, 7)}
                    </code>
                    <button
                      onClick={handleCopySha}
                      className="p-1.5 rounded hover:bg-white/5 transition-colors text-muted hover:text-foreground"
                      title="Copy full SHA"
                    >
                      {copied ? (
                        <svg
                          className="w-3.5 h-3.5 text-accent"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      ) : (
                        <svg
                          className="w-3.5 h-3.5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                          />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {/* Message */}
                <div>
                  <label className="block text-xs text-muted mb-1.5 uppercase tracking-wider">
                    Message
                  </label>
                  <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                    {commitDetail.commit.message}
                  </p>
                </div>

                {/* Author */}
                <div>
                  <label className="block text-xs text-muted mb-1.5 uppercase tracking-wider">
                    Author
                  </label>
                  <div className="flex items-center gap-3">
                    {commitDetail.author?.avatar_url ? (
                      <img
                        src={commitDetail.author.avatar_url}
                        alt={
                          commitDetail.author?.login ??
                          commitDetail.commit.author.name
                        }
                        className="w-8 h-8 rounded-full ring-1 ring-border"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-background flex items-center justify-center text-muted text-xs font-medium">
                        {(
                          commitDetail.author?.login ??
                          commitDetail.commit.author.name
                        )
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="text-sm text-foreground font-medium">
                        {commitDetail.author?.login ??
                          commitDetail.commit.author.name}
                      </p>
                      <p className="text-xs text-muted">
                        {commitDetail.commit.author.name}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Timestamp */}
                <div>
                  <label className="block text-xs text-muted mb-1.5 uppercase tracking-wider">
                    Date
                  </label>
                  <p className="text-sm text-foreground">
                    {formatDate(commitDetail.commit.author.date)}
                  </p>
                </div>

                {/* Files changed */}
                <div>
                  <label className="block text-xs text-muted mb-1.5 uppercase tracking-wider">
                    Changes
                  </label>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="text-foreground">
                      {commitDetail.files?.length ?? 0} files
                    </span>
                    <span className="text-green-400">
                      +{commitDetail.stats?.additions ?? 0}
                    </span>
                    <span className="text-red-400">
                      -{commitDetail.stats?.deletions ?? 0}
                    </span>
                  </div>
                </div>

                {/* Diff */}
                {diffHtml && (
                  <div>
                    <label className="block text-xs text-muted mb-1.5 uppercase tracking-wider">
                      Diff
                    </label>
                    <div
                      className="rounded-lg border border-border overflow-hidden text-xs"
                      dangerouslySetInnerHTML={{ __html: diffHtml }}
                    />
                  </div>
                )}

                {/* File list (when no patches available) */}
                {commitDetail.files &&
                  commitDetail.files.length > 0 &&
                  !diffHtml && (
                    <div>
                      <label className="block text-xs text-muted mb-1.5 uppercase tracking-wider">
                        Files
                      </label>
                      <ul className="space-y-1.5">
                        {commitDetail.files.map((f) => (
                          <li
                            key={f.filename}
                            className="flex items-center gap-2 text-xs"
                          >
                            <span
                              className={`shrink-0 w-1.5 h-1.5 rounded-full ${
                                f.status === "added"
                                  ? "bg-green-400"
                                  : f.status === "removed"
                                    ? "bg-red-400"
                                    : "bg-yellow-400"
                              }`}
                            />
                            <span className="font-mono text-foreground/80 truncate">
                              {f.filename}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
              </div>
            )}
          </div>
        </div>

        {/* Overlay when drawer is open (mobile-friendly) */}
        {drawerOpen && (
          <div
            className="fixed inset-0 bg-black/30 z-30 lg:hidden"
            onClick={handleCloseDrawer}
          />
        )}
      </div>
    </div>
  );
}
