// src/client/components/FilterBanner.tsx
// Shows a dismissible banner when a list page is filtered by a cross-reference param.
// Usage: read URL params on mount, show this banner, pass activeFilter to DataTable ajax URL.

import { useEffect } from 'react';

declare const feather: { replace: () => void };

export interface ActiveFilter {
  param: string;   // URL param name e.g. 'authorId'
  label: string;   // human label e.g. 'Author'
  value: string;   // display value e.g. 'Jane Smith'
}

interface Props {
  filter: ActiveFilter | null;
  onClear: () => void;
}

export function FilterBanner({ filter, onClear }: Props) {
  useEffect(() => { feather.replace(); });

  if (!filter) return null;

  return (
    <div className="flex items-center gap-3 mb-4 px-4 py-2.5 bg-indigo-50 border border-indigo-200 rounded-lg text-sm">
      <i data-feather="filter" className="w-4 h-4 text-indigo-500 shrink-0" />
      <span className="text-indigo-700">
        Filtered by: <strong>{filter.label}</strong> = <strong>{filter.value}</strong>
      </span>
      <button
        onClick={onClear}
        className="ml-auto text-indigo-400 hover:text-indigo-700 transition-colors"
        title="Clear filter"
      >
        <i data-feather="x" className="w-4 h-4" />
      </button>
    </div>
  );
}

// ── Hook: useListFilter ──────────────────────────────────────────────────────
// Use this hook in every list page to handle cross-reference filter params.
//
// Example usage in BooksPage:
//   const { activeFilter, filterParams, clearFilter, pageTitle } = useListFilter([
//     { param: 'authorId',    label: 'Author',    lookupUrl: '/authors' },
//     { param: 'publisherId', label: 'Publisher', lookupUrl: '/publishers' },
//   ]);

import { useState, useEffect as useEff } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

interface FilterDef {
  param: string;      // URL param name e.g. 'authorId'
  label: string;      // human label e.g. 'Author'
  lookupUrl: string;  // base URL to fetch display name e.g. '/authors' → GET /api/authors/:id
}

interface UseListFilterResult {
  activeFilter: ActiveFilter | null;
  filterParams: Record<string, string>;  // pass directly to DataTable ajax.data
  clearFilter: () => void;
  pageTitle: (base: string) => string;   // e.g. pageTitle('Books') → 'Books — Jane Smith'
}

export function useListFilter(defs: FilterDef[]): UseListFilterResult {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState<ActiveFilter | null>(null);
  const filterParams: Record<string, string> = {};

  useEff(() => {
    async function resolve() {
      for (const def of defs) {
        const val = searchParams.get(def.param);
        if (val) {
          filterParams[def.param] = val;
          try {
            // Fetch the display name for the filter value
            const res = await api.get<{ name?: string; title?: string; username?: string }>(
              `${def.lookupUrl}/${val}/preview`
            );
            const displayName =
              res.data.name ?? res.data.title ?? res.data.username ?? val;
            setActiveFilter({ param: def.param, label: def.label, value: displayName });
          } catch {
            setActiveFilter({ param: def.param, label: def.label, value: val });
          }
          return; // only one active filter at a time
        }
      }
      setActiveFilter(null);
    }
    resolve();
  }, [searchParams.toString()]);

  function clearFilter() {
    const params = new URLSearchParams(searchParams);
    defs.forEach((d) => params.delete(d.param));
    navigate({ search: params.toString() });
    setActiveFilter(null);
  }

  function pageTitle(base: string): string {
    return activeFilter ? `${base} — ${activeFilter.value}` : base;
  }

  return { activeFilter, filterParams, clearFilter, pageTitle };
}
