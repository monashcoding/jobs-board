"use client";

import { type ReactNode, useTransition } from "react";
import { HiddenJobsContext } from "./hidden-jobs-context";
import {
  hideJob as hideJobAction,
  unhideJob as unhideJobAction,
} from "@/actions/hidden-jobs";
import { showUndoToast } from "@/components/ui/undo-toast";

export function HiddenJobsProvider({
  hiddenJobIds,
  children,
}: {
  hiddenJobIds: string[];
  children: ReactNode;
}) {
  const [, startTransition] = useTransition();

  const unhideJob = (jobId: string) => {
    startTransition(() => unhideJobAction(jobId));
  };

  const hideJob = (jobId: string) => {
    startTransition(() => hideJobAction(jobId));

    showUndoToast({
      id: `hidden-job-${jobId}`,
      message: "Job hidden",
      onUndo: () => unhideJob(jobId),
    });
  };

  return (
    <HiddenJobsContext.Provider value={{ hiddenJobIds, hideJob, unhideJob }}>
      {children}
    </HiddenJobsContext.Provider>
  );
}
