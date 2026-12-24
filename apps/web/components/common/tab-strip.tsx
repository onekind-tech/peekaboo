import { TabsList, TabsTrigger } from '@/components/ui/tabs';

interface TabStripProps {
  label: string;
  tabs: Array<{ value: string; label: string }>;
}

export const TabStrip = ({ label, tabs }: TabStripProps) => (
  <TabsList
    aria-label={label}
    className="max-w-full justify-start gap-1 no-scrollbar overflow-x-auto overflow-y-hidden rounded-none bg-transparent p-0 group-data-horizontal/tabs:h-auto"
  >
    {tabs.map((tab) => (
      <TabsTrigger
        key={tab.value}
        value={tab.value}
        className="h-11 flex-none px-3 text-base text-muted-foreground focus-visible:-outline-offset-2 group-data-[variant=default]/tabs-list:data-active:shadow-none hover:bg-muted data-active:bg-bar data-active:font-semibold desk:h-[34px] dark:data-active:border-transparent dark:data-active:bg-bar"
      >
        {tab.label}
      </TabsTrigger>
    ))}
  </TabsList>
);
