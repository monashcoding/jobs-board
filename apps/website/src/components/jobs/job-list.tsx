// frontend/src/components/jobs/job-list.tsx
"use client";

import JobCard from "@/components/jobs/job-card";
import { useFilterContext } from "@/context/filter/filter-context";
import type { Job } from "@/types/job";
import { useEffect, useState } from "react";
import { Modal, ScrollArea } from "@mantine/core";
import JobDetails from "@/components/jobs/job-details";
import JobListLoading from "@/components/layout/job-list-loading";
import JobPagination from "@/components/jobs/job-pagination";
import { useMediaQuery } from "@mantine/hooks";
import { useSearchParams } from "next/navigation";
import { trackJobView } from "@/actions/analytics";

interface JobListProps {
  jobs: Job[]; // Regular jobs
  total: number;
}

const PAGE_SIZE = 20;

export default function JobList({ jobs, total }: JobListProps) {
  //export default function JobList({ jobs, sponsoredJobs }: JobListProps) {
  const { selectedJob, setSelectedJob, isLoading, filters, updateFilters } =
    useFilterContext();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const searchParams = useSearchParams();
  const ref = searchParams.get("ref");

  useEffect(() => {
    if (!selectedJob || !jobs.some((job) => job.id === selectedJob.id)) {
      setSelectedJob(jobs[0] ?? null);
    }
  }, [jobs, selectedJob, setSelectedJob]);

  // Blocking or hiding everything on the last page leaves it past the end.
  useEffect(() => {
    const lastPage = Math.max(Math.ceil(total / PAGE_SIZE), 1);

    if (jobs.length === 0 && filters.filters.page > lastPage) {
      updateFilters({ filters: { ...filters.filters, page: lastPage } });
    }
  }, [jobs, total, filters, updateFilters]);

  if (isLoading) return <JobListLoading />;

  return (
    <>
      {/* This is a workaround to ensure mobile job cards are unaffected by the scrollbar. */}
      <ScrollArea
        className={"h-[calc(100svh-140px)] lg:h-[calc(100svh-180px)]"}
        type="auto"
        scrollbarSize={isDesktop ? undefined : 2}
        offsetScrollbars={isDesktop}
        classNames={
          isDesktop
            ? {
                scrollbar: "absolute right-[-2px] lg:right-0",
              }
            : undefined
        }
      >
        <div className="space-y-4 pr-1">
          {jobs.map((job) => (
            <div
              key={job.id}
              onClick={() => {
                setSelectedJob(job);
                trackJobView({ jobId: job.id, ref });

                // Only open modal on mobile
                if (window.innerWidth < 1024) {
                  setIsModalOpen(true);
                }
              }}
              className="cursor-pointer"
            >
              <JobCard
                job={job}
                isSelected={selectedJob?.id === job.id}
                isSponsor={job.highlight}
              />
            </div>
          ))}
        </div>
        <JobPagination />
      </ScrollArea>

      <Modal
        opened={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        size="lg"
        scrollAreaComponent={ScrollArea}
        className="lg:hidden"
        fullScreen
        styles={{
          body: {
            height: "calc(100svh - 100px)",
          },
        }}
      >
        <JobDetails />
      </Modal>
    </>
  );
}
