"use client";

import { createContext, useContext } from "react";

interface BlockedCompaniesContextType {
  blockedCompanies: string[];
  blockCompany: (company: string) => void;
  unblockCompany: (company: string) => void;
}

export const BlockedCompaniesContext = createContext<
  BlockedCompaniesContextType | undefined
>(undefined);

export function useBlockedCompanies() {
  const context = useContext(BlockedCompaniesContext);

  if (!context) {
    throw new Error(
      "useBlockedCompanies must be used within BlockedCompaniesProvider",
    );
  }

  return context;
}
