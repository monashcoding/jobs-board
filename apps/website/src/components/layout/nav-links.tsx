"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMacSession } from "@monashcoding/auth/react";
import { signOutCentral, useProfileImage } from "@/lib/session";
import { Avatar, Menu } from "@mantine/core";
import { IconUser, IconLogout, IconChevronDown } from "@tabler/icons-react";
import { JOB_TYPE_NAV_ITEMS, useJobTypeNav } from "./job-type-nav";

export default function NavLinks() {
  const pathname = usePathname();
  const session = useMacSession();
  const { goToJobType, isActive } = useJobTypeNav();
  const profileImage = useProfileImage(session.status === "signed-in");

  const linkClass = (href: string) =>
    `text-lg ${pathname === href ? "font-bold underline-fancy" : ""}`;

  return (
    <>
      <Link className={linkClass("/")} href="/">
        Home
      </Link>
      <Menu trigger="click-hover" position="bottom" offset={8} openDelay={50}>
        <Menu.Target>
          <button
            type="button"
            className={`${linkClass("/jobs")} inline-flex items-center gap-1`}
          >
            Jobs
            <IconChevronDown size={16} />
          </button>
        </Menu.Target>
        <Menu.Dropdown>
          {JOB_TYPE_NAV_ITEMS.map(({ type, label }) => (
            <Menu.Item
              key={type}
              onClick={() => goToJobType(type)}
              className={isActive(type) ? "font-bold" : ""}
            >
              {label}
            </Menu.Item>
          ))}
        </Menu.Dropdown>
      </Menu>
      <Link className={linkClass("/my-applications")} href="/my-applications">
        Applications
      </Link>
      <Link className={linkClass("/statistics")} href="/statistics">
        Statistics
      </Link>

      {session.status === "signed-in" ? (
        <Menu position="bottom-end" offset={8}>
          <Menu.Target>
            <Avatar
              src={profileImage}
              alt={session.user.name || "Profile"}
              color="accent"
              radius="xl"
              size="sm"
              className="cursor-pointer"
            >
              {session.user.name ? (
                session.user.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2)
              ) : (
                <IconUser size={16} />
              )}
            </Avatar>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Label>{session.user.email}</Menu.Label>
            <Menu.Divider />
            <Menu.Item
              color="red"
              leftSection={<IconLogout size={16} />}
              onClick={() => signOutCentral("/")}
            >
              Sign out
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      ) : (
        <Link
          className={`${linkClass("/sign-in")} whitespace-nowrap`}
          href="/sign-in"
        >
          Sign in
        </Link>
      )}
    </>
  );
}
