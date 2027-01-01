import { getDb } from "@/lib/db";
import {
  repositories,
  trendingSnapshots,
  starHistory,
} from "@/lib/db/schema";
import { scrapeGitHubTrending } from "./github-trending";
import { fetchFromSearchAPI } from "./github-search-api";
import { inArray, sql } from "drizzle-orm";
import type { TrendingRepo } from "@/types";

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export async function collectTrending(
  period: "daily" | "weekly" | "monthly"
): Promise<{ count: number; source: string }> {
  const db = getDb();
  let repos: TrendingRepo[];
  let source = "scrape";

  try {
    repos = await scrapeGitHubTrending(period);
  } catch (error) {
    console.warn(
      `Scraping failed for ${period}, falling back to Search API:`,
      error
    );
    repos = await fetchFromSearchAPI(period);
    source = "api";
  }

  if (repos.length === 0) {
    return { count: 0, source };
  }

  const today = new Date().toISOString().split("T")[0];
  const now = new Date().toISOString();

  // Multi-row upserts: D1 limits both the queries per Worker run and the bound
  // parameters per query.
  for (const rows of chunk(repos, 10)) {
    await db
      .insert(repositories)
      .values(
        rows.map((repo) => ({
          fullName: repo.fullName,
          owner: repo.owner,
          name: repo.name,
          description: repo.description,
          language: repo.language,
          stars: repo.stars,
          forks: repo.forks,
          updatedAt: now,
        }))
      )
      .onConflictDoUpdate({
        target: repositories.fullName,
        set: {
          description: sql`excluded.description`,
          language: sql`excluded.language`,
          stars: sql`excluded.stars`,
          forks: sql`excluded.forks`,
          updatedAt: now,
        },
      });

    const idRows = await db
      .select({ id: repositories.id, fullName: repositories.fullName })
      .from(repositories)
      .where(
        inArray(
          repositories.fullName,
          rows.map((repo) => repo.fullName)
        )
      );
    const ids = new Map(idRows.map((r) => [r.fullName, r.id]));

    await db
      .insert(trendingSnapshots)
      .values(
        rows.map((repo) => ({
          repoId: ids.get(repo.fullName)!,
          date: today,
          period,
          rank: repo.rank,
          starsToday: repo.starsToday,
          source,
          collectedAt: now,
        }))
      )
      .onConflictDoUpdate({
        target: [
          trendingSnapshots.repoId,
          trendingSnapshots.date,
          trendingSnapshots.period,
        ],
        set: {
          rank: sql`excluded.rank`,
          starsToday: sql`excluded.stars_today`,
          source,
          collectedAt: now,
        },
      });

    await db
      .insert(starHistory)
      .values(
        rows.map((repo) => ({
          repoId: ids.get(repo.fullName)!,
          date: today,
          stars: repo.stars,
        }))
      )
      .onConflictDoUpdate({
        target: [starHistory.repoId, starHistory.date],
        set: { stars: sql`excluded.stars` },
      });
  }

  return { count: repos.length, source };
}
