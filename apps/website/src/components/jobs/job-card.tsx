// frontend/src/components/jobs/details/job-card.tsx
"use client";

import { Box } from "@mantine/core";
import type { Job } from "@/types/job";
import { formatCapString, getTimeAgo } from "@/lib/utils";
import Badge from "@/components/ui/badge";
import DOMPurify from "dompurify";
import CompanyLogo from "@/components/jobs/company-logo";
import JobCardMenu from "@/components/jobs/job-card-menu";

interface JobCardProps {
  job: Job;
  isSelected?: boolean;
  isSponsor?: boolean;
}

const removeImageTags = (content: string): string => {
  return content.replace(/<img[^>]*>/g, "");
};

export default function JobCard({ job, isSelected, isSponsor }: JobCardProps) {
  const washedDescription = job.one_liner ? removeImageTags(job.one_liner) : "";

  return (
    <Box
      bg={isSelected ? "selected" : "secondary"}
      bd="2px solid selected"
      className={`p-4 rounded-xl transition-colors flex flex-col justify-between`}
    >
      {/* Top section - company info */}
      <div className="flex flex-col gap-2">
        <div className={"flex justify-between"}>
          <div className={"flex flex-1 min-w-0"}>
            <CompanyLogo
              name={job.company.name}
              applicationUrl={job.application_url}
              logo={job.company.logo}
              className="mr-2 lg:h-14 lg:w-14 h-10 w-10"
            />
            <div
              className={
                "flex justify-center flex-col flex-1 min-w-0 space-y-0.5"
              }
            >
              <span className="text-sm lg:text-md font-bold line-clamp-2 leading-tight pr-2">
                {job.title}
              </span>
              <span className="text-xs line-clamp-1 leading-tight">
                {job.company.name}
              </span>
            </div>
          </div>
          <div className="flex flex-shrink-0 items-center gap-1 -mt-1 -mr-1">
            <span className="text-xs">{getTimeAgo(job.created_at)}</span>
            <JobCardMenu company={job.company.name} />
          </div>
        </div>
        <div
          dangerouslySetInnerHTML={{
            __html: DOMPurify.sanitize(washedDescription),
          }}
          className="text-xs line-clamp-3 lg:line-clamp-3 mb-2"
        />
      </div>

      {/* Bottom section - badges */}
      <div className="flex gap-2 mt-auto">
        {/* Show a yellow "Sponsored" badge if this is a sponsor card */}
        {isSponsor && <Badge text="Sponsored" color="accent"></Badge>}
        {job.type && <Badge text={formatCapString(job.type)} />}
        {job.working_rights?.[0] && (
          <Badge
            text={
              job.working_rights.includes("INTERNATIONAL")
                ? "International"
                : "Citizen/PR"
            }
          />
        )}
        {!isSponsor && job.industry_field && (
          <Badge text={formatCapString(job.industry_field)} />
        )}
        {job.locations && job.locations.length > 0 && (
          <Badge
            className={"hidden lg:inline"}
            text={`${job.locations
              .slice(0, 2)
              .map((loc) => formatCapString(loc))
              .join(", ")}${job.locations.length > 2 ? ", ..." : ""}`}
          />
        )}
      </div>
    </Box>
  );
}
