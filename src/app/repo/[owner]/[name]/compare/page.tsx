"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useSearchParams } from "next/navigation";
import "diff2html/bundles/css/diff2html.min.css";
import { html as diff2htmlHtml } from "diff2html";
import Skeleton from "@/components/Skeleton";
import ErrorState from "@/components/ErrorState";

interface Branch {
  name: string;
  isDefault: boolean;
}

interface BranchesData {
  defaultBranch: string;
  branches: Branch[];
}

interface CompareFile {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  changes: number;
  patch?: string;
}

interface CompareCommit {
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
}

interface CompareData {
  ahead_by: number;
  behind_by: number;
  total_commits: number;
  commits: CompareCommit[];
  files: CompareFile[];
  diff_url: string;
  status: string;
}

export default function ComparePage() {
  const params = useParams<{ owner: string; name: string }>();
  const searchParams = useSearchParams();
  const owner = params.owner;
  const name = params.name;

  const [branches, setBranches] = useState<Branch[]>([]);
  const [defaultBranch, setDefaultBranch] = useState<string>("main");
  const [base, setBase] = useState<string>(searchParams.get("base") || "");
  const [head, setHead] = useState<string>(searchParams.get("head") || "");
  const [comparison, setComparison] = useState<CompareData | null>(null);
  const [diffHtml, setDiffHtml] = useState<string>("");
  const [loadingBranches, setLoadingBranches] = useState(true);
  const [loadingCompare, setLoadingCompare] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedFiles, setExpandedFiles] = useState<Set<string>>(new Set());

  // Fetch branches
  const fetchBranches = useCallback(async () => {
    setLoadingBranches(true);
    try {
      const res = await fetch(`/api/github/repo/${owner}/${name}/branches`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Failed to fetch branches (${res.status})`);
      }
      const json: BranchesData = await res.json();
      setBranches(json.branches);
      setDefaultBranch(json.defaultBranch);

      // Set defaults if not from URL params
      const urlBase = searchParams.get("base");
      const urlHead = searchParams.get("head");

      if (urlBase) {
        setBase(urlBase);
      } else {
        setBase(json.defaultBranch);
      }

      if (urlHead) {
        setHead(urlHead);
      } else {
        const firstNonDefault = json.branches.find(
          (b: Branch) => b.name !== json.defaultBranch
        );
        if (firstNonDefault) {
          setHead(firstNonDefault.name);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load branches");
    } finally {
      setLoadingBranches(false);
    }
  }, [owner, name, searchParams]);

  useEffect(() => {
    fetchBranches();
  }, [fetchBranches]);

  // Fetch comparison
  const fetchComparison = useCallback(async () => {
    if (!base || !head || base === head) {
      setComparison(null);
      setDiffHtml("");
      return;
    }

    setLoadingCompare(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/github/repo/${owner}/${name}/compare?base=${encodeURIComponent(base)}&head=${encodeURIComponent(head)}`
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Comparison failed (${res.status})`);
      }
      const json = await res.json();
      setComparison(json);

      // Build diff string from file patches
      if (json.files && json.files.length > 0) {
        const diffString = json.diff || json.files
          .filter((f: CompareFile) => f.patch)
          .map(
            (f: CompareFile) =>
              `diff --git a/${f.filename} b/${f.filename}\n--- a/${f.filename}\n+++ b/${f.filename}\n${f.patch}`
          )
          .join("\n");

        if (diffString) {
          const rendered = diff2htmlHtml(diffString, {
            drawFileList: false,
            matching: "lines",
            outputFormat: "side-by-side",
          });
          setDiffHtml(rendered);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Comparison failed");
    } finally {
      setLoadingCompare(false);
    }
  }, [owner, name, base, head]);

  useEffect(() => {
    if (!loadingBranches && base && head) {
      fetchComparison();
    }
  }, [base, head, loadingBranches, fetchComparison]);

  function toggleFile(filename: string) {
    setExpandedFiles((prev) => {
      const next = new Set(prev);
      if (next.has(filename)) {
        next.delete(filename);
      } else {
        next.add(filename);
      }
      return next;
    });
  }

  function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  function statusBadge(status: string) {
    const colors: Record<string, { bg: string; text: string }> = {
      added: { bg: "rgba(74,222,128,0.12)", text: "#4ade80" },
      removed: { bg: "rgba(248,113,113,0.12)", text: "#f87171" },
      modified: { bg: "rgba(251,191,36,0.12)", text: "#fbbf24" },
      renamed: { bg: "rgba(96,165,250,0.12)", text: "#60a5fa" },
    };
    const c = colors[status] || colors.modified;
    return (
      <span
        style={{
          fontSize: 11,
          padding: "2px 6px",
          borderRadius: 4,
          backgroundColor: c.bg,
          color: c.text,
          fontFamily: "var(--font-mono), monospace",
          textTransform: "uppercase",
        }}
      >
        {status}
      </span>
    );
  }

  if (loadingBranches) {
    return (
      <div className="flex flex-col gap-8">
        <Skeleton className="h-8 w-48" />
        <div className="flex gap-4">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-48" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div>
        <h1
          style={{
            fontSize: 24,
            fontWeight: 700,
            color: "#e2e8f0",
            marginBottom: 4,
          }}
        >
          Compare
        </h1>
        <p style={{ fontSize: 14, color: "#64748b" }}>
          Compare branches, tags, or commits
        </p>
      </div>

      {/* Branch selectors */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <label
            style={{
              fontSize: 12,
              color: "#64748b",
              fontFamily: "var(--font-mono), monospace",
            }}
          >
            base
          </label>
          <select
            value={base}
            onChange={(e) => setBase(e.target.value)}
            style={{
              backgroundColor: "#111318",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 8,
              padding: "8px 12px",
              color: "#e2e8f0",
              fontSize: 14,
              fontFamily: "var(--font-mono), monospace",
              minWidth: 180,
              outline: "none",
              cursor: "pointer",
              appearance: "none",
              backgroundImage:
                "url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='%2364748b' viewBox='0 0 16 16'%3e%3cpath d='M4.646 6.646a.5.5 0 0 1 .708 0L8 9.293l2.646-2.647a.5.5 0 0 1 .708.708l-3 3a.5.5 0 0 1-.708 0l-3-3a.5.5 0 0 1 0-.708z'/%3e%3c/svg%3e\")",
              backgroundRepeat: "no-repeat",
              backgroundPosition: "right 10px center",
              paddingRight: 32,
            }}
          >
            {branches.map((b) => (
              <option key={b.name} value={b.name}>
                {b.name}
                {b.name === defaultBranch ? " (default)" : ""}
              </option>
            ))}
          </select>
        </div>

        <span
          style={{
            color: "#64748b",
            fontSize: 20,
            marginTop: 18,
            fontWeight: 300,
          }}
        >
          ...
        </span>

        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <label
            style={{
              fontSize: 12,
              color: "#64748b",
              fontFamily: "var(--font-mono), monospace",
            }}
          >
            head
          </label>
          <select
            value={head}
            onChange={(e) => setHead(e.target.value)}
            style={{
              backgroundColor: "#111318",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 8,
              padding: "8px 12px",
              color: "#e2e8f0",
              fontSize: 14,
              fontFamily: "var(--font-mono), monospace",
              minWidth: 180,
              outline: "none",
              cursor: "pointer",
              appearance: "none",
              backgroundImage:
                "url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='%2364748b' viewBox='0 0 16 16'%3e%3cpath d='M4.646 6.646a.5.5 0 0 1 .708 0L8 9.293l2.646-2.647a.5.5 0 0 1 .708.708l-3 3a.5.5 0 0 1-.708 0l-3-3a.5.5 0 0 1 0-.708z'/%3e%3c/svg%3e\")",
              backgroundRepeat: "no-repeat",
              backgroundPosition: "right 10px center",
              paddingRight: 32,
            }}
          >
            {branches.map((b) => (
              <option key={b.name} value={b.name}>
                {b.name}
                {b.name === defaultBranch ? " (default)" : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Same branch warning */}
      {base === head && base !== "" && (
        <div
          style={{
            backgroundColor: "rgba(251,191,36,0.08)",
            border: "1px solid rgba(251,191,36,0.2)",
            borderRadius: 8,
            padding: "12px 16px",
            fontSize: 14,
            color: "#fbbf24",
          }}
        >
          Base and head are the same. Choose different refs to compare.
        </div>
      )}

      {/* Loading comparison */}
      {loadingCompare && (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {/* Error */}
      {error && !loadingCompare && (
        <ErrorState message={error} onRetry={fetchComparison} />
      )}

      {/* Comparison results */}
      {comparison && !loadingCompare && (
        <>
          {/* Summary bar */}
          <div
            style={{
              backgroundColor: "#111318",
              border: "1px solid rgba(255,255,255,0.07)",
              borderRadius: 10,
              padding: "14px 20px",
              display: "flex",
              alignItems: "center",
              gap: 20,
              flexWrap: "wrap",
              fontSize: 14,
              fontFamily: "var(--font-mono), monospace",
            }}
          >
            <span style={{ color: "#e2e8f0" }}>
              <strong>{comparison.commits?.length || 0}</strong>{" "}
              <span style={{ color: "#64748b" }}>
                commit{(comparison.commits?.length || 0) !== 1 ? "s" : ""}
              </span>
            </span>
            <span style={{ color: "#e2e8f0" }}>
              <strong>{comparison.files?.length || 0}</strong>{" "}
              <span style={{ color: "#64748b" }}>
                file{(comparison.files?.length || 0) !== 1 ? "s" : ""} changed
              </span>
            </span>
            <span style={{ color: "#4ade80" }}>
              +
              {(
                comparison.files?.reduce(
                  (sum: number, f: CompareFile) => sum + f.additions,
                  0
                ) || 0
              ).toLocaleString()}
            </span>
            <span style={{ color: "#f87171" }}>
              -
              {(
                comparison.files?.reduce(
                  (sum: number, f: CompareFile) => sum + f.deletions,
                  0
                ) || 0
              ).toLocaleString()}
            </span>
            {comparison.ahead_by > 0 && (
              <span style={{ color: "#64748b", marginLeft: "auto" }}>
                {comparison.ahead_by} ahead, {comparison.behind_by} behind
              </span>
            )}
          </div>

          {/* Commit list */}
          {comparison.commits && comparison.commits.length > 0 && (
            <div
              style={{
                backgroundColor: "#111318",
                border: "1px solid rgba(255,255,255,0.07)",
                borderRadius: 12,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  padding: "14px 20px",
                  borderBottom: "1px solid rgba(255,255,255,0.07)",
                }}
              >
                <h2 style={{ fontSize: 15, fontWeight: 600, color: "#e2e8f0" }}>
                  Commits
                </h2>
              </div>
              {comparison.commits.map((commit, i) => (
                <div
                  key={commit.sha}
                  style={{
                    padding: "12px 20px",
                    borderBottom:
                      i < comparison.commits.length - 1
                        ? "1px solid rgba(255,255,255,0.04)"
                        : "none",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  {commit.author?.avatar_url && (
                    <img
                      src={commit.author.avatar_url}
                      alt={commit.author.login}
                      width={28}
                      height={28}
                      style={{ borderRadius: "50%", flexShrink: 0 }}
                    />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p
                      style={{
                        fontSize: 14,
                        color: "#e2e8f0",
                        margin: 0,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {commit.commit.message.split("\n")[0]}
                    </p>
                    <p
                      style={{
                        fontSize: 12,
                        color: "#64748b",
                        margin: "2px 0 0",
                      }}
                    >
                      {commit.author?.login || commit.commit.author.name} on{" "}
                      {formatDate(commit.commit.author.date)}
                    </p>
                  </div>
                  <code
                    style={{
                      fontSize: 12,
                      color: "#94a3b8",
                      fontFamily: "var(--font-mono), monospace",
                      backgroundColor: "rgba(255,255,255,0.04)",
                      padding: "2px 8px",
                      borderRadius: 4,
                      flexShrink: 0,
                    }}
                  >
                    {commit.sha.slice(0, 7)}
                  </code>
                </div>
              ))}
            </div>
          )}

          {/* Files changed list */}
          {comparison.files && comparison.files.length > 0 && (
            <div
              style={{
                backgroundColor: "#111318",
                border: "1px solid rgba(255,255,255,0.07)",
                borderRadius: 12,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  padding: "14px 20px",
                  borderBottom: "1px solid rgba(255,255,255,0.07)",
                }}
              >
                <h2 style={{ fontSize: 15, fontWeight: 600, color: "#e2e8f0" }}>
                  Files changed
                </h2>
              </div>
              {comparison.files.map((file, i) => (
                <div
                  key={file.filename}
                  style={{
                    borderBottom:
                      i < comparison.files.length - 1
                        ? "1px solid rgba(255,255,255,0.04)"
                        : "none",
                  }}
                >
                  <button
                    onClick={() => toggleFile(file.filename)}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "10px 20px",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      textAlign: "left",
                      color: "#e2e8f0",
                    }}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#64748b"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{
                        transform: expandedFiles.has(file.filename)
                          ? "rotate(90deg)"
                          : "rotate(0deg)",
                        transition: "transform 0.15s ease",
                        flexShrink: 0,
                      }}
                    >
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                    <span
                      style={{
                        fontSize: 13,
                        fontFamily: "var(--font-mono), monospace",
                        flex: 1,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {file.filename}
                    </span>
                    {statusBadge(file.status)}
                    <span
                      style={{
                        fontSize: 12,
                        fontFamily: "var(--font-mono), monospace",
                        color: "#4ade80",
                        marginLeft: 4,
                      }}
                    >
                      +{file.additions}
                    </span>
                    <span
                      style={{
                        fontSize: 12,
                        fontFamily: "var(--font-mono), monospace",
                        color: "#f87171",
                      }}
                    >
                      -{file.deletions}
                    </span>
                  </button>
                  {expandedFiles.has(file.filename) && file.patch && (
                    <div
                      style={{
                        padding: "0 20px 12px",
                        overflow: "auto",
                      }}
                    >
                      <pre
                        style={{
                          fontSize: 12,
                          fontFamily: "var(--font-mono), monospace",
                          lineHeight: 1.6,
                          backgroundColor: "#0a0c0f",
                          border: "1px solid rgba(255,255,255,0.05)",
                          borderRadius: 6,
                          padding: 12,
                          margin: 0,
                          overflow: "auto",
                          color: "#cbd5e1",
                        }}
                      >
                        {file.patch.split("\n").map((line, li) => {
                          let lineColor = "#cbd5e1";
                          let lineBg = "transparent";
                          if (line.startsWith("+")) {
                            lineColor = "#4ade80";
                            lineBg = "rgba(74,222,128,0.06)";
                          } else if (line.startsWith("-")) {
                            lineColor = "#f87171";
                            lineBg = "rgba(248,113,113,0.06)";
                          } else if (line.startsWith("@@")) {
                            lineColor = "#60a5fa";
                          }
                          return (
                            <div
                              key={li}
                              style={{
                                color: lineColor,
                                backgroundColor: lineBg,
                                padding: "0 4px",
                              }}
                            >
                              {line}
                            </div>
                          );
                        })}
                      </pre>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Full diff (diff2html) */}
          {diffHtml && (
            <div
              style={{
                backgroundColor: "#111318",
                border: "1px solid rgba(255,255,255,0.07)",
                borderRadius: 12,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  padding: "14px 20px",
                  borderBottom: "1px solid rgba(255,255,255,0.07)",
                }}
              >
                <h2 style={{ fontSize: 15, fontWeight: 600, color: "#e2e8f0" }}>
                  Diff
                </h2>
              </div>
              <div
                style={{ padding: 16, overflow: "auto" }}
                dangerouslySetInnerHTML={{ __html: diffHtml }}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
