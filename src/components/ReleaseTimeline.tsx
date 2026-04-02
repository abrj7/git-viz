"use client";

import { useState, useRef, useEffect } from "react";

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

interface ReleaseTimelineProps {
  releases: Release[];
  owner: string;
  repoName: string;
}

export default function ReleaseTimeline({
  releases,
  owner,
  repoName,
}: ReleaseTimelineProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const sorted = [...releases].sort(
    (a, b) =>
      new Date(a.published_at || 0).getTime() -
      new Date(b.published_at || 0).getTime()
  );

  const selected = sorted.find((r) => r.id === selectedId) || null;

  // Auto-select latest release
  useEffect(() => {
    if (sorted.length > 0 && selectedId === null) {
      setSelectedId(sorted[sorted.length - 1].id);
    }
  }, [sorted, selectedId]);

  const nodeSpacing = 160;
  const totalWidth = Math.max(sorted.length * nodeSpacing + 120, 600);
  const timelineY = 120;

  function handleMouseDown(e: React.MouseEvent) {
    if (!scrollRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - scrollRef.current.offsetLeft);
    setScrollLeft(scrollRef.current.scrollLeft);
  }

  function handleMouseMove(e: React.MouseEvent) {
    if (!isDragging || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    scrollRef.current.scrollLeft = scrollLeft - walk;
  }

  function handleMouseUp() {
    setIsDragging(false);
  }

  function formatDate(dateStr: string | null): string {
    if (!dateStr) return "Unknown date";
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  return (
    <div>
      {/* Timeline scrollable area */}
      <div
        ref={scrollRef}
        style={{
          overflowX: "auto",
          cursor: isDragging ? "grabbing" : "grab",
          userSelect: "none",
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <svg
          width={totalWidth}
          height={240}
          style={{ display: "block", minWidth: "100%" }}
        >
          {/* Timeline line */}
          <line
            x1={40}
            y1={timelineY}
            x2={totalWidth - 40}
            y2={timelineY}
            stroke="rgba(100,116,139,0.3)"
            strokeWidth={2}
          />

          {sorted.map((release, i) => {
            const cx = 80 + i * nodeSpacing;
            const isAbove = i % 2 === 0;
            const isSelected = release.id === selectedId;
            const labelY = isAbove ? timelineY - 50 : timelineY + 50;
            const dateY = isAbove ? timelineY - 34 : timelineY + 66;
            const nameY = isAbove ? timelineY - 66 : timelineY + 84;
            const connectorY1 = isAbove ? timelineY - 24 : timelineY + 24;
            const connectorY2 = isAbove ? timelineY - 8 : timelineY + 8;

            return (
              <g
                key={release.id}
                style={{ cursor: "pointer" }}
                onClick={() => setSelectedId(release.id)}
              >
                {/* Connector line */}
                <line
                  x1={cx}
                  y1={connectorY2}
                  x2={cx}
                  y2={connectorY1}
                  stroke={isSelected ? "#4ade80" : "rgba(100,116,139,0.3)"}
                  strokeWidth={1}
                />

                {/* Node circle */}
                {isSelected && (
                  <circle
                    cx={cx}
                    cy={timelineY}
                    r={12}
                    fill="rgba(74,222,128,0.15)"
                    stroke="none"
                  >
                    <animate
                      attributeName="r"
                      values="10;14;10"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values="0.4;0.15;0.4"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                  </circle>
                )}
                <circle
                  cx={cx}
                  cy={timelineY}
                  r={isSelected ? 7 : 5}
                  fill={isSelected ? "#4ade80" : "#1a1d24"}
                  stroke={isSelected ? "#4ade80" : "#4ade80"}
                  strokeWidth={2}
                />

                {/* Tag name */}
                <text
                  x={cx}
                  y={labelY}
                  textAnchor="middle"
                  fill={isSelected ? "#4ade80" : "#e2e8f0"}
                  fontSize={12}
                  fontWeight={isSelected ? 600 : 400}
                  fontFamily="var(--font-mono), monospace"
                >
                  {release.tag_name}
                </text>

                {/* Date */}
                <text
                  x={cx}
                  y={dateY}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize={10}
                  fontFamily="var(--font-mono), monospace"
                >
                  {formatDate(release.published_at)}
                </text>

                {/* Release name (truncated) */}
                {release.name && (
                  <text
                    x={cx}
                    y={nameY}
                    textAnchor="middle"
                    fill={isSelected ? "#cbd5e1" : "#94a3b8"}
                    fontSize={10}
                  >
                    {release.name.length > 18
                      ? release.name.slice(0, 18) + "..."
                      : release.name}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected release card */}
      {selected && (
        <div
          style={{
            marginTop: 24,
            backgroundColor: "#111318",
            border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: 12,
            padding: 24,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginBottom: 16,
            }}
          >
            {selected.author?.avatar_url && (
              <img
                src={selected.author.avatar_url}
                alt={selected.author.login}
                width={32}
                height={32}
                style={{ borderRadius: "50%" }}
              />
            )}
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span
                  style={{
                    fontSize: 18,
                    fontWeight: 600,
                    color: "#e2e8f0",
                  }}
                >
                  {selected.name || selected.tag_name}
                </span>
                <span
                  style={{
                    fontSize: 12,
                    fontFamily: "var(--font-mono), monospace",
                    backgroundColor: "rgba(74,222,128,0.12)",
                    color: "#4ade80",
                    padding: "2px 8px",
                    borderRadius: 4,
                  }}
                >
                  {selected.tag_name}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  marginTop: 4,
                }}
              >
                {selected.author && (
                  <span style={{ fontSize: 13, color: "#94a3b8" }}>
                    {selected.author.login}
                  </span>
                )}
                <span style={{ fontSize: 13, color: "#64748b" }}>
                  {formatDate(selected.published_at)}
                </span>
              </div>
            </div>
          </div>

          {/* Changelog body */}
          {selected.body && (
            <div
              style={{
                marginTop: 16,
                padding: 16,
                backgroundColor: "#0a0c0f",
                borderRadius: 8,
                border: "1px solid rgba(255,255,255,0.05)",
                fontSize: 14,
                lineHeight: 1.7,
                color: "#cbd5e1",
                whiteSpace: "pre-wrap",
                fontFamily: "var(--font-mono), monospace",
                maxHeight: 400,
                overflowY: "auto",
              }}
            >
              {selected.body}
            </div>
          )}

          {/* Actions */}
          <div
            style={{
              display: "flex",
              gap: 12,
              marginTop: 16,
              flexWrap: "wrap",
            }}
          >
            <a
              href={selected.html_url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontSize: 13,
                color: "#4ade80",
                textDecoration: "none",
                padding: "6px 12px",
                borderRadius: 6,
                backgroundColor: "rgba(74,222,128,0.08)",
                border: "1px solid rgba(74,222,128,0.15)",
              }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
              View on GitHub
            </a>

            {(() => {
              const idx = sorted.findIndex((r) => r.id === selected.id);
              if (idx > 0) {
                const prev = sorted[idx - 1];
                return (
                  <a
                    href={`/repo/${owner}/${repoName}/compare?base=${encodeURIComponent(prev.tag_name)}&head=${encodeURIComponent(selected.tag_name)}`}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: 13,
                      color: "#94a3b8",
                      textDecoration: "none",
                      padding: "6px 12px",
                      borderRadius: 6,
                      backgroundColor: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.07)",
                    }}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <line x1="18" y1="20" x2="18" y2="10" />
                      <line x1="14" y1="15" x2="22" y2="15" />
                      <line x1="6" y1="4" x2="6" y2="14" />
                      <line x1="2" y1="9" x2="10" y2="9" />
                    </svg>
                    Compare with {prev.tag_name}
                  </a>
                );
              }
              return null;
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
