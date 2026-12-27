"use server";

import { cookies } from "next/headers";
import {
  HIDDEN_JOBS_COOKIE,
  getHiddenJobIds,
  jobIdSchema,
  serializeHiddenJobIds,
} from "@/lib/hidden-jobs";
import { preferenceCookieOptions } from "@/lib/preference-cookie";
import { getJobsByIds } from "./jobs.fetch";
import type { Job } from "@/types/job";

async function saveHiddenJobIds(ids: string[]) {
  const cookieStore = await cookies();

  cookieStore.set(
    HIDDEN_JOBS_COOKIE,
    serializeHiddenJobIds(ids),
    preferenceCookieOptions,
  );
}

export async function hideJob(jobId: string) {
  const id = jobIdSchema.parse(jobId);
  const current = await getHiddenJobIds();

  await saveHiddenJobIds([...current.filter((c) => c !== id), id]);
}

export async function unhideJob(jobId: string) {
  const id = jobIdSchema.parse(jobId);
  const current = await getHiddenJobIds();

  await saveHiddenJobIds(current.filter((c) => c !== id));
}

export async function getHiddenJobs(): Promise<Job[]> {
  const ids = await getHiddenJobIds();

  return getJobsByIds(ids.toReversed());
}
