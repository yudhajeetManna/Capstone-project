import { Info, Sparkles } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import SearchBar from '../components/SearchBar';
import FilterPanel from '../components/FilterPanel';
import SchemeCard from '../components/SchemeCard';
import EmptyState, { SchemeSkeletonGrid } from '../components/EmptyState';
import { useApp } from '../context/AppContext';
import { useSchemeFilters } from '../hooks/useSchemeFilters';

export default function Recommendations() {
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const urlCategory = searchParams.get('category') || 'All';

  const { enrichedSchemes, profileCompletion, settings } = useApp();
  const {
    searchQuery,
    setSearchQuery,
    filters,
    updateFilter,
    resetFilters,
    sortBy,
    setSortBy,
    isFiltering,
    activeFilterCount,
    filteredSchemes,
    departments,
  } = useSchemeFilters(
    enrichedSchemes,
    settings.preferredSector || 'All',
    settings.preferredAssistance || 'All',
    urlQuery,
    urlCategory
  );

  return (
    <AppLayout
      title="Explore Government Schemes"
      subtitle="Search, filter, and compare government support schemes tailored to your profile."
    >
      {/* Simulation & Future AI Engine Notice */}
      <div className="gov-info-banner mb-5 flex-col justify-between sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#1B5E91]" />
          <div className="text-xs leading-relaxed text-[#243447]">
            <strong className="font-semibold text-[#123B63]">
              Simulated Match Engine (Demo Mode):
            </strong>{' '}
            Match percentages and eligibility badges are calculated deterministically in the browser
            using your entrepreneur profile and demo dataset. Always verify eligibility on official
            government portals.
          </div>
        </div>

        {profileCompletion.percentage < 80 && (
          <Link to="/profile" className="btn-gov-secondary shrink-0 text-xs">
            <Sparkles className="h-3.5 w-3.5" />
            Complete Profile ({profileCompletion.percentage}%)
          </Link>
        )}
      </div>

      {/* Search + Filter Controls */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search by scheme name, department, sector, or assistance..."
            />
          </div>
          <div className="shrink-0 text-xs font-semibold text-[#64748B]">
            Showing <span className="text-[#123B63]">{filteredSchemes.length}</span> of{' '}
            {enrichedSchemes.length} demo schemes
          </div>
        </div>

        <FilterPanel
          filters={filters}
          onFilterChange={updateFilter}
          sortBy={sortBy}
          onSortChange={setSortBy}
          onReset={resetFilters}
          activeFilterCount={activeFilterCount}
          departments={departments}
        />
      </div>

      {/* Results Area */}
      <section className="mt-6" aria-live="polite">
        {isFiltering ? (
          <SchemeSkeletonGrid count={4} />
        ) : filteredSchemes.length === 0 ? (
          <EmptyState
            title="No schemes match your current filters"
            description="Try clearing one or more category, state, department, or beneficiary filters to explore additional demo schemes."
            actionLabel="Clear All Filters"
            onAction={resetFilters}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filteredSchemes.map((scheme) => (
              <SchemeCard key={scheme.id} scheme={scheme} variant="recommendation" />
            ))}
          </div>
        )}
      </section>
    </AppLayout>
  );
}
