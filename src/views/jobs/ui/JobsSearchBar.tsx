import { MapPin, Search, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { JobsBrowserState } from '../hooks/useJobsBrowser';

const FIELD = 'h-11 w-full bg-transparent pr-3 pl-10 text-sm outline-none placeholder:text-muted-foreground';

type JobsSearchBarProps = {
  search: JobsBrowserState['search'];
  showEligibleFilter: boolean;
};

export function JobsSearchBar({ search, showEligibleFilter }: JobsSearchBarProps) {
  const { query, setQuery, location, setLocation, filters, setFilters } = search;
  const eligibleActive = showEligibleFilter && filters.eligibleOnly;
  const activeFilters = Number(eligibleActive) + Number(filters.remoteOnly);

  return (
    <div role="search" className="flex flex-col gap-2 rounded-card border bg-card p-2 shadow-card md:flex-row md:items-center">
      <label className="relative flex-1 rounded-lg focus-within:ring-3 focus-within:ring-ring/50">
        <span className="sr-only">Job title, keyword, or company</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Job title, keyword, or company" className={FIELD} />
      </label>
      <span className="hidden h-6 w-px bg-border md:block" aria-hidden />
      <label className="relative rounded-lg focus-within:ring-3 focus-within:ring-ring/50 md:w-72">
        <span className="sr-only">City, country, or remote</span>
        <MapPin className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input type="search" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, country, or remote" className={FIELD} />
      </label>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" size="lg" />}>
          <SlidersHorizontal data-icon="inline-start" aria-hidden />
          Filters{activeFilters > 0 && <span className="text-primary tabular-nums"> · {activeFilters}</span>}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          {showEligibleFilter && (
            <DropdownMenuCheckboxItem
              value="eligible-only"
              checked={filters.eligibleOnly}
              onCheckedChange={(checked) => setFilters({ ...filters, eligibleOnly: checked })}
            >
              Eligible only
            </DropdownMenuCheckboxItem>
          )}
          <DropdownMenuCheckboxItem
            value="remote-only"
            checked={filters.remoteOnly}
            onCheckedChange={(checked) => setFilters({ ...filters, remoteOnly: checked })}
          >
            Remote only
          </DropdownMenuCheckboxItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
