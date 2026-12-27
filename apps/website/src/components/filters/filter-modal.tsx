import { Modal, Button, ScrollArea, Group, Tabs } from "@mantine/core";
import { IconFilter } from "@tabler/icons-react";
import { useState } from "react";
import { FilterSectionGroup } from "./filter-section-group";
import { CompanyFilterSection } from "./company-filter-section";
import { useFilterContext } from "@/context/filter/filter-context";
import { useBlockedCompanies } from "@/context/blocked-companies/blocked-companies-context";
import {
  INDUSTRY_FIELDS,
  LOCATIONS,
  WORKING_RIGHTS,
  JOB_TYPES,
} from "@/types/job";
import ResetFilters from "@/components/filters/reset-filters";

const PANEL_HEIGHT = 460;

export default function FilterModal() {
  const [opened, setOpened] = useState(false);
  const { filters, updateFilters } = useFilterContext();
  const { blockedCompanies } = useBlockedCompanies();

  const hiddenCompanyCount = new Set([
    ...filters.filters.excludedCompanies,
    ...blockedCompanies,
  ]).size;

  const handleToggle = (filterKey: string, value: string) => {
    // @ts-expect-error TODO: Fix type error
    const currentValues = filters.filters[filterKey] as string[];

    const newValues = currentValues.includes(value)
      ? currentValues.filter((v) => v !== value)
      : [...currentValues, value];

    updateFilters({
      filters: {
        ...filters.filters,
        [filterKey]: newValues,
        page: 1,
      },
    });
  };

  return (
    <>
      <Button
        onClick={() => setOpened(true)}
        leftSection={<IconFilter size={16} />}
        className={"p-0"}
        variant="light"
        size="sm"
        radius="lg"
      >
        Filters
      </Button>

      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        size="lg"
        title={
          <Group justify="space-between" w="100%">
            <span className={"font-bold"}>Filter Jobs</span>
            <ResetFilters variant="subtle" className="px-0" />
          </Group>
        }
        radius="lg"
        padding="md"
      >
        <Tabs
          defaultValue="filters"
          keepMounted={false}
          variant="pills"
          radius="xl"
          color="accent"
          autoContrast
        >
          <Tabs.List mb="md">
            <Tabs.Tab value="filters">Filters</Tabs.Tab>
            <Tabs.Tab
              value="companies"
              rightSection={
                hiddenCompanyCount > 0 && (
                  <span className="text-xs opacity-70">
                    {hiddenCompanyCount} hidden
                  </span>
                )
              }
            >
              Companies
            </Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel value="filters">
            <ScrollArea h={PANEL_HEIGHT} type="scroll" offsetScrollbars>
              <div className="px-2">
                <FilterSectionGroup
                  title="Industry"
                  options={[...INDUSTRY_FIELDS]}
                  selectedValues={filters.filters.industryFields}
                  onToggle={(value) => handleToggle("industryFields", value)}
                />

                <FilterSectionGroup
                  title="Location"
                  options={[...LOCATIONS]}
                  selectedValues={filters.filters.locations}
                  onToggle={(value) => handleToggle("locations", value)}
                />

                <FilterSectionGroup
                  title="Working Rights"
                  options={[...WORKING_RIGHTS]}
                  selectedValues={filters.filters.workingRights}
                  onToggle={(value) => handleToggle("workingRights", value)}
                />

                <FilterSectionGroup
                  title="Experience"
                  options={[...JOB_TYPES]}
                  selectedValues={filters.filters.jobTypes}
                  onToggle={(value) => handleToggle("jobTypes", value)}
                />
              </div>
            </ScrollArea>
          </Tabs.Panel>

          <Tabs.Panel value="companies" h={PANEL_HEIGHT} className="px-2">
            <CompanyFilterSection />
          </Tabs.Panel>
        </Tabs>
      </Modal>
    </>
  );
}
