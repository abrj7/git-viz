"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import ActivityHeatmap from "@/components/ActivityHeatmap";
import Skeleton from "@/components/Skeleton";
import ErrorState from "@/components/ErrorState";

interface Contributor {
  login: string;
  avatar_url: string;
  contributions: number;
  additions: number;
  deletions: number;
}

interface WeekData {
  total: number;
  week: number;
  days: number[];
}

interface ContributorsData {
  contributors: Contributor[];
  commitActivity: WeekData[];
}

function CustomBarTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ value: number; payload: { login: string } }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  return (
    <div
      style={{
        backgroundColor: "#1a1d24",
        border: "1px solid rgba(255,255,255,0.12)",
        borderRadius: 8,
        padding: "8px 12px",
        fontSize: 13,
      }}
    >
      <p style={{ color: "#e2e8f0", fontWeight: 600, marginBottom: 2 }}>
        {item.payload.login}
      </p>
      <p style={{ color: "#4ade80", margin: 0 }}>
        {item.value.toLocaleString()} commits
      </p>
    </div>
  );
}

export default function ContributorsPage() {
  const params = useParams<{ owner: string; name: string }>();
  const owner = params.owner;
  const name = params.name;

  const [data, setData] = useState<ContributorsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/github/repo/${owner}/${name}/contributors`
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Failed to fetch (${res.status})`);
      }
      const json: ContributorsData = await res.json();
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
        <Skeleton className="h-[340px] w-full" />
        <Skeleton className="h-[160px] w-full" />
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={fetchData} />;
  }

  if (!data) return null;

  const { contributors, commitActivity } = data;

  // Bar chart data: top 15 sorted descending
  const barData = [...contributors]
    .sort((a, b) => b.contributions - a.contributions)
    .slice(0, 15)
    .reverse()
    .map((c) => ({
      login: c.login,
      contributions: c.contributions,
    }));

  // Contributor list sorted by contributions
  const sortedContributors = [...contributors].sort(
    (a, b) => b.contributions - a.contributions
  );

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
          Contributors
        </h1>
        <p style={{ fontSize: 14, color: "#64748b" }}>
          {contributors.length} contributor
          {contributors.length !== 1 ? "s" : ""} to {owner}/{name}
        </p>
      </div>

      {/* Bar Chart */}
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
          Commits per contributor
        </h2>
        <ResponsiveContainer width="100%" height={Math.max(barData.length * 36, 200)}>
          <BarChart
            data={barData}
            layout="vertical"
            margin={{ top: 0, right: 24, bottom: 0, left: 0 }}
          >
            <CartesianGrid
              horizontal={false}
              stroke="rgba(255,255,255,0.1)"
            />
            <XAxis
              type="number"
              tick={{ fill: "#64748b", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="login"
              tick={{
                fill: "#94a3b8",
                fontSize: 12,
                fontFamily: "var(--font-mono), monospace",
              }}
              width={120}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              content={<CustomBarTooltip />}
              cursor={{ fill: "rgba(255,255,255,0.04)" }}
            />
            <Bar
              dataKey="contributions"
              fill="#4ade80"
              radius={[0, 4, 4, 0]}
              barSize={20}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Activity Heatmap */}
      {commitActivity && commitActivity.length > 0 && (
        <div
          style={{
            backgroundColor: "#111318",
            border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: 12,
            padding: 24,
            position: "relative",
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
            Commit activity
          </h2>
          <ActivityHeatmap data={commitActivity} />
          {/* Legend */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              marginTop: 12,
              justifyContent: "flex-end",
            }}
          >
            <span
              style={{
                fontSize: 11,
                color: "#64748b",
                marginRight: 4,
                fontFamily: "var(--font-mono), monospace",
              }}
            >
              Less
            </span>
            {["#161b22", "#0e4429", "#006d32", "#26a641", "#39d353"].map(
              (color) => (
                <div
                  key={color}
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 2,
                    backgroundColor: color,
                  }}
                />
              )
            )}
            <span
              style={{
                fontSize: 11,
                color: "#64748b",
                marginLeft: 4,
                fontFamily: "var(--font-mono), monospace",
              }}
            >
              More
            </span>
          </div>
        </div>
      )}

      {/* Contributor Cards Grid */}
      <div>
        <h2
          style={{
            fontSize: 16,
            fontWeight: 600,
            color: "#e2e8f0",
            marginBottom: 16,
          }}
        >
          All contributors
        </h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 12,
          }}
        >
          {sortedContributors.map((contributor) => (
            <div
              key={contributor.login}
              style={{
                backgroundColor: "#111318",
                border: "1px solid rgba(255,255,255,0.07)",
                borderRadius: 10,
                padding: 16,
                display: "flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              <img
                src={contributor.avatar_url}
                alt={contributor.login}
                width={40}
                height={40}
                style={{ borderRadius: "50%", flexShrink: 0 }}
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <a
                  href={`https://github.com/${contributor.login}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: "#4ade80",
                    fontSize: 14,
                    fontWeight: 600,
                    textDecoration: "none",
                    display: "block",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {contributor.login}
                </a>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    marginTop: 4,
                    fontSize: 12,
                    fontFamily: "var(--font-mono), monospace",
                  }}
                >
                  <span style={{ color: "#94a3b8" }}>
                    {contributor.contributions.toLocaleString()} commits
                  </span>
                  {contributor.additions != null && (
                    <span style={{ color: "#4ade80" }}>
                      +{contributor.additions.toLocaleString()}
                    </span>
                  )}
                  {contributor.deletions != null && (
                    <span style={{ color: "#f87171" }}>
                      -{contributor.deletions.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
