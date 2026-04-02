'use client';

import { useState, useMemo } from 'react';

interface Branch {
  name: string;
  isDefault: boolean;
  aheadBy: number;
  behindBy: number;
  lastCommitDate: string;
}

interface BranchListProps {
  branches: Branch[];
  defaultBranch: string;
}

type SortKey = 'updated' | 'name' | 'ahead' | 'behind';

function getRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);
  const diffWeek = Math.floor(diffDay / 7);
  const diffMonth = Math.floor(diffDay / 30);
  const diffYear = Math.floor(diffDay / 365);

  if (diffSec < 60) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  if (diffWeek < 5) return `${diffWeek}w ago`;
  if (diffMonth < 12) return `${diffMonth}mo ago`;
  return `${diffYear}y ago`;
}

function getDaysSince(dateStr: string): number {
  const date = new Date(dateStr);
  const now = new Date();
  return Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
}

function StaleBadge({ days }: { days: number }) {
  if (days >= 30) {
    return (
      <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium bg-red-500/15 text-red-400 border border-red-500/20">
        very stale
      </span>
    );
  }
  if (days >= 14) {
    return (
      <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium bg-amber-500/15 text-amber-400 border border-amber-500/20">
        stale
      </span>
    );
  }
  return null;
}

export default function BranchList({ branches, defaultBranch }: BranchListProps) {
  const [sortKey, setSortKey] = useState<SortKey>('updated');

  const sorted = useMemo(() => {
    const copy = [...branches];
    switch (sortKey) {
      case 'updated':
        return copy.sort(
          (a, b) =>
            new Date(b.lastCommitDate).getTime() -
            new Date(a.lastCommitDate).getTime()
        );
      case 'name':
        return copy.sort((a, b) => a.name.localeCompare(b.name));
      case 'ahead':
        return copy.sort((a, b) => b.aheadBy - a.aheadBy);
      case 'behind':
        return copy.sort((a, b) => b.behindBy - a.behindBy);
      default:
        return copy;
    }
  }, [branches, sortKey]);

  const sortOptions: { key: SortKey; label: string }[] = [
    { key: 'updated', label: 'Last updated' },
    { key: 'name', label: 'Name' },
    { key: 'ahead', label: 'Ahead' },
    { key: 'behind', label: 'Behind' },
  ];

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-semibold tracking-tight">Branches</h2>
          <span className="inline-flex items-center justify-center rounded-full bg-[rgba(255,255,255,0.07)] px-2 py-0.5 text-xs font-medium text-[#64748b]">
            {branches.length}
          </span>
        </div>

        {/* Sort controls */}
        <div className="flex items-center gap-1 rounded-lg border border-[rgba(255,255,255,0.07)] bg-[#0a0c0f] p-0.5">
          {sortOptions.map((opt) => (
            <button
              key={opt.key}
              onClick={() => setSortKey(opt.key)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                sortKey === opt.key
                  ? 'bg-[#111318] text-[#e2e8f0] shadow-sm'
                  : 'text-[#64748b] hover:text-[#e2e8f0]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Branch rows */}
      <div className="flex flex-col rounded-xl border border-[rgba(255,255,255,0.07)] bg-[#111318] overflow-hidden">
        {sorted.map((branch, idx) => {
          const days = getDaysSince(branch.lastCommitDate);
          return (
            <div
              key={branch.name}
              className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[rgba(255,255,255,0.03)] ${
                idx !== 0 ? 'border-t border-[rgba(255,255,255,0.07)]' : ''
              }`}
            >
              {/* Left: name + badges */}
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {/* Branch icon */}
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  className="shrink-0 text-[#64748b]"
                >
                  <path
                    d="M5 3.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM5 12.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM14 3.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z"
                    stroke="currentColor"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M3.5 5v5.5M12.5 5v2.5a2 2 0 0 1-2 2h-4"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                </svg>

                <span
                  className="truncate font-[family-name:var(--font-ibm-plex-mono)] text-sm"
                  title={branch.name}
                >
                  {branch.name}
                </span>

                {branch.isDefault && (
                  <span className="shrink-0 inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium bg-[rgba(74,222,128,0.15)] text-[#4ade80] border border-[rgba(74,222,128,0.2)]">
                    default
                  </span>
                )}

                <StaleBadge days={days} />
              </div>

              {/* Right: ahead/behind + date */}
              <div className="flex items-center gap-3 shrink-0">
                {!branch.isDefault && (
                  <div className="flex items-center gap-1.5">
                    {branch.aheadBy > 0 && (
                      <span className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-medium bg-emerald-500/10 text-emerald-400">
                        <span className="text-[10px]">&uarr;</span>
                        {branch.aheadBy}
                      </span>
                    )}
                    {branch.behindBy > 0 && (
                      <span className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-medium bg-red-500/10 text-red-400">
                        <span className="text-[10px]">&darr;</span>
                        {branch.behindBy}
                      </span>
                    )}
                    {branch.aheadBy === 0 && branch.behindBy === 0 && (
                      <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium text-[#64748b]">
                        even
                      </span>
                    )}
                  </div>
                )}

                <span className="text-xs text-[#64748b] tabular-nums w-[60px] text-right">
                  {getRelativeTime(branch.lastCommitDate)}
                </span>
              </div>
            </div>
          );
        })}

        {sorted.length === 0 && (
          <div className="flex items-center justify-center py-12 text-sm text-[#64748b]">
            No branches found
          </div>
        )}
      </div>
    </div>
  );
}
