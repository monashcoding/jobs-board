"use client";

import { useState } from "react";
import { Box, Button, Modal, Skeleton, Text } from "@mantine/core";
import { IconEyeOff } from "@tabler/icons-react";
import { useHiddenJobs } from "@/context/hidden-jobs/hidden-jobs-context";
import { getHiddenJobs } from "@/actions/hidden-jobs";
import CompanyLogo from "@/components/jobs/company-logo";
import type { Job } from "@/types/job";

export default function HiddenJobsModal() {
  const { hiddenJobIds, unhideJob } = useHiddenJobs();
  const [opened, setOpened] = useState(false);
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  // Unhiding the last job unmounts the list but not this component, so the
  // open state is reset here or the list would reopen on the next hide.
  if (hiddenJobIds.length === 0) {
    if (opened) setOpened(false);

    return null;
  }

  const open = () => {
    setOpened(true);
    setJobs(null);
    setLoadFailed(false);
    getHiddenJobs()
      .then(setJobs)
      .catch(() => setLoadFailed(true));
  };

  const visibleJobs = jobs?.filter((job) => hiddenJobIds.includes(job.id));

  return (
    <>
      <Button
        onClick={open}
        leftSection={<IconEyeOff size={16} />}
        variant="light"
        size="sm"
        radius="lg"
        mr="xs"
      >
        Hidden ({hiddenJobIds.length})
      </Button>

      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        size="lg"
        title={<span className="font-bold">Hidden jobs</span>}
        radius="lg"
        padding="md"
      >
        {loadFailed ? (
          <Text size="sm" c="dimmed">
            {"Couldn't load your hidden jobs. Try again."}
          </Text>
        ) : !visibleJobs ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} height={64} radius="lg" />
            ))}
          </div>
        ) : visibleJobs.length === 0 ? (
          <Text size="sm" c="dimmed">
            Hidden jobs that have since expired no longer appear here.
          </Text>
        ) : (
          <div className="flex flex-col gap-2">
            {visibleJobs.map((job) => (
              <Box
                key={job.id}
                bg="secondary"
                className="flex items-center gap-3 rounded-xl p-3"
              >
                <CompanyLogo
                  name={job.company.name}
                  applicationUrl={job.application_url}
                  logo={job.company.logo}
                  className="h-10 w-10"
                />
                <div className="min-w-0 flex-1">
                  <Text size="sm" fw={600} lineClamp={1}>
                    {job.title}
                  </Text>
                  <Text size="xs" c="dimmed" lineClamp={1}>
                    {job.company.name}
                  </Text>
                </div>
                <Button
                  variant="light"
                  size="compact-sm"
                  radius="lg"
                  onClick={() => unhideJob(job.id)}
                >
                  Unhide
                </Button>
              </Box>
            ))}
          </div>
        )}
      </Modal>
    </>
  );
}
