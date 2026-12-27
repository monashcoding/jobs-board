"use client";

import type { ReactNode } from "react";
import { notifications } from "@mantine/notifications";
import { BlockedCompaniesContext } from "./blocked-companies-context";
import {
  blockCompany as blockCompanyAction,
  unblockCompany as unblockCompanyAction,
} from "@/actions/blocked-companies";
import { showUndoToast } from "@/components/ui/undo-toast";
import { usePreferenceAction } from "@/lib/preference-action";

export function BlockedCompaniesProvider({
  blockedCompanies,
  children,
}: {
  blockedCompanies: string[];
  children: ReactNode;
}) {
  const runAction = usePreferenceAction();

  const unblockCompany = (company: string) => {
    runAction(
      () => unblockCompanyAction(company),
      `Couldn't unblock ${company}. Try again.`,
    );
  };

  const blockCompany = (company: string) => {
    const toastId = showUndoToast({
      message: `Blocked ${company}`,
      onUndo: () => unblockCompany(company),
    });

    runAction(
      () => blockCompanyAction(company),
      `Couldn't block ${company}. Try again.`,
      () => notifications.hide(toastId),
    );
  };

  return (
    <BlockedCompaniesContext.Provider
      value={{ blockedCompanies, blockCompany, unblockCompany }}
    >
      {children}
    </BlockedCompaniesContext.Provider>
  );
}
