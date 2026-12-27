import { cookies } from "next/headers";
import { z } from "zod";

export const BLOCKED_COMPANIES_COOKIE = "mploy_blocked_companies";

// Browsers cap a cookie at about 4 KB, including its name and attributes.
const MAX_COOKIE_VALUE_BYTES = 3500;

// Not trimmed: the query matches company.name exactly as it's stored.
export const companyNameSchema = z
  .string()
  .max(200)
  .refine((name) => name.trim().length > 0);

const blockedCompaniesSchema = z.array(companyNameSchema);

export function parseBlockedCompanies(raw: string | undefined): string[] {
  if (!raw) return [];

  try {
    const result = blockedCompaniesSchema.safeParse(JSON.parse(raw));

    return result.success ? [...new Set(result.data)] : [];
  } catch {
    return [];
  }
}

// Drops the oldest blocks first so the newest one always fits.
export function serializeBlockedCompanies(companies: string[]): string {
  let kept = [...new Set(companies)];
  let value = JSON.stringify(kept);

  while (
    kept.length > 0 &&
    encodeURIComponent(value).length > MAX_COOKIE_VALUE_BYTES
  ) {
    kept = kept.slice(1);
    value = JSON.stringify(kept);
  }

  return value;
}

export async function getBlockedCompanies(): Promise<string[]> {
  const cookieStore = await cookies();

  return parseBlockedCompanies(
    cookieStore.get(BLOCKED_COMPANIES_COOKIE)?.value,
  );
}
