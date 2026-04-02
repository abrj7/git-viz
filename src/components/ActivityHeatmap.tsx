"use client";

import { useMemo, useState } from "react";

interface WeekData {
  total: number;
  week: number;
  days: number[];
}

interface ActivityHeatmapProps {
  data: WeekData[];
}

const DAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];
const MONTH_ABBR = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function getColor(count: number): string {
  if (count === 0) return "#161b22";
  if (count <= 3) return "#0e4429";
  if (count <= 7) return "#006d32";
  if (count <= 12) return "#26a641";
  return "#39d353";
}

function formatDate(date: Date): string {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${days[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()} ${date.getFullYear()}`;
}

export default function ActivityHeatmap({ data }: ActivityHeatmapProps) {
  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    text: string;
  } | null>(null);

  const cellSize = 12;
  const gap = 2;
  const step = cellSize + gap;
  const labelWidth = 32;
  const headerHeight = 20;

  const { cells, monthLabels } = useMemo(() => {
    const cellList: {
      weekIdx: number;
      dayIdx: number;
      count: number;
      date: Date;
    }[] = [];
    const months: { label: string; weekIdx: number }[] = [];
    let lastMonth = -1;

    data.forEach((week, weekIdx) => {
      const weekStart = new Date(week.week * 1000);

      week.days.forEach((count, dayIdx) => {
        const date = new Date(weekStart);
        date.setDate(date.getDate() + dayIdx);
        cellList.push({ weekIdx, dayIdx, count, date });

        if (dayIdx === 0) {
          const month = date.getMonth();
          if (month !== lastMonth) {
            months.push({ label: MONTH_ABBR[month], weekIdx });
            lastMonth = month;
          }
        }
      });
    });

    return { cells: cellList, monthLabels: months };
  }, [data]);

  const totalWidth = labelWidth + data.length * step;
  const totalHeight = headerHeight + 7 * step;

  return (
    <div style={{ overflowX: "auto", paddingBottom: 8 }}>
      <svg
        width={totalWidth}
        height={totalHeight}
        style={{ display: "block" }}
        onMouseLeave={() => setTooltip(null)}
      >
        {/* Month labels */}
        {monthLabels.map((m, i) => (
          <text
            key={`month-${i}`}
            x={labelWidth + m.weekIdx * step}
            y={12}
            fill="#64748b"
            fontSize={10}
            fontFamily="var(--font-mono), monospace"
          >
            {m.label}
          </text>
        ))}

        {/* Day labels */}
        {DAY_LABELS.map((label, i) =>
          label ? (
            <text
              key={`day-${i}`}
              x={0}
              y={headerHeight + i * step + cellSize - 2}
              fill="#64748b"
              fontSize={10}
              fontFamily="var(--font-mono), monospace"
            >
              {label}
            </text>
          ) : null
        )}

        {/* Cells */}
        {cells.map((cell, i) => (
          <rect
            key={i}
            x={labelWidth + cell.weekIdx * step}
            y={headerHeight + cell.dayIdx * step}
            width={cellSize}
            height={cellSize}
            rx={2}
            ry={2}
            fill={getColor(cell.count)}
            style={{ cursor: "pointer" }}
            onMouseEnter={(e) => {
              const svg = e.currentTarget.ownerSVGElement;
              if (!svg) return;
              const rect = svg.getBoundingClientRect();
              setTooltip({
                x:
                  e.currentTarget.getBoundingClientRect().left -
                  rect.left +
                  cellSize / 2,
                y:
                  e.currentTarget.getBoundingClientRect().top -
                  rect.top -
                  8,
                text: `${cell.count} commit${cell.count !== 1 ? "s" : ""} on ${formatDate(cell.date)}`,
              });
            }}
            onMouseLeave={() => setTooltip(null)}
          />
        ))}
      </svg>

      {/* Tooltip */}
      {tooltip && (
        <div
          style={{
            position: "absolute",
            left: tooltip.x,
            top: tooltip.y,
            transform: "translate(-50%, -100%)",
            backgroundColor: "#1a1d24",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 6,
            padding: "6px 10px",
            fontSize: 12,
            color: "#e2e8f0",
            whiteSpace: "nowrap",
            pointerEvents: "none",
            zIndex: 50,
            fontFamily: "var(--font-mono), monospace",
          }}
        >
          {tooltip.text}
        </div>
      )}
    </div>
  );
}
