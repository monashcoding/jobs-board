"use client";

import { useTransition } from "react";
import { showErrorToast } from "@/components/ui/undo-toast";

// A rejected action inside a transition is thrown to the page's error
// boundary, so failures are caught here and shown as a toast instead.
export function usePreferenceAction() {
  const [, startTransition] = useTransition();

  return (
    action: () => Promise<void>,
    failureMessage: string,
    onFailure?: () => void,
  ) => {
    startTransition(async () => {
      try {
        await action();
      } catch {
        onFailure?.();
        showErrorToast(failureMessage);
      }
    });
  };
}
