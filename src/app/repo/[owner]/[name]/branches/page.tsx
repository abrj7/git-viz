'use client';

import { useParams } from 'next/navigation';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BranchList from '@/components/BranchList';
import ConflictHeatmap from '@/components/ConflictHeatmap';

interface ApiBranch {
  name: string;
  commit: {
    sha: string;
    url: string;
  };
  isDefault: boolean;
  comparison: {
    aheadBy: number;
    behindBy: number;
    totalCommits: number;
    status: string;
  } | null;
  files: string[];
  commitDate: string | null;
}

interface BranchesResponse {
  defaultBranch: string;
  branches: ApiBranch[];
}

/* --------------- Loading skeletons --------------- */

function SkeletonRow() {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <div className="flex items-center gap-2.5">
        <div className="h-4 w-4 rounded bg-[rgba(255,255,255,0.05)] animate-pulse" />
        <div className="h-3.5 w-32 rounded bg-[rgba(255,255,255,0.05)] animate-pulse" />
      </div>
      <div className="flex items-center gap-2">
        <div className="h-4 w-10 rounded bg-[rgba(255,255,255,0.05)] animate-pulse" />
        <div className="h-4 w-10 rounded bg-[rgba(255,255,255,0.05)] animate-pulse" />
        <div className="h-3 w-12 rounded bg-[rgba(255,255,255,0.05)] animate-pulse" />
      </div>
    </div>
  );
}

function BranchListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <div className="h-5 w-20 rounded bg-[rgba(255,255,255,0.05)] animate-pulse" />
        <div className="h-5 w-8 rounded-full bg-[rgba(255,255,255,0.05)] animate-pulse" />
      </div>
      <div className="rounded-xl border border-[rgba(255,255,255,0.07)] bg-[#111318] overflow-hidden divide-y divide-[rgba(255,255,255,0.07)]">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonRow key={i} />
        ))}
      </div>
    </div>
  );
}

function HeatmapSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <div className="h-2 w-2 rounded-full bg-[rgba(255,255,255,0.05)] animate-pulse" />
            <div className="h-2.5 w-14 rounded bg-[rgba(255,255,255,0.05)] animate-pulse" />
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-[rgba(255,255,255,0.07)] bg-[#111318] overflow-hidden p-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-2 py-1.5 px-2"
            style={{ paddingLeft: `${(i % 3) * 16 + 8}px` }}
          >
            <div className="h-3 w-3 rounded bg-[rgba(255,255,255,0.05)] animate-pulse" />
            <div
              className="h-3 rounded bg-[rgba(255,255,255,0.05)] animate-pulse"
              style={{ width: `${60 + Math.random() * 80}px` }}
            />
            <div className="h-2 w-2 rounded-full bg-[rgba(255,255,255,0.05)] animate-pulse ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* --------------- Main page component --------------- */

export default function BranchesPage() {
  const params = useParams<{ owner: string; name: string }>();
  const owner = params.owner;
  const name = params.name;

  const [data, setData] = useState<BranchesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBranches = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/github/repo/${owner}/${name}/branches`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Failed to fetch branches (${res.status})`);
      }
      const json: BranchesResponse = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setLoading(false);
    }
  }, [owner, name]);

  useEffect(() => {
    fetchBranches();
  }, [fetchBranches]);

  // Transform API data to BranchList component props
  const branchesForList = useMemo(() => {
    if (!data) return [];
    return data.branches.map((b) => ({
      name: b.name,
      isDefault: b.isDefault,
      aheadBy: b.comparison?.aheadBy ?? 0,
      behindBy: b.comparison?.behindBy ?? 0,
      lastCommitDate: b.commitDate ?? new Date().toISOString(),
    }));
  }, [data]);

  // Build conflict file data: aggregate files across non-default branches
  const conflictFiles = useMemo(() => {
    if (!data) return [];

    const fileMap = new Map<string, Set<string>>();

    for (const branch of data.branches) {
      if (branch.isDefault) continue;
      if (!branch.files) continue;

      for (const filePath of branch.files) {
        if (!fileMap.has(filePath)) {
          fileMap.set(filePath, new Set());
        }
        fileMap.get(filePath)!.add(branch.name);
      }
    }

    return Array.from(fileMap.entries()).map(([path, branchSet]) => ({
      path,
      branches: Array.from(branchSet),
    }));
  }, [data]);

  /* --------------- Error state --------------- */
  if (error) {
    return (
      <div className="min-h-screen bg-[#0a0c0f] p-6">
        <div className="mx-auto max-w-7xl">
          {/* Breadcrumb */}
          <div className="mb-6 flex items-center gap-2 text-sm text-[#64748b]">
            <a href="/repos" className="hover:text-[#e2e8f0] transition-colors">
              Repos
            </a>
            <span>/</span>
            <span className="text-[#e2e8f0]">
              {owner}/{name}
            </span>
            <span>/</span>
            <span className="text-[#e2e8f0]">Branches</span>
          </div>

          <div className="flex flex-col items-center justify-center gap-4 py-24">
            <svg
              width="48"
              height="48"
              viewBox="0 0 48 48"
              fill="none"
              className="text-red-400 opacity-60"
            >
              <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="2" />
              <path
                d="M17 17l14 14M31 17L17 31"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
            <p className="text-sm text-[#e2e8f0]">{error}</p>
            <button
              onClick={fetchBranches}
              className="mt-2 rounded-lg bg-[#111318] border border-[rgba(255,255,255,0.07)] px-4 py-2 text-sm font-medium text-[#e2e8f0] transition-colors hover:bg-[rgba(255,255,255,0.05)]"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* --------------- Main render --------------- */
  return (
    <div className="min-h-screen bg-[#0a0c0f] p-6">
      <div className="mx-auto max-w-7xl">
        {/* Breadcrumb */}
        <div className="mb-6 flex items-center gap-2 text-sm text-[#64748b]">
          <a href="/repos" className="hover:text-[#e2e8f0] transition-colors">
            Repos
          </a>
          <span>/</span>
          <span className="text-[#e2e8f0]">
            {owner}/{name}
          </span>
          <span>/</span>
          <span className="text-[#e2e8f0]">Branches</span>
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-6">
          {/* Left: Branch List (60%) */}
          <div>
            {loading ? (
              <BranchListSkeleton />
            ) : (
              <BranchList
                branches={branchesForList}
                defaultBranch={data?.defaultBranch ?? ''}
              />
            )}
          </div>

          {/* Right: Conflict Heatmap (40%) */}
          <div className="flex flex-col gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                Conflict Risk
              </h2>
              <p className="text-xs text-[#64748b] mt-0.5">
                Files touched by multiple branches
              </p>
            </div>

            {loading ? (
              <HeatmapSkeleton />
            ) : (
              <ConflictHeatmap files={conflictFiles} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
