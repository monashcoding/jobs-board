"use client";

import Link from "next/link";
import { Button, Menu } from "@mantine/core";
import { IconMenu2, IconSearch, IconLogout } from "@tabler/icons-react";
import Logo from "@/components/layout/logo";
import SearchBar from "@/components/search/search-bar";
import { Fragment, useState } from "react";
import { JOB_TYPE_NAV_ITEMS, useJobTypeNav } from "./job-type-nav";
import { usePathname } from "next/navigation";
import { useMacSession } from "@monashcoding/auth/react";
import { signOutCentral } from "@/lib/session";

export const NavBarMobile = () => {
  const [showSearch, setShowSearch] = useState(false);
  const pathname = usePathname();
  const session = useMacSession();

  const { goToJobType, isActive } = useJobTypeNav();

  const menuItems = [
    { href: "/", label: "Home" },
    { href: "/my-applications", label: "Applications" },
    { href: "/statistics", label: "Statistics" },
    ...(session.status === "signed-in"
      ? []
      : [{ href: "/sign-in", label: "Sign in" }]),
  ];

  return (
    <>
      {showSearch ? (
        <div className="w-full flex items-center gap-4 lg:hidden">
          <Button
            variant="subtle"
            onClick={() => setShowSearch(false)}
            className="flex-shrink-0"
          >
            ←
          </Button>
          <SearchBar />
        </div>
      ) : (
        <>
          <div className={"lg:hidden"}>
            <Logo />
          </div>
          <div className="lg:hidden flex items-center gap-4">
            <Button
              variant="subtle"
              onClick={() => setShowSearch(true)}
              className="p-0"
            >
              <IconSearch size={20} />
            </Button>
            <Menu position="bottom-end" offset={8}>
              <Menu.Target>
                <Button variant="subtle" className="p-0">
                  <IconMenu2 size={20} />
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                {session.user?.email && (
                  <Menu.Label>{session.user.email}</Menu.Label>
                )}
                {menuItems.map((item, i) => (
                  <Fragment key={item.href}>
                    <Menu.Item
                      component={Link}
                      href={item.href}
                      className={pathname === item.href ? "font-bold" : ""}
                    >
                      {item.label}
                    </Menu.Item>
                    {/* Jobs sits after Home, split by type like the desktop nav. */}
                    {i === 0 &&
                      JOB_TYPE_NAV_ITEMS.map(({ type, label }) => (
                        <Menu.Item
                          key={type}
                          onClick={() => goToJobType(type)}
                          className={isActive(type) ? "font-bold" : ""}
                        >
                          {label}
                        </Menu.Item>
                      ))}
                  </Fragment>
                ))}
                {session.status === "signed-in" && (
                  <>
                    <Menu.Divider />
                    <Menu.Item
                      color="red"
                      leftSection={<IconLogout size={16} />}
                      onClick={() => signOutCentral("/")}
                    >
                      Sign out
                    </Menu.Item>
                  </>
                )}
              </Menu.Dropdown>
            </Menu>
          </div>
        </>
      )}
    </>
  );
};
