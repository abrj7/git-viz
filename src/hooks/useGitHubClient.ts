"use client";
import { useSession } from "next-auth/react";
import { Octokit } from "octokit";
import { useMemo } from "react";

export function useGitHubClient() {
  const { data: session } = useSession();
  const client = useMemo(() => {
    if (!(session as any)?.accessToken) return null;
    return new Octokit({ auth: (session as any).accessToken });
  }, [(session as any)?.accessToken]);
  return client;
}
