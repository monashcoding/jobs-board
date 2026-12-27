"use client";

import { type ReactNode, useTransition } from "react";
import { BlockedCompaniesContext } from "./blocked-companies-context";
import {
  blockCompany as blockCompanyAction,
  unblockCompany as unblockCompanyAction,
} from "@/actions/blocked-companies";
import { showUndoToast } from "@/components/ui/undo-toast";

export function BlockedCompaniesProvider({
  blockedCompanies,
  children,
}: {
  blockedCompanies: string[];
  children: ReactNode;
}) {
  const [, startTransition] = useTransition();

  const unblockCompany = (company: string) => {
    startTransition(() => unblockCompanyAction(company));
  };

  const blockCompany = (company: string) => {
    startTransition(() => blockCompanyAction(company));

    showUndoToast({
      id: `blocked-company-${company}`,
      message: `Blocked ${company}`,
      onUndo: () => unblockCompany(company),
    });
  };

  return (
    <BlockedCompaniesContext.Provider
      value={{ blockedCompanies, blockCompany, unblockCompany }}
    >
      {children}
    </BlockedCompaniesContext.Provider>
  );
}
