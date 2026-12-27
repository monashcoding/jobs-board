"use client";

import { ActionIcon, Menu } from "@mantine/core";
import { IconBan, IconDots, IconEyeOff } from "@tabler/icons-react";
import { useBlockedCompanies } from "@/context/blocked-companies/blocked-companies-context";
import { useHiddenJobs } from "@/context/hidden-jobs/hidden-jobs-context";
import type { Job } from "@/types/job";

export default function JobCardMenu({ job }: { job: Job }) {
  const { blockCompany } = useBlockedCompanies();
  const { hideJob } = useHiddenJobs();
  const company = job.company.name;

  // The dropdown renders in a portal, but React still bubbles its clicks up
  // the component tree to the card, which would select the job.
  return (
    <div onClick={(event) => event.stopPropagation()}>
      <Menu
        position="bottom-end"
        offset={6}
        transitionProps={{ transition: "pop-top-right", duration: 150 }}
        classNames={{ dropdown: "mploy-popover", item: "mploy-popover-item" }}
      >
        <Menu.Target>
          <ActionIcon
            variant="subtle"
            color="gray"
            size="sm"
            radius="xl"
            aria-label={`More actions for ${job.title} at ${company}`}
          >
            <IconDots size={16} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item
            leftSection={<IconEyeOff size={14} />}
            onClick={() => hideJob(job.id)}
          >
            Hide this job
          </Menu.Item>
          {company.trim() && (
            <Menu.Item
              leftSection={<IconBan size={14} />}
              onClick={() => blockCompany(company)}
            >
              Block {company}
            </Menu.Item>
          )}
        </Menu.Dropdown>
      </Menu>
    </div>
  );
}
