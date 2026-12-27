"use server";

import { cookies } from "next/headers";
import {
  BLOCKED_COMPANIES_COOKIE,
  companyNameSchema,
  getBlockedCompanies,
  serializeBlockedCompanies,
} from "@/lib/blocked-companies";
import { preferenceCookieOptions } from "@/lib/preference-cookie";

async function saveBlockedCompanies(companies: string[]) {
  const cookieStore = await cookies();

  cookieStore.set(
    BLOCKED_COMPANIES_COOKIE,
    serializeBlockedCompanies(companies),
    preferenceCookieOptions,
  );
}

export async function blockCompany(company: string) {
  const name = companyNameSchema.parse(company);
  const current = await getBlockedCompanies();

  await saveBlockedCompanies([...current.filter((c) => c !== name), name]);
}

export async function unblockCompany(company: string) {
  const name = companyNameSchema.parse(company);
  const current = await getBlockedCompanies();

  await saveBlockedCompanies(current.filter((c) => c !== name));
}
