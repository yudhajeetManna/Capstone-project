import { useEffect, useMemo, useState } from 'react';
import { computeVerificationFreshness } from '../utils/eligibility';

export const SCHEME_CATEGORIES = [
  'All',
  'Startup Support',
  'Business Loans',
  'Women Entrepreneurs',
  'SC/ST Entrepreneurs',
  'MSME Support',
  'Agriculture',
];

const DEFAULT_FILTERS = {
  category: 'All',
  state: 'All',
  department: 'All',
  sector: 'All',
  beneficiary: 'All',
  assistanceType: 'All',
  stage: 'All',
};

const ELIGIBILITY_RANK = {
  Eligible: 3,
  'Potential Match': 2,
  'Partially Eligible': 2,
  'Complete Profile': 1,
  'Not Eligible': 0,
};

function matchesSchemeCategory(scheme, category) {
  if (!category || category === 'All') return true;
  switch (category) {
    case 'Startup Support':
      return scheme.stages.includes('Startup') || scheme.stages.includes('Idea Stage');
    case 'Business Loans':
      return scheme.assistanceTypes.includes('Business Loan');
    case 'Women Entrepreneurs':
      return scheme.beneficiaryCategories.includes('Women Entrepreneurs');
    case 'SC/ST Entrepreneurs':
      return (
        scheme.beneficiaryCategories.includes('SC Entrepreneurs') ||
        scheme.beneficiaryCategories.includes('ST Entrepreneurs')
      );
    case 'MSME Support':
      return (
        scheme.sectors.includes('Manufacturing') ||
        scheme.sectors.includes('Services') ||
        scheme.department.toLowerCase().includes('msme') ||
        scheme.name.toLowerCase().includes('msme') ||
        scheme.name.toLowerCase().includes('micro')
      );
    case 'Agriculture':
      return (
        scheme.sectors.includes('Agriculture') ||
        scheme.sectors.includes('Food Processing')
      );
    default:
      return true;
  }
}

export function useSchemeFilters(
  schemes,
  initialSector = 'All',
  initialAssistance = 'All',
  initialQuery = '',
  initialCategory = 'All'
) {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [filters, setFilters] = useState({
    ...DEFAULT_FILTERS,
    category: initialCategory || 'All',
    sector: initialSector || 'All',
    assistanceType: initialAssistance || 'All',
  });
  const [sortBy, setSortBy] = useState('relevance');
  const [isFiltering, setIsFiltering] = useState(false);

  // Sync URL query params if they change externally
  useEffect(() => {
    if (initialQuery) setSearchQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (initialCategory && initialCategory !== 'All') {
      setFilters((prev) => ({ ...prev, category: initialCategory }));
    }
  }, [initialCategory]);

  const triggerSimulatedLoading = () => {
    setIsFiltering(true);
  };

  useEffect(() => {
    if (!isFiltering) return;
    const timer = setTimeout(() => setIsFiltering(false), 200);
    return () => clearTimeout(timer);
  }, [isFiltering]);

  const updateFilter = (key, value) => {
    triggerSimulatedLoading();
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    triggerSimulatedLoading();
    setSearchQuery('');
    setFilters(DEFAULT_FILTERS);
    setSortBy('relevance');
  };

  const departments = useMemo(() => {
    return Array.from(new Set(schemes.map((s) => s.department))).sort();
  }, [schemes]);

  const activeFilterCount = useMemo(() => {
    return Object.values(filters).filter((v) => v !== 'All').length + (searchQuery.trim() ? 1 : 0);
  }, [filters, searchQuery]);

  const filteredSchemes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = schemes.filter((scheme) => {
      if (q) {
        const matchesText =
          scheme.name.toLowerCase().includes(q) ||
          scheme.department.toLowerCase().includes(q) ||
          scheme.shortDescription.toLowerCase().includes(q) ||
          scheme.targetBeneficiaryLabel.toLowerCase().includes(q) ||
          (scheme.financialBenefits?.summary || '').toLowerCase().includes(q) ||
          scheme.sectors.some((s) => s.toLowerCase().includes(q)) ||
          scheme.assistanceTypes.some((a) => a.toLowerCase().includes(q));
        if (!matchesText) return false;
      }

      if (!matchesSchemeCategory(scheme, filters.category)) {
        return false;
      }

      if (filters.state !== 'All') {
        if (filters.state === 'All India') {
          if (!scheme.stateScope.includes('All India')) return false;
        } else if (
          !scheme.stateScope.includes('All India') &&
          !scheme.stateScope.includes(filters.state)
        ) {
          return false;
        }
      }

      if (filters.department !== 'All' && scheme.department !== filters.department) {
        return false;
      }

      if (filters.sector !== 'All' && !scheme.sectors.includes(filters.sector)) {
        return false;
      }

      if (
        filters.beneficiary !== 'All' &&
        !scheme.beneficiaryCategories.includes(filters.beneficiary)
      ) {
        return false;
      }

      if (
        filters.assistanceType !== 'All' &&
        !scheme.assistanceTypes.includes(filters.assistanceType)
      ) {
        return false;
      }

      if (filters.stage !== 'All' && !scheme.stages.includes(filters.stage)) {
        return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'relevance') {
        return b.matchInfo.matchScore - a.matchInfo.matchScore;
      }
      if (sortBy === 'eligibility') {
        const rankDiff =
          (ELIGIBILITY_RANK[b.matchInfo.eligibilityStatus] ?? 0) -
          (ELIGIBILITY_RANK[a.matchInfo.eligibilityStatus] ?? 0);
        if (rankDiff !== 0) return rankDiff;
        return b.matchInfo.matchScore - a.matchInfo.matchScore;
      }
      if (sortBy === 'amount') {
        return (
          (b.financialBenefits?.maxAmountNumeric || 0) -
          (a.financialBenefits?.maxAmountNumeric || 0)
        );
      }
      if (sortBy === 'freshness') {
        const freshDiff = computeVerificationFreshness(b) - computeVerificationFreshness(a);
        if (freshDiff !== 0) return freshDiff;
        return b.matchInfo.matchScore - a.matchInfo.matchScore;
      }
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      return 0;
    });
  }, [schemes, searchQuery, filters, sortBy]);

  return {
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
  };
}
