"use client";

import { ActionIcon, Menu } from "@mantine/core";
import { IconBan, IconDots } from "@tabler/icons-react";
import { useBlockedCompanies } from "@/context/blocked-companies/blocked-companies-context";

export default function JobCardMenu({ company }: { company: string }) {
  const { blockCompany } = useBlockedCompanies();

  if (!company.trim()) return null;

  // The dropdown renders in a portal, but React still bubbles its clicks up
  // the component tree to the card, which would select the job.
  return (
    <div onClick={(event) => event.stopPropagation()}>
      <Menu
        position="bottom-end"
        offset={6}
        transitionProps={{ transition: "pop-top-right", duration: 150 }}
        classNames={{ dropdown: "mploy-popover", item: "mploy-popover-item" }}
      >
        <Menu.Target>
          <ActionIcon
            variant="subtle"
            color="gray"
            size="sm"
            radius="xl"
            aria-label={`More actions for ${company}`}
          >
            <IconDots size={16} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item
            leftSection={<IconBan size={14} />}
            onClick={() => blockCompany(company)}
          >
            Block {company}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </div>
  );
}
