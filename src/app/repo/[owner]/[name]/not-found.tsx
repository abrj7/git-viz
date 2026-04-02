import Link from "next/link";

export default function RepoNotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6">
      {/* 404 icon */}
      <div
        className="flex items-center justify-center rounded-full"
        style={{
          width: 72,
          height: 72,
          backgroundColor: "rgba(255,255,255,0.04)",
          border: "1px solid rgba(255,255,255,0.07)",
        }}
      >
        <svg
          width="36"
          height="36"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#64748b"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
        </svg>
      </div>

      <div className="text-center">
        <h1
          className="text-2xl font-bold"
          style={{ color: "#e2e8f0" }}
        >
          Repository not found
        </h1>
        <p
          className="mt-2 text-sm"
          style={{ color: "#64748b" }}
        >
          The repository you are looking for does not exist or may have been
          removed.
        </p>
      </div>

      <Link
        href="/repos"
        className="rounded-md px-5 py-2.5 text-sm font-medium no-underline transition-colors"
        style={{
          backgroundColor: "rgba(74,222,128,0.12)",
          color: "#4ade80",
          border: "1px solid rgba(74,222,128,0.2)",
        }}
      >
        Back to repositories
      </Link>
    </div>
  );
}
