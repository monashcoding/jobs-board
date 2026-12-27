"use client";

import { type ReactNode, useTransition } from "react";
import { Button, Group, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { BlockedCompaniesContext } from "./blocked-companies-context";
import {
  blockCompany as blockCompanyAction,
  unblockCompany as unblockCompanyAction,
} from "@/actions/blocked-companies";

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

    const id = `blocked-company-${company}`;

    notifications.show({
      id,
      className: "mploy-popover mploy-toast",
      autoClose: 6000,
      message: (
        <Group justify="space-between" wrap="nowrap">
          <Text size="sm">Blocked {company}</Text>
          <Button
            size="compact-xs"
            variant="subtle"
            color="accent"
            onClick={() => {
              notifications.hide(id);
              unblockCompany(company);
            }}
          >
            Undo
          </Button>
        </Group>
      ),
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
