"use client";

import { usePathname } from "next/navigation";
import { useFilterContext } from "@/context/filter/filter-context";
import type { JobType } from "@/types/job";

// The two job boards the nav offers, matching the buttons on the home page.
export const JOB_TYPE_NAV_ITEMS: { type: JobType; label: string }[] = [
  { type: "INTERN", label: "Internships" },
  { type: "GRADUATE", label: "Graduate Jobs" },
];

/**
 * Navigation to the jobs page filtered to one job type. Other filters (search,
 * location, ...) are kept, so switching between internships and graduate jobs
 * does not throw away the rest of the search.
 */
export function useJobTypeNav() {
  const pathname = usePathname();
  const { filters, updateFilters } = useFilterContext();
  const jobTypes = filters.filters.jobTypes;

  const goToJobType = (type: JobType) => {
    updateFilters({
      filters: { ...filters.filters, jobTypes: [type], page: 1 },
    });
  };

  const isActive = (type: JobType) =>
    pathname === "/jobs" && jobTypes.length === 1 && jobTypes[0] === type;

  return { goToJobType, isActive };
}
