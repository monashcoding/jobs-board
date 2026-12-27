"use client";

import type { ReactNode } from "react";
import { notifications } from "@mantine/notifications";
import { HiddenJobsContext } from "./hidden-jobs-context";
import {
  hideJob as hideJobAction,
  unhideJob as unhideJobAction,
} from "@/actions/hidden-jobs";
import { showUndoToast } from "@/components/ui/undo-toast";
import { usePreferenceAction } from "@/lib/preference-action";

export function HiddenJobsProvider({
  hiddenJobIds,
  children,
}: {
  hiddenJobIds: string[];
  children: ReactNode;
}) {
  const runAction = usePreferenceAction();

  const unhideJob = (jobId: string) => {
    runAction(
      () => unhideJobAction(jobId),
      "Couldn't unhide that job. Try again.",
    );
  };

  const hideJob = (jobId: string) => {
    const toastId = showUndoToast({
      message: "Job hidden",
      onUndo: () => unhideJob(jobId),
    });

    runAction(
      () => hideJobAction(jobId),
      "Couldn't hide that job. Try again.",
      () => notifications.hide(toastId),
    );
  };

  return (
    <HiddenJobsContext.Provider value={{ hiddenJobIds, hideJob, unhideJob }}>
      {children}
    </HiddenJobsContext.Provider>
  );
}
