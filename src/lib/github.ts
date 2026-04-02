import { Octokit } from "octokit";

export class RateLimitError extends Error {
  resetAt: number;

  constructor(resetAt: number) {
    super(`GitHub API rate limit exceeded. Resets at ${new Date(resetAt * 1000).toISOString()}`);
    this.name = "RateLimitError";
    this.resetAt = resetAt;
  }
}

function checkRateLimit(headers: Record<string, string | undefined>) {
  const remaining = headers["x-ratelimit-remaining"];
  const reset = headers["x-ratelimit-reset"];
  if (remaining === "0" && reset) {
    throw new RateLimitError(parseInt(reset, 10));
  }
}

export function createGitHubClient(token: string) {
  const octokit = new Octokit({ auth: token });

  return {
    async getUserRepos() {
      const response = await octokit.request("GET /user/repos", {
        sort: "updated",
        per_page: 100,
        type: "all",
      });
      checkRateLimit(response.headers as Record<string, string | undefined>);
      return response.data;
    },

    async getRepo(owner: string, name: string) {
      const response = await octokit.request("GET /repos/{owner}/{repo}", {
        owner,
        repo: name,
      });
      checkRateLimit(response.headers as Record<string, string | undefined>);
      return response.data;
    },

    async getCommits(owner: string, name: string, perPage: number = 100) {
      const response = await octokit.request("GET /repos/{owner}/{repo}/commits", {
        owner,
        repo: name,
        per_page: perPage,
      });
      checkRateLimit(response.headers as Record<string, string | undefined>);
      return response.data;
    },

    async getCommit(owner: string, name: string, sha: string) {
      const response = await octokit.request("GET /repos/{owner}/{repo}/commits/{ref}", {
        owner,
        repo: name,
        ref: sha,
      });
      checkRateLimit(response.headers as Record<string, string | undefined>);
      return response.data;
    },

    async getBranches(owner: string, name: string) {
      const response = await octokit.request("GET /repos/{owner}/{repo}/branches", {
        owner,
        repo: name,
      });
      checkRateLimit(response.headers as Record<string, string | undefined>);
      return response.data;
    },

    async compareBranches(owner: string, name: string, base: string, head: string) {
      const response = await octokit.request("GET /repos/{owner}/{repo}/compare/{basehead}", {
        owner,
        repo: name,
        basehead: `${base}...${head}`,
      });
      checkRateLimit(response.headers as Record<string, string | undefined>);
      return response.data;
    },

    async getContributors(owner: string, name: string) {
      const response = await octokit.request("GET /repos/{owner}/{repo}/contributors", {
        owner,
        repo: name,
      });
      checkRateLimit(response.headers as Record<string, string | undefined>);
      return response.data;
    },

    async getCommitActivity(owner: string, name: string) {
      const response = await octokit.request("GET /repos/{owner}/{repo}/stats/commit_activity", {
        owner,
        repo: name,
      });
      checkRateLimit(response.headers as Record<string, string | undefined>);
      return response.data;
    },

    async getReleases(owner: string, name: string) {
      const response = await octokit.request("GET /repos/{owner}/{repo}/releases", {
        owner,
        repo: name,
      });
      checkRateLimit(response.headers as Record<string, string | undefined>);
      return response.data;
    },

    async getTags(owner: string, name: string) {
      const response = await octokit.request("GET /repos/{owner}/{repo}/tags", {
        owner,
        repo: name,
      });
      checkRateLimit(response.headers as Record<string, string | undefined>);
      return response.data;
    },

    async getPullRequests(owner: string, name: string, state: "open" | "closed" | "all" = "open") {
      const response = await octokit.request("GET /repos/{owner}/{repo}/pulls", {
        owner,
        repo: name,
        state,
      });
      checkRateLimit(response.headers as Record<string, string | undefined>);
      return response.data;
    },
  };
}
