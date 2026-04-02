"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import ReleaseTimeline from "@/components/ReleaseTimeline";
import Skeleton from "@/components/Skeleton";
import ErrorState from "@/components/ErrorState";

interface Release {
  id: number;
  tag_name: string;
  name: string | null;
  body: string | null;
  published_at: string | null;
  html_url: string;
  author: {
    login: string;
    avatar_url: string;
  } | null;
}

interface Tag {
  name: string;
  commit: {
    sha: string;
  };
}

interface ReleasesData {
  releases: Release[];
  tags: Tag[];
}

export default function ReleasesPage() {
  const params = useParams<{ owner: string; name: string }>();
  const owner = params.owner;
  const name = params.name;

  const [data, setData] = useState<ReleasesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/github/repo/${owner}/${name}/releases`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Failed to fetch releases (${res.status})`);
      }
      const json: ReleasesData = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [owner, name]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex flex-col gap-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-[260px] w-full" />
        <Skeleton className="h-[200px] w-full" />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={fetchData} />;
  }

  if (!data) return null;

  const { releases, tags } = data;

  // Determine which tags are NOT associated with a release
  const releaseTagNames = new Set(releases.map((r) => r.tag_name));
  const orphanTags = tags.filter((t) => !releaseTagNames.has(t.name));

  return (
    <div className="flex flex-col gap-10">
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
          Releases
        </h1>
        <p style={{ fontSize: 14, color: "#64748b" }}>
          {releases.length} release{releases.length !== 1 ? "s" : ""},{" "}
          {tags.length} tag{tags.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Timeline */}
      {releases.length > 0 ? (
        <div
          style={{
            backgroundColor: "#111318",
            border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: 12,
            padding: 24,
          }}
        >
          <h2
            style={{
              fontSize: 16,
              fontWeight: 600,
              color: "#e2e8f0",
              marginBottom: 20,
            }}
          >
            Release timeline
          </h2>
          <ReleaseTimeline
            releases={releases}
            owner={owner}
            repoName={name}
          />
        </div>
      ) : (
        <div
          style={{
            backgroundColor: "#111318",
            border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: 12,
            padding: 40,
            textAlign: "center",
          }}
        >
          <svg
            width="40"
            height="40"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#64748b"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ margin: "0 auto 12px", display: "block" }}
          >
            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
            <line x1="7" y1="7" x2="7.01" y2="7" />
          </svg>
          <p style={{ color: "#94a3b8", fontSize: 15 }}>
            No releases found for this repository.
          </p>
        </div>
      )}

      {/* Orphan tags (tags without releases) */}
      {orphanTags.length > 0 && (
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
              Tags without releases
            </h2>
            <p
              style={{
                fontSize: 12,
                color: "#64748b",
                margin: "4px 0 0",
              }}
            >
              {orphanTags.length} tag{orphanTags.length !== 1 ? "s" : ""}
            </p>
          </div>
          <div>
            {orphanTags.map((tag, i) => (
              <div
                key={tag.name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "10px 20px",
                  borderBottom:
                    i < orphanTags.length - 1
                      ? "1px solid rgba(255,255,255,0.04)"
                      : "none",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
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
                  >
                    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                    <line x1="7" y1="7" x2="7.01" y2="7" />
                  </svg>
                  <span
                    style={{
                      fontSize: 14,
                      color: "#e2e8f0",
                      fontFamily: "var(--font-mono), monospace",
                    }}
                  >
                    {tag.name}
                  </span>
                </div>
                <code
                  style={{
                    fontSize: 12,
                    color: "#64748b",
                    fontFamily: "var(--font-mono), monospace",
                    backgroundColor: "rgba(255,255,255,0.04)",
                    padding: "2px 8px",
                    borderRadius: 4,
                  }}
                >
                  {tag.commit.sha.slice(0, 7)}
                </code>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
