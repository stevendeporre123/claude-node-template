// src/client/components/CrossRefLink.tsx
// Universal cross-reference link with hover popover and badge count.
// Use this for EVERY foreign key column in DataTables and detail views.

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

declare const feather: { replace: () => void };

interface PopoverConfig {
  fetchUrl: string;       // GET endpoint returning key fields of the related record
  editHref?: string;      // optional: href to edit the related record
  viewHref?: string;      // optional: href to view/filter by this related record
}

interface Props {
  label: string;          // display name of the related record
  href: string;           // filtered list URL e.g. /books?authorId=5
  count?: number;         // count of records related to this item
  countLabel?: string;    // label for the count badge e.g. "books"
  popover?: PopoverConfig;
  className?: string;
}

// Simple in-session cache so repeated hovers don't re-fetch
const previewCache = new Map<string, Record<string, unknown>>();

export function CrossRefLink({ label, href, count, countLabel, popover, className }: Props) {
  const navigate = useNavigate();
  const [showPopover, setShowPopover] = useState(false);
  const [popoverData, setPopoverData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const [popoverPos, setPopoverPos] = useState<'above' | 'below'>('below');

  useEffect(() => {
    if (showPopover) feather.replace();
  }, [showPopover, popoverData]);

  function handleMouseEnter() {
    if (!popover) return;
    hoverTimer.current = setTimeout(async () => {
      // Determine popover position based on viewport
      if (triggerRef.current) {
        const rect = triggerRef.current.getBoundingClientRect();
        setPopoverPos(rect.bottom + 200 > window.innerHeight ? 'above' : 'below');
      }

      setShowPopover(true);

      // Use cache if available
      if (previewCache.has(popover.fetchUrl)) {
        setPopoverData(previewCache.get(popover.fetchUrl)!);
        return;
      }

      setLoading(true);
      try {
        const res = await api.get<Record<string, unknown>>(
          popover.fetchUrl.replace('/api', '') // strip prefix since api.ts adds it
        );
        previewCache.set(popover.fetchUrl, res.data);
        setPopoverData(res.data);
      } finally {
        setLoading(false);
      }
    }, 300);
  }

  function handleMouseLeave() {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    setShowPopover(false);
  }

  return (
    <span className={`relative inline-flex items-center gap-1.5 ${className ?? ''}`}>
      {/* Main clickable link */}
      <span
        ref={triggerRef}
        onClick={() => navigate(href)}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer font-medium"
      >
        {label}
      </span>

      {/* Badge count */}
      {count !== undefined && countLabel && (
        <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-full whitespace-nowrap">
          {count} {countLabel}
        </span>
      )}

      {/* Hover popover */}
      {showPopover && popover && (
        <div
          ref={popoverRef}
          onMouseEnter={() => { if (hoverTimer.current) clearTimeout(hoverTimer.current); setShowPopover(true); }}
          onMouseLeave={handleMouseLeave}
          className={`absolute left-0 z-40 w-64 bg-white border border-gray-200 rounded-xl shadow-lg p-3
            ${popoverPos === 'above' ? 'bottom-full mb-2' : 'top-full mt-2'}`}
        >
          {loading ? (
            // Skeleton loader
            <div className="space-y-2 animate-pulse">
              <div className="h-3 bg-gray-200 rounded w-3/4" />
              <div className="h-3 bg-gray-200 rounded w-1/2" />
              <div className="h-3 bg-gray-200 rounded w-2/3" />
            </div>
          ) : popoverData ? (
            <>
              {/* Key fields — render all string/number values */}
              <div className="space-y-1 mb-3">
                {Object.entries(popoverData)
                  .filter(([k]) => !['id', 'createdAt', 'updatedAt', 'password'].includes(k))
                  .slice(0, 5)
                  .map(([key, val]) => (
                    <div key={key} className="flex gap-2 text-xs">
                      <span className="text-gray-400 capitalize shrink-0">
                        {key.replace(/([A-Z])/g, ' $1').trim()}:
                      </span>
                      <span className="text-gray-700 truncate">
                        {String(val ?? '—')}
                      </span>
                    </div>
                  ))}
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 pt-2 border-t border-gray-100">
                {popover.viewHref && (
                  <button
                    onClick={() => navigate(popover.viewHref!)}
                    className="flex items-center gap-1 text-xs text-gray-500 hover:text-indigo-600 transition-colors"
                  >
                    <i data-feather="external-link" className="w-3 h-3" />
                    View
                  </button>
                )}
                {popover.editHref && (
                  <button
                    onClick={() => navigate(popover.editHref!)}
                    className="flex items-center gap-1 text-xs text-gray-500 hover:text-indigo-600 transition-colors"
                  >
                    <i data-feather="edit-2" className="w-3 h-3" />
                    Edit
                  </button>
                )}
              </div>
            </>
          ) : (
            <p className="text-xs text-gray-400">No preview available</p>
          )}
        </div>
      )}
    </span>
  );
}
