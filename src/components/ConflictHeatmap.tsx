'use client';

import { useState, useMemo, useCallback } from 'react';

interface ConflictHeatmapProps {
  files: { path: string; branches: string[] }[];
}

interface TreeNode {
  name: string;
  path: string;
  children: TreeNode[];
  branches: string[];
  maxConflict: number;
}

function buildTree(files: { path: string; branches: string[] }[]): TreeNode {
  const root: TreeNode = {
    name: '',
    path: '',
    children: [],
    branches: [],
    maxConflict: 0,
  };

  for (const file of files) {
    const parts = file.path.split('/');
    let current = root;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isFile = i === parts.length - 1;
      const currentPath = parts.slice(0, i + 1).join('/');

      let child = current.children.find((c) => c.name === part);
      if (!child) {
        child = {
          name: part,
          path: currentPath,
          children: [],
          branches: isFile ? file.branches : [],
          maxConflict: isFile ? file.branches.length : 0,
        };
        current.children.push(child);
      } else if (isFile) {
        child.branches = file.branches;
        child.maxConflict = file.branches.length;
      }

      current = child;
    }
  }

  // Propagate maxConflict up
  function propagate(node: TreeNode): number {
    if (node.children.length === 0) {
      return node.maxConflict;
    }
    let max = 0;
    for (const child of node.children) {
      const childMax = propagate(child);
      if (childMax > max) max = childMax;
    }
    node.maxConflict = max;
    return max;
  }

  propagate(root);

  // Sort children: highest conflict first, then dirs before files, then alphabetical
  function sortTree(node: TreeNode) {
    node.children.sort((a, b) => {
      if (b.maxConflict !== a.maxConflict) return b.maxConflict - a.maxConflict;
      const aIsDir = a.children.length > 0 ? 1 : 0;
      const bIsDir = b.children.length > 0 ? 1 : 0;
      if (bIsDir !== aIsDir) return bIsDir - aIsDir;
      return a.name.localeCompare(b.name);
    });
    for (const child of node.children) {
      sortTree(child);
    }
  }

  sortTree(root);

  return root;
}

function getConflictColor(count: number): string {
  if (count >= 3) return '#f87171';
  if (count === 2) return '#fb923c';
  return '#4ade80';
}

function FolderIcon({ color }: { color: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      className="shrink-0"
    >
      <path
        d="M2 4a1 1 0 0 1 1-1h3.586a1 1 0 0 1 .707.293L8.5 4.5H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4Z"
        stroke={color}
        strokeWidth="1.2"
        fill={color}
        fillOpacity="0.1"
      />
    </svg>
  );
}

function FileIcon({ color }: { color: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      className="shrink-0"
    >
      <path
        d="M4 2h5.586a1 1 0 0 1 .707.293l2.414 2.414a1 1 0 0 1 .293.707V13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z"
        stroke={color}
        strokeWidth="1.2"
        fill={color}
        fillOpacity="0.1"
      />
      <path
        d="M9 2v3a1 1 0 0 0 1 1h3"
        stroke={color}
        strokeWidth="1.2"
      />
    </svg>
  );
}

function ConflictDot({ count }: { count: number }) {
  const color = getConflictColor(count);
  const shouldPulse = count >= 3;

  return (
    <span className="relative inline-flex items-center justify-center shrink-0">
      {shouldPulse && (
        <span
          className="absolute inline-flex h-2.5 w-2.5 rounded-full opacity-40 animate-ping"
          style={{ backgroundColor: color }}
        />
      )}
      <span
        className="relative inline-flex h-2 w-2 rounded-full"
        style={{ backgroundColor: color }}
      />
    </span>
  );
}

function TreeNodeRow({
  node,
  depth,
  expandedPaths,
  toggleExpand,
}: {
  node: TreeNode;
  depth: number;
  expandedPaths: Set<string>;
  toggleExpand: (path: string) => void;
}) {
  const isDir = node.children.length > 0;
  const isExpanded = expandedPaths.has(node.path);
  const color = getConflictColor(node.maxConflict);
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <>
      <div
        className={`group flex items-center gap-2 py-1 px-2 rounded transition-colors relative ${
          isDir ? 'cursor-pointer hover:bg-[rgba(255,255,255,0.03)]' : 'hover:bg-[rgba(255,255,255,0.03)]'
        }`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={isDir ? () => toggleExpand(node.path) : undefined}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        {/* Guide lines */}
        {depth > 0 && (
          <div
            className="absolute top-0 bottom-0 border-l border-[rgba(255,255,255,0.05)]"
            style={{ left: `${(depth - 1) * 16 + 14}px` }}
          />
        )}

        {/* Expand/collapse chevron for dirs */}
        {isDir ? (
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            className={`shrink-0 text-[#64748b] transition-transform ${
              isExpanded ? 'rotate-90' : ''
            }`}
          >
            <path
              d="M4.5 2.5L8 6L4.5 9.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <span className="w-3 shrink-0" />
        )}

        {/* Icon */}
        {isDir ? <FolderIcon color={color} /> : <FileIcon color={color} />}

        {/* Name */}
        <span className="font-[family-name:var(--font-ibm-plex-mono)] text-xs text-[#e2e8f0] truncate">
          {node.name}
        </span>

        {/* Conflict dot + count */}
        <div className="flex items-center gap-1.5 ml-auto shrink-0">
          {!isDir && node.branches.length > 0 && (
            <span className="text-[10px] text-[#64748b] font-medium tabular-nums">
              {node.branches.length} {node.branches.length === 1 ? 'branch' : 'branches'}
            </span>
          )}
          <ConflictDot count={node.maxConflict} />
        </div>

        {/* Tooltip showing which branches touched this file */}
        {showTooltip && !isDir && node.branches.length > 0 && (
          <div className="absolute z-50 left-full ml-2 top-1/2 -translate-y-1/2 pointer-events-none">
            <div className="bg-[#1a1d24] border border-[rgba(255,255,255,0.1)] rounded-lg px-3 py-2 shadow-xl min-w-[160px]">
              <p className="text-[10px] uppercase tracking-wider text-[#64748b] font-medium mb-1.5">
                Branches
              </p>
              <div className="flex flex-col gap-1">
                {node.branches.map((b) => (
                  <span
                    key={b}
                    className="font-[family-name:var(--font-ibm-plex-mono)] text-[11px] text-[#e2e8f0]"
                  >
                    {b}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Children */}
      {isDir && isExpanded && (
        <>
          {node.children.map((child) => (
            <TreeNodeRow
              key={child.path}
              node={child}
              depth={depth + 1}
              expandedPaths={expandedPaths}
              toggleExpand={toggleExpand}
            />
          ))}
        </>
      )}
    </>
  );
}

export default function ConflictHeatmap({ files }: ConflictHeatmapProps) {
  const tree = useMemo(() => buildTree(files), [files]);

  // Auto-expand top-level dirs and any with high conflict
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    function autoExpand(node: TreeNode, depth: number) {
      if (node.children.length > 0) {
        if (depth < 2 || node.maxConflict >= 2) {
          initial.add(node.path);
        }
        for (const child of node.children) {
          autoExpand(child, depth + 1);
        }
      }
    }
    autoExpand(tree, 0);
    return initial;
  });

  const toggleExpand = useCallback((path: string) => {
    setExpandedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  }, []);

  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <svg
          width="40"
          height="40"
          viewBox="0 0 40 40"
          fill="none"
          className="text-[#4ade80] opacity-60"
        >
          <circle
            cx="20"
            cy="20"
            r="16"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M13 20l4 4 10-10"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <p className="text-sm text-[#64748b]">No branch conflicts detected</p>
      </div>
    );
  }

  // Stats
  const highConflict = files.filter((f) => f.branches.length >= 3).length;
  const medConflict = files.filter((f) => f.branches.length === 2).length;

  return (
    <div className="flex flex-col gap-3">
      {/* Summary badges */}
      {(highConflict > 0 || medConflict > 0) && (
        <div className="flex items-center gap-2 flex-wrap">
          {highConflict > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium bg-red-500/10 text-red-400 border border-red-500/15">
              <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
              {highConflict} high risk
            </span>
          )}
          {medConflict > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium bg-orange-500/10 text-orange-400 border border-orange-500/15">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-400" />
              {medConflict} medium risk
            </span>
          )}
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-4 text-[10px] text-[#64748b]">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#4ade80]" />
          1 branch
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#fb923c]" />
          2 branches
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#f87171]" />
          3+ branches
        </div>
      </div>

      {/* Tree */}
      <div className="rounded-xl border border-[rgba(255,255,255,0.07)] bg-[#111318] overflow-hidden">
        <div className="max-h-[600px] overflow-y-auto py-1">
          {tree.children.map((child) => (
            <TreeNodeRow
              key={child.path}
              node={child}
              depth={0}
              expandedPaths={expandedPaths}
              toggleExpand={toggleExpand}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
