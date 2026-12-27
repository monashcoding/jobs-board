"use server";

import { cookies } from "next/headers";
import { env } from "@/lib/env";
import {
  BLOCKED_COMPANIES_COOKIE,
  companyNameSchema,
  getBlockedCompanies,
  serializeBlockedCompanies,
} from "@/lib/blocked-companies";

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

async function saveBlockedCompanies(companies: string[]) {
  const cookieStore = await cookies();

  cookieStore.set(
    BLOCKED_COMPANIES_COOKIE,
    serializeBlockedCompanies(companies),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: env.NODE_ENV === "production",
      path: "/",
      maxAge: ONE_YEAR_IN_SECONDS,
    },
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
