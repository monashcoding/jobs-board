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

  // A rejected action inside a transition is thrown to the page's error
  // boundary, so failures are caught here and shown as a toast instead.
  const runAction = (
    action: () => Promise<void>,
    failureMessage: string,
    onFailure?: () => void,
  ) => {
    startTransition(async () => {
      try {
        await action();
      } catch {
        onFailure?.();
        notifications.show({
          color: "red",
          className: "mploy-popover",
          message: failureMessage,
        });
      }
    });
  };

  const unblockCompany = (company: string) => {
    runAction(
      () => unblockCompanyAction(company),
      `Couldn't unblock ${company}. Try again.`,
    );
  };

  const blockCompany = (company: string) => {
    const id = `blocked-company-${company}-${Date.now()}`;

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

    runAction(
      () => blockCompanyAction(company),
      `Couldn't block ${company}. Try again.`,
      () => notifications.hide(id),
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
