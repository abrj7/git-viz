"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Skeleton from "@/components/Skeleton";
import ErrorState from "@/components/ErrorState";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface RepoSummary {
  totalCommits: number;
  branches: number;
  contributors: number;
  openPRs: number;
  tags: number;
  recentCommits: {
    sha: string;
    message: string;
    author: string;
    date: string;
  }[];
  branchOverview: {
    name: string;
    ahead: number;
    behind: number;
  }[];
  topContributors: {
    name: string;
    avatar: string;
    commits: number;
  }[];
  latestReleases: {
    version: string;
    date: string;
  }[];
}

/* ------------------------------------------------------------------ */
/*  Icons                                                              */
/* ------------------------------------------------------------------ */

function CommitIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="4" />
      <line x1="1.05" y1="12" x2="7" y2="12" />
      <line x1="17.01" y1="12" x2="22.96" y2="12" />
    </svg>
  );
}

function BranchIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="6" y1="3" x2="6" y2="15" />
      <circle cx="18" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M18 9a9 9 0 0 1-9 9" />
    </svg>
  );
}

function PeopleIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function PullRequestIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="18" cy="18" r="3" />
      <circle cx="6" cy="6" r="3" />
      <path d="M13 6h3a2 2 0 0 1 2 2v7" />
      <line x1="6" y1="9" x2="6" y2="21" />
    </svg>
  );
}

function TagIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function relativeTime(dateString: string): string {
  const now = Date.now();
  const date = new Date(dateString).getTime();
  const diff = now - date;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 30) return `${Math.floor(days / 30)}mo ago`;
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return "just now";
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

function StatCard({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
}) {
  return (
    <div
      className="flex items-center gap-4 rounded-lg px-5 py-4"
      style={{
        backgroundColor: "#111318",
        border: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      <div style={{ color: "#4ade80", flexShrink: 0 }}>{icon}</div>
      <div>
        <p
          className="text-2xl font-bold leading-none"
          style={{ color: "#e2e8f0" }}
        >
          {value.toLocaleString()}
        </p>
        <p className="mt-1 text-xs" style={{ color: "#64748b" }}>
          {label}
        </p>
      </div>
    </div>
  );
}

function SectionCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="rounded-lg"
      style={{
        backgroundColor: "#111318",
        border: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      <div
        className="px-5 py-3"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}
      >
        <h3
          className="text-sm font-semibold"
          style={{ color: "#e2e8f0" }}
        >
          {title}
        </h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Skeletons                                                          */
/* ------------------------------------------------------------------ */

function StatsSkeleton() {
  return (
    <div className="grid grid-cols-5 gap-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-[76px] rounded-lg" />
      ))}
    </div>
  );
}

function SectionSkeleton() {
  return (
    <div
      className="rounded-lg"
      style={{
        backgroundColor: "#111318",
        border: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      <div
        className="px-5 py-3"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}
      >
        <Skeleton className="h-4 w-32" />
      </div>
      <div className="flex flex-col gap-3 p-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function RepoOverviewPage() {
  const params = useParams<{ owner: string; name: string }>();
  const owner = params.owner;
  const name = params.name;

  const [data, setData] = useState<RepoSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = () => {
    setLoading(true);
    setError(null);
    fetch(`/api/github/repo/${owner}/${name}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch repository data");
        return res.json();
      })
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner, name]);

  if (error) {
    return <ErrorState message={error} onRetry={fetchData} />;
  }

  return (
    <div>
      {/* Page header */}
      <div className="mb-6">
        <h1
          className="text-2xl font-bold"
          style={{ color: "#e2e8f0" }}
        >
          Dashboard
        </h1>
        <p className="mt-1 text-sm" style={{ color: "#64748b" }}>
          Overview of{" "}
          <span style={{ color: "#94a3b8" }}>
            {owner}/{name}
          </span>
        </p>
      </div>

      {/* Stat cards */}
      {loading ? (
        <StatsSkeleton />
      ) : data ? (
        <div className="grid grid-cols-5 gap-4">
          <StatCard
            icon={<CommitIcon />}
            value={data.totalCommits}
            label="Total Commits"
          />
          <StatCard
            icon={<BranchIcon />}
            value={data.branches}
            label="Branches"
          />
          <StatCard
            icon={<PeopleIcon />}
            value={data.contributors}
            label="Contributors"
          />
          <StatCard
            icon={<PullRequestIcon />}
            value={data.openPRs}
            label="Open PRs"
          />
          <StatCard
            icon={<TagIcon />}
            value={data.tags}
            label="Tags"
          />
        </div>
      ) : null}

      {/* Preview grid */}
      <div className="mt-6 grid grid-cols-2 gap-4">
        {loading ? (
          <>
            <SectionSkeleton />
            <SectionSkeleton />
            <SectionSkeleton />
            <SectionSkeleton />
          </>
        ) : data ? (
          <>
            {/* Recent Commits */}
            <SectionCard title="Recent Commits">
              <div className="flex flex-col gap-3">
                {data.recentCommits.length === 0 && (
                  <p className="text-sm" style={{ color: "#64748b" }}>
                    No commits found.
                  </p>
                )}
                {data.recentCommits.map((commit) => (
                  <div
                    key={commit.sha}
                    className="flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <code
                          className="shrink-0 rounded px-1.5 py-0.5 text-xs"
                          style={{
                            backgroundColor: "rgba(74,222,128,0.1)",
                            color: "#4ade80",
                          }}
                        >
                          {commit.sha.slice(0, 7)}
                        </code>
                        <p
                          className="truncate text-sm"
                          style={{ color: "#e2e8f0" }}
                        >
                          {commit.message}
                        </p>
                      </div>
                      <p
                        className="mt-0.5 text-xs"
                        style={{ color: "#64748b" }}
                      >
                        {commit.author}
                      </p>
                    </div>
                    <span
                      className="shrink-0 text-xs"
                      style={{ color: "#64748b" }}
                    >
                      {relativeTime(commit.date)}
                    </span>
                  </div>
                ))}
              </div>
            </SectionCard>

            {/* Branch Overview */}
            <SectionCard title="Branch Overview">
              <div className="flex flex-col gap-3">
                {data.branchOverview.length === 0 && (
                  <p className="text-sm" style={{ color: "#64748b" }}>
                    No branches found.
                  </p>
                )}
                {data.branchOverview.map((branch) => (
                  <div
                    key={branch.name}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <span style={{ color: "#64748b" }}>
                        <BranchIcon size={14} />
                      </span>
                      <span
                        className="text-sm font-medium"
                        style={{ color: "#e2e8f0" }}
                      >
                        {branch.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded-full px-2 py-0.5 text-xs"
                        style={{
                          backgroundColor: "rgba(74,222,128,0.1)",
                          color: "#4ade80",
                        }}
                      >
                        +{branch.ahead}
                      </span>
                      <span
                        className="rounded-full px-2 py-0.5 text-xs"
                        style={{
                          backgroundColor: "rgba(239,68,68,0.1)",
                          color: "#ef4444",
                        }}
                      >
                        -{branch.behind}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>

            {/* Top Contributors */}
            <SectionCard title="Top Contributors">
              <div className="flex flex-col gap-3">
                {data.topContributors.length === 0 && (
                  <p className="text-sm" style={{ color: "#64748b" }}>
                    No contributors found.
                  </p>
                )}
                {data.topContributors.map((contributor) => (
                  <div
                    key={contributor.name}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={contributor.avatar}
                        alt={contributor.name}
                        className="rounded-full"
                        width={28}
                        height={28}
                        style={{
                          border: "1px solid rgba(255,255,255,0.1)",
                        }}
                      />
                      <span
                        className="text-sm font-medium"
                        style={{ color: "#e2e8f0" }}
                      >
                        {contributor.name}
                      </span>
                    </div>
                    <span className="text-xs" style={{ color: "#64748b" }}>
                      {contributor.commits.toLocaleString()} commits
                    </span>
                  </div>
                ))}
              </div>
            </SectionCard>

            {/* Latest Releases */}
            <SectionCard title="Latest Releases">
              <div className="flex flex-col gap-3">
                {data.latestReleases.length === 0 && (
                  <p className="text-sm" style={{ color: "#64748b" }}>
                    No releases found.
                  </p>
                )}
                {data.latestReleases.map((release) => (
                  <div
                    key={release.version}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <span style={{ color: "#4ade80" }}>
                        <TagIcon size={14} />
                      </span>
                      <span
                        className="text-sm font-semibold"
                        style={{ color: "#e2e8f0" }}
                      >
                        {release.version}
                      </span>
                    </div>
                    <span className="text-xs" style={{ color: "#64748b" }}>
                      {relativeTime(release.date)}
                    </span>
                  </div>
                ))}
              </div>
            </SectionCard>
          </>
        ) : null}
      </div>
    </div>
  );
}
