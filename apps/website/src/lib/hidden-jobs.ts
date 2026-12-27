import { cookies } from "next/headers";
import { z } from "zod";

export const HIDDEN_JOBS_COOKIE = "mploy_hidden_jobs";

// A 24-character ID plus its separator: 140 of them stay well under the
// browser's ~4 KB cookie limit.
const MAX_HIDDEN_JOBS = 140;
const SEPARATOR = ".";

export const jobIdSchema = z.string().regex(/^[a-f\d]{24}$/i);

export function parseHiddenJobIds(raw: string | undefined): string[] {
  if (!raw) return [];

  const ids = raw
    .split(SEPARATOR)
    .filter((id) => jobIdSchema.safeParse(id).success);

  return [...new Set(ids)];
}

// Drops the oldest hides first so the newest one always fits.
export function serializeHiddenJobIds(ids: string[]): string {
  return [...new Set(ids)].slice(-MAX_HIDDEN_JOBS).join(SEPARATOR);
}

export async function getHiddenJobIds(): Promise<string[]> {
  const cookieStore = await cookies();

  return parseHiddenJobIds(cookieStore.get(HIDDEN_JOBS_COOKIE)?.value);
}
