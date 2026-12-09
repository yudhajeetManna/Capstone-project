import { RotateCcw, SlidersHorizontal, Tag } from 'lucide-react';
import {
  ASSISTANCE_TYPES,
  BENEFICIARY_CATEGORIES,
  BUSINESS_SECTORS,
  BUSINESS_STAGES,
  INDIAN_STATES,
} from '../data/schemes';
import { SCHEME_CATEGORIES } from '../hooks/useSchemeFilters';

export default function FilterPanel({
  filters,
  onFilterChange,
  sortBy,
  onSortChange,
  onReset,
  activeFilterCount,
  departments = [],
}) {
  return (
    <div className="gov-card p-4 sm:p-5">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE3EA] pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#1B5E91]" />
          <h2 className="text-sm font-bold text-[#123B63]">Filter &amp; Sort Schemes</h2>
          {activeFilterCount > 0 && (
            <span className="rounded-gov bg-[#EAF3FA] px-2 py-0.5 text-xs font-semibold text-[#1B5E91]">
              {activeFilterCount} active
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onReset}
          disabled={activeFilterCount === 0 && sortBy === 'relevance'}
          className="inline-flex items-center gap-1.5 rounded-gov px-2.5 py-1 text-xs font-semibold text-[#64748B] transition-colors hover:bg-[#F5F7FA] hover:text-[#243447] disabled:opacity-40"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset All
        </button>
      </div>

      {/* Scheme Categories Quick Pills */}
      <div className="mb-4 border-b border-[#DCE3EA] pb-4">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#243447]">
          <Tag className="h-3.5 w-3.5 text-[#F28C28]" />
          Scheme Categories
        </div>
        <div className="flex flex-wrap gap-2">
          {SCHEME_CATEGORIES.map((cat) => {
            const isSelected = filters.category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onFilterChange('category', cat)}
                className={isSelected ? 'category-pill-active' : 'category-pill'}
                aria-pressed={isSelected}
              >
                {cat === 'All' ? 'All Categories' : cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dropdown Filters */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="filter-state" className="gov-label">
            State / Region
          </label>
          <select
            id="filter-state"
            value={filters.state}
            onChange={(e) => onFilterChange('state', e.target.value)}
            className="gov-select"
          >
            <option value="All">All States</option>
            {INDIAN_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-department" className="gov-label">
            Administering Department
          </label>
          <select
            id="filter-department"
            value={filters.department}
            onChange={(e) => onFilterChange('department', e.target.value)}
            className="gov-select"
          >
            <option value="All">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept.replace(' (Demo Reference)', '')}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-beneficiary" className="gov-label">
            Beneficiary Category
          </label>
          <select
            id="filter-beneficiary"
            value={filters.beneficiary}
            onChange={(e) => onFilterChange('beneficiary', e.target.value)}
            className="gov-select"
          >
            <option value="All">All Categories</option>
            {BENEFICIARY_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-sector" className="gov-label">
            Business Sector
          </label>
          <select
            id="filter-sector"
            value={filters.sector}
            onChange={(e) => onFilterChange('sector', e.target.value)}
            className="gov-select"
          >
            <option value="All">All Sectors</option>
            {BUSINESS_SECTORS.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-assistance" className="gov-label">
            Assistance Type
          </label>
          <select
            id="filter-assistance"
            value={filters.assistanceType}
            onChange={(e) => onFilterChange('assistanceType', e.target.value)}
            className="gov-select"
          >
            <option value="All">All Assistance Types</option>
            {ASSISTANCE_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-stage" className="gov-label">
            Business Stage
          </label>
          <select
            id="filter-stage"
            value={filters.stage}
            onChange={(e) => onFilterChange('stage', e.target.value)}
            className="gov-select"
          >
            <option value="All">All Business Stages</option>
            {BUSINESS_STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="sort-schemes" className="gov-label">
            Sort By
          </label>
          <select
            id="sort-schemes"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            className="gov-select"
          >
            <option value="relevance">Relevance (Match Score)</option>
            <option value="eligibility">Eligibility Status</option>
            <option value="amount">Benefit Ceiling (High–Low)</option>
            <option value="freshness">Verification Freshness</option>
            <option value="name">Scheme Name (A–Z)</option>
          </select>
        </div>
      </div>
    </div>
  );
}
