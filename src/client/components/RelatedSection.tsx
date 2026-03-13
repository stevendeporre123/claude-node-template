// src/client/components/RelatedSection.tsx
// Collapsible "Related" section shown at the bottom of detail modals.
// Shows up to 5 related records, with a "View all N →" link to the filtered list.

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

declare const feather: { replace: () => void };

interface RelatedRecord {
  id: number;
  [key: string]: unknown;
}

interface Column {
  key: string;
  label: string;
}

interface Props {
  title: string;              // e.g. "Books"
  fetchUrl: string;           // e.g. '/books?authorId=5&length=5'
  viewAllHref: string;        // e.g. '/books?authorId=5'
  columns: Column[];          // which fields to show in the mini-table
  recordLabel: string;        // singular label for "View all N books →"
}

export function RelatedSection({ title, fetchUrl, viewAllHref, columns, recordLabel }: Props) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [records, setRecords] = useState<RelatedRecord[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);

  useEffect(() => { feather.replace(); });

  async function load() {
    if (fetched) return;
    setLoading(true);
    try {
      const res = await api.get<RelatedRecord[]>(fetchUrl);
      setRecords(res.data);
      setTotal((res.meta?.total as number) ?? res.data.length);
      setFetched(true);
    } finally {
      setLoading(false);
    }
  }

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) load();
  }

  return (
    <div className="mt-4 border border-gray-200 rounded-lg overflow-hidden">
      {/* Header / toggle */}
      <button
        onClick={toggle}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
      >
        <span className="text-sm font-medium text-gray-700 flex items-center gap-2">
          <i data-feather={open ? 'chevron-down' : 'chevron-right'} className="w-4 h-4 text-gray-400" />
          {title}
          {total !== null && (
            <span className="text-xs text-gray-400 bg-gray-200 px-1.5 py-0.5 rounded-full">
              {total}
            </span>
          )}
        </span>
      </button>

      {/* Content */}
      {open && (
        <div className="p-3">
          {loading ? (
            <div className="space-y-2 animate-pulse py-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-3 bg-gray-200 rounded w-full" />
              ))}
            </div>
          ) : records.length === 0 ? (
            <p className="text-xs text-gray-400 py-2 text-center">No {recordLabel} found</p>
          ) : (
            <>
              <table className="w-full text-xs mb-3">
                <thead>
                  <tr className="text-left text-gray-400 border-b">
                    {columns.map((col) => (
                      <th key={col.key} className="pb-2 pr-3 font-medium">{col.label}</th>
                    ))}
                    <th className="pb-2 w-6" />
                  </tr>
                </thead>
                <tbody>
                  {records.slice(0, 5).map((record) => (
                    <tr key={record.id} className="border-b last:border-0 hover:bg-gray-50">
                      {columns.map((col) => (
                        <td key={col.key} className="py-2 pr-3 text-gray-700 truncate max-w-[120px]">
                          {String(record[col.key] ?? '—')}
                        </td>
                      ))}
                      <td className="py-2">
                        <button
                          onClick={() => navigate(`${viewAllHref.split('?')[0]}/${record.id}`)}
                          className="text-gray-300 hover:text-indigo-500 transition-colors"
                          title="View"
                        >
                          <i data-feather="external-link" className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* View all link */}
              {total !== null && total > 0 && (
                <button
                  onClick={() => navigate(viewAllHref)}
                  className="text-xs text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1"
                >
                  View all {total} {recordLabel}
                  <i data-feather="arrow-right" className="w-3 h-3" />
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
