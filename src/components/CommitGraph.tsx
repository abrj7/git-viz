"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import * as d3 from "d3";

const AUTHOR_COLORS = [
  "#4ade80",
  "#60a5fa",
  "#f472b6",
  "#facc15",
  "#a78bfa",
  "#fb923c",
  "#2dd4bf",
  "#e879f9",
  "#34d399",
  "#f87171",
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

function getAuthorColor(login: string): string {
  return AUTHOR_COLORS[hashString(login) % AUTHOR_COLORS.length];
}

function relativeTime(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMs = now - then;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);
  const diffWeek = Math.floor(diffDay / 7);
  const diffMonth = Math.floor(diffDay / 30);
  const diffYear = Math.floor(diffDay / 365);

  if (diffSec < 60) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  if (diffWeek < 5) return `${diffWeek}w ago`;
  if (diffMonth < 12) return `${diffMonth}mo ago`;
  return `${diffYear}y ago`;
}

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

interface CommitGraphProps {
  commits: Commit[];
  onSelectCommit: (sha: string) => void;
  selectedSha?: string;
}

interface LaneAssignment {
  lane: number;
  commit: Commit;
  y: number;
}

function computeLaneAssignments(commits: Commit[]): LaneAssignment[] {
  if (commits.length === 0) return [];

  const shaToIndex = new Map<string, number>();
  commits.forEach((c, i) => shaToIndex.set(c.sha, i));

  // Track which lanes are occupied and by which branch (identified by the
  // sha that "owns" the lane going forward to its parent).
  // activeLanes maps: lane number -> sha of the commit that is expected next on that lane
  const activeLanes = new Map<number, string>();
  const assignments: LaneAssignment[] = [];

  const NODE_SPACING_Y = 60;

  for (let i = 0; i < commits.length; i++) {
    const commit = commits[i];
    const y = i * NODE_SPACING_Y;

    // Find which lane this commit is expected on
    let assignedLane: number | null = null;
    for (const [lane, expectedSha] of activeLanes.entries()) {
      if (expectedSha === commit.sha) {
        assignedLane = lane;
        break;
      }
    }

    if (assignedLane === null) {
      // This commit isn't expected on any lane; allocate a new one
      // Find the first free lane
      let lane = 0;
      while (activeLanes.has(lane)) {
        lane++;
      }
      assignedLane = lane;
    }

    // Clear any other lanes that expected this sha (merge convergence)
    for (const [lane, expectedSha] of activeLanes.entries()) {
      if (expectedSha === commit.sha && lane !== assignedLane) {
        activeLanes.delete(lane);
      }
    }

    // Now assign the parents to lanes
    const parents = commit.parents;
    if (parents.length === 0) {
      // Root commit; free this lane
      activeLanes.delete(assignedLane);
    } else if (parents.length === 1) {
      // Linear: continue on the same lane
      activeLanes.set(assignedLane, parents[0].sha);
    } else {
      // Merge commit: first parent continues on the same lane,
      // additional parents get new lanes
      activeLanes.set(assignedLane, parents[0].sha);
      for (let p = 1; p < parents.length; p++) {
        const parentSha = parents[p].sha;
        // Check if this parent is already expected on some lane
        let alreadyTracked = false;
        for (const [, expectedSha] of activeLanes.entries()) {
          if (expectedSha === parentSha) {
            alreadyTracked = true;
            break;
          }
        }
        if (!alreadyTracked) {
          let newLane = 0;
          while (activeLanes.has(newLane)) {
            newLane++;
          }
          activeLanes.set(newLane, parentSha);
        }
      }
    }

    assignments.push({ lane: assignedLane, commit, y });
  }

  return assignments;
}

export default function CommitGraph({
  commits,
  onSelectCommit,
  selectedSha,
}: CommitGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    sha: string;
    message: string;
  } | null>(null);

  const renderGraph = useCallback(() => {
    if (!svgRef.current || !containerRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    if (commits.length === 0) return;

    const assignments = computeLaneAssignments(commits);
    const shaToAssignment = new Map<string, LaneAssignment>();
    assignments.forEach((a) => shaToAssignment.set(a.commit.sha, a));

    const maxLane = Math.max(...assignments.map((a) => a.lane), 0);

    const NODE_RADIUS = 12;
    const NODE_SPACING_Y = 60;
    const LANE_WIDTH = 30;
    const GRAPH_LEFT = 160;
    const GRAPH_RIGHT_PADDING = 180;
    const PADDING_TOP = 40;
    const PADDING_BOTTOM = 40;

    const graphWidth =
      GRAPH_LEFT + (maxLane + 1) * LANE_WIDTH + GRAPH_RIGHT_PADDING + 160;
    const graphHeight =
      PADDING_TOP + commits.length * NODE_SPACING_Y + PADDING_BOTTOM;

    const containerWidth = containerRef.current.clientWidth;

    svg
      .attr("width", Math.max(graphWidth, containerWidth))
      .attr("height", graphHeight);

    const g = svg.append("g");

    // Set up zoom
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 3])
      .on("zoom", (event) => {
        g.attr("transform", event.transform);
      });

    svg.call(zoom);

    // Helper to get x position for a lane
    const laneX = (lane: number) => GRAPH_LEFT + lane * LANE_WIDTH;

    // Draw connection lines first (behind nodes)
    const linesGroup = g.append("g").attr("class", "connections");

    for (const assignment of assignments) {
      const commit = assignment.commit;
      const x1 = laneX(assignment.lane);
      const y1 = assignment.y + PADDING_TOP;

      for (const parent of commit.parents) {
        const parentAssignment = shaToAssignment.get(parent.sha);
        if (!parentAssignment) continue;

        const x2 = laneX(parentAssignment.lane);
        const y2 = parentAssignment.y + PADDING_TOP;

        if (x1 === x2) {
          // Straight line
          linesGroup
            .append("line")
            .attr("x1", x1)
            .attr("y1", y1)
            .attr("x2", x2)
            .attr("y2", y2)
            .attr("stroke", "rgba(255, 255, 255, 0.3)")
            .attr("stroke-width", 2);
        } else {
          // Bezier curve for branching/merging
          const midY = (y1 + y2) / 2;
          linesGroup
            .append("path")
            .attr(
              "d",
              `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`
            )
            .attr("fill", "none")
            .attr("stroke", "rgba(255, 255, 255, 0.3)")
            .attr("stroke-width", 2);
        }
      }
    }

    // Draw author labels on the left
    const labelsGroup = g.append("g").attr("class", "labels");

    for (const assignment of assignments) {
      const commit = assignment.commit;
      const y = assignment.y + PADDING_TOP;

      labelsGroup
        .append("text")
        .attr("x", 12)
        .attr("y", y)
        .attr("dy", "0.35em")
        .attr("fill", getAuthorColor(commit.author.login))
        .attr("font-size", "11px")
        .attr("font-family", "var(--font-mono), monospace")
        .attr("opacity", 0.9)
        .text(
          commit.author.login.length > 14
            ? commit.author.login.slice(0, 14) + "..."
            : commit.author.login
        );
    }

    // Draw timestamp labels on the right
    const timestampX = GRAPH_LEFT + (maxLane + 1) * LANE_WIDTH + 30;

    for (const assignment of assignments) {
      const commit = assignment.commit;
      const y = assignment.y + PADDING_TOP;

      // Short message
      labelsGroup
        .append("text")
        .attr("x", timestampX)
        .attr("y", y - 8)
        .attr("dy", "0.35em")
        .attr("fill", "rgba(226, 232, 240, 0.8)")
        .attr("font-size", "11px")
        .attr("font-family", "var(--font-mono), monospace")
        .text(
          commit.message.split("\n")[0].length > 50
            ? commit.message.split("\n")[0].slice(0, 50) + "..."
            : commit.message.split("\n")[0]
        );

      // Timestamp
      labelsGroup
        .append("text")
        .attr("x", timestampX)
        .attr("y", y + 8)
        .attr("dy", "0.35em")
        .attr("fill", "rgba(100, 116, 139, 0.8)")
        .attr("font-size", "10px")
        .attr("font-family", "var(--font-mono), monospace")
        .text(relativeTime(commit.date));
    }

    // Draw commit nodes
    const nodesGroup = g.append("g").attr("class", "nodes");

    for (const assignment of assignments) {
      const commit = assignment.commit;
      const cx = laneX(assignment.lane);
      const cy = assignment.y + PADDING_TOP;
      const color = getAuthorColor(commit.author.login);
      const isSelected = commit.sha === selectedSha;

      const nodeGroup = nodesGroup
        .append("g")
        .attr("class", "commit-node")
        .attr("cursor", "pointer");

      // Selected glow ring
      if (isSelected) {
        nodeGroup
          .append("circle")
          .attr("cx", cx)
          .attr("cy", cy)
          .attr("r", NODE_RADIUS + 5)
          .attr("fill", "none")
          .attr("stroke", "#4ade80")
          .attr("stroke-width", 2.5)
          .attr("opacity", 0.7)
          .attr("filter", "url(#glow)");
      }

      // Main circle
      nodeGroup
        .append("circle")
        .attr("cx", cx)
        .attr("cy", cy)
        .attr("r", NODE_RADIUS)
        .attr("fill", color)
        .attr("stroke", isSelected ? "#4ade80" : "rgba(0, 0, 0, 0.3)")
        .attr("stroke-width", isSelected ? 2 : 1.5);

      // Hover and click area (invisible, larger)
      nodeGroup
        .append("circle")
        .attr("cx", cx)
        .attr("cy", cy)
        .attr("r", NODE_RADIUS + 8)
        .attr("fill", "transparent")
        .attr("cursor", "pointer")
        .on("mouseenter", (event: MouseEvent) => {
          setTooltip({
            x: event.clientX,
            y: event.clientY,
            sha: commit.sha.slice(0, 7),
            message: commit.message.split("\n")[0],
          });
          // Grow the main circle on hover
          nodeGroup
            .select<SVGCircleElement>("circle:nth-child(" + (isSelected ? "2" : "1") + ")")
            .transition()
            .duration(150)
            .attr("r", NODE_RADIUS + 2);
        })
        .on("mousemove", (event: MouseEvent) => {
          setTooltip({
            x: event.clientX,
            y: event.clientY,
            sha: commit.sha.slice(0, 7),
            message: commit.message.split("\n")[0],
          });
        })
        .on("mouseleave", () => {
          setTooltip(null);
          nodeGroup
            .select<SVGCircleElement>("circle:nth-child(" + (isSelected ? "2" : "1") + ")")
            .transition()
            .duration(150)
            .attr("r", NODE_RADIUS);
        })
        .on("click", () => {
          onSelectCommit(commit.sha);
        });
    }

    // Add glow filter definition
    const defs = svg.append("defs");
    const filter = defs
      .append("filter")
      .attr("id", "glow")
      .attr("x", "-50%")
      .attr("y", "-50%")
      .attr("width", "200%")
      .attr("height", "200%");

    filter
      .append("feGaussianBlur")
      .attr("stdDeviation", "3")
      .attr("result", "coloredBlur");

    const feMerge = filter.append("feMerge");
    feMerge.append("feMergeNode").attr("in", "coloredBlur");
    feMerge.append("feMergeNode").attr("in", "SourceGraphic");
  }, [commits, selectedSha, onSelectCommit]);

  useEffect(() => {
    renderGraph();
  }, [renderGraph]);

  // Re-render on window resize
  useEffect(() => {
    const handleResize = () => renderGraph();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [renderGraph]);

  if (commits.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted">
        <div className="text-center">
          <svg
            className="mx-auto mb-3 w-12 h-12 opacity-40"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M12 6v6m0 0v6m0-6h6m-6 0H6"
            />
          </svg>
          <p className="text-sm">No commits found</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-auto">
      <svg
        ref={svgRef}
        className="block"
        style={{ minWidth: "100%", minHeight: "100%" }}
      />
      {tooltip && (
        <div
          className="fixed z-50 pointer-events-none px-3 py-2 rounded-lg border border-border shadow-lg"
          style={{
            left: tooltip.x + 12,
            top: tooltip.y - 10,
            background: "rgba(17, 19, 24, 0.95)",
            backdropFilter: "blur(8px)",
            maxWidth: 400,
          }}
        >
          <span
            className="font-mono text-accent text-xs"
            style={{ fontFamily: "var(--font-mono), monospace" }}
          >
            {tooltip.sha}
          </span>
          <span className="text-muted text-xs mx-1.5">&middot;</span>
          <span className="text-foreground text-xs">
            {tooltip.message.length > 72
              ? tooltip.message.slice(0, 72) + "..."
              : tooltip.message}
          </span>
        </div>
      )}
    </div>
  );
}
