"use client";

import { createContext, useContext } from "react";

interface HiddenJobsContextType {
  hiddenJobIds: string[];
  hideJob: (jobId: string) => void;
  unhideJob: (jobId: string) => void;
}

export const HiddenJobsContext = createContext<
  HiddenJobsContextType | undefined
>(undefined);

export function useHiddenJobs() {
  const context = useContext(HiddenJobsContext);

  if (!context) {
    throw new Error("useHiddenJobs must be used within HiddenJobsProvider");
  }

  return context;
}
