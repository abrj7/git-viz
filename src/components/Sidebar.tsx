"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface SidebarProps {
  owner: string;
  name: string;
}

const navItems = [
  {
    label: "Overview",
    segment: "",
    icon: (
      // Grid icon
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="3" width="7" height="7" />
        <rect x="14" y="3" width="7" height="7" />
        <rect x="3" y="14" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" />
      </svg>
    ),
  },
  {
    label: "Commits",
    segment: "/commits",
    icon: (
      // Git commit icon
      <svg
        width="18"
        height="18"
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
    ),
  },
  {
    label: "Branches",
    segment: "/branches",
    icon: (
      // Git branch icon
      <svg
        width="18"
        height="18"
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
    ),
  },
  {
    label: "Contributors",
    segment: "/contributors",
    icon: (
      // People icon
      <svg
        width="18"
        height="18"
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
    ),
  },
  {
    label: "Compare",
    segment: "/compare",
    icon: (
      // Diff / compare icon
      <svg
        width="18"
        height="18"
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
    ),
  },
  {
    label: "Releases",
    segment: "/releases",
    icon: (
      // Tag icon
      <svg
        width="18"
        height="18"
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
    ),
  },
];

export default function Sidebar({ owner, name }: SidebarProps) {
  const pathname = usePathname();
  const basePath = `/repo/${owner}/${name}`;

  return (
    <aside
      className="fixed left-0 top-0 flex h-screen flex-col"
      style={{
        width: 240,
        backgroundColor: "#0a0c0f",
        borderRight: "1px solid rgba(255,255,255,0.07)",
        zIndex: 40,
      }}
    >
      {/* Logo */}
      <Link
        href="/repos"
        className="flex items-center gap-2 px-5 py-5 no-underline transition-opacity hover:opacity-80"
      >
        {/* Tree icon */}
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#4ade80"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 22v-7" />
          <path d="M12 15C7 15 4 11.5 4 8c2 0 3.5.5 4.5 1.5C9 7 10 5 12 3c2 2 3 4 3.5 6.5C16.5 8.5 18 8 20 8c0 3.5-3 7-8 7z" />
        </svg>
        <span
          className="text-lg font-bold tracking-tight"
          style={{
            color: "#e2e8f0",
            fontFamily: "'Syne', sans-serif",
          }}
        >
          Arbor
        </span>
      </Link>

      {/* Navigation */}
      <nav className="mt-2 flex flex-1 flex-col gap-1 px-3">
        {navItems.map((item) => {
          const href = `${basePath}${item.segment}`;
          const isActive =
            item.segment === ""
              ? pathname === basePath || pathname === `${basePath}/`
              : pathname.startsWith(href);

          return (
            <Link
              key={item.segment}
              href={href}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm no-underline transition-colors"
              style={{
                color: isActive ? "#e2e8f0" : "#94a3b8",
                backgroundColor: isActive
                  ? "rgba(74,222,128,0.08)"
                  : "transparent",
                borderLeft: isActive
                  ? "3px solid #4ade80"
                  : "3px solid transparent",
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  (e.currentTarget as HTMLAnchorElement).style.color =
                    "#cbd5e1";
                  (
                    e.currentTarget as HTMLAnchorElement
                  ).style.backgroundColor = "rgba(255,255,255,0.04)";
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  (e.currentTarget as HTMLAnchorElement).style.color =
                    "#94a3b8";
                  (
                    e.currentTarget as HTMLAnchorElement
                  ).style.backgroundColor = "transparent";
                }
              }}
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Repo info at bottom */}
      <div
        className="px-5 py-4"
        style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}
      >
        <p
          className="truncate text-xs font-medium"
          style={{ color: "#94a3b8" }}
        >
          {owner}
        </p>
        <p
          className="truncate text-sm font-semibold"
          style={{ color: "#cbd5e1" }}
        >
          {name}
        </p>
      </div>
    </aside>
  );
}
