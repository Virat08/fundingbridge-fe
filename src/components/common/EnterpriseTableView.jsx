import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  Filter,
  Columns3,
  LayoutGrid,
  List as ListIcon,
  Download,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import EmptyState from './EmptyState';
import { TableSkeleton } from './Skeleton';

export default function EnterpriseTableView({
  columns = [],
  rows = [],
  loading = false,
  search = '',
  onSearchChange,
  searchPlaceholder = 'Search...',
  groupByOptions = [],
  groupBy = '',
  onGroupByChange,
  filterContent = null,
  activeFilterCount = 0,
  onExport = null,
  renderGridCard = null,
  onRowClick = null,
  sortBy = '',
  sortOrder = 'desc',
  onSort = null,
  pagination = null,
  onPageChange = null,
  perPage = 25,
  onPerPageChange = null,
  emptyTitle = 'No records found',
  emptySubtitle = 'Try adjusting your search or filter criteria.',
}) {
  const reduced = useReducedMotion();
  const [viewMode, setViewMode] = useState('list');
  const [hiddenCols, setHiddenCols] = useState(() => new Set());
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const colRef = useRef(null);
  const filterRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (colRef.current && !colRef.current.contains(e.target)) setColMenuOpen(false);
      if (filterRef.current && !filterRef.current.contains(e.target)) setFilterOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenCols.has(c.key)),
    [columns, hiddenCols]
  );

  const toggleCol = (key) => {
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else if (visibleColumns.length > 1) next.add(key);
      return next;
    });
  };

  const groupedRows = useMemo(() => {
    if (!groupBy) return [{ groupLabel: null, items: rows }];
    const map = new Map();
    for (const r of rows) {
      const opt = groupByOptions.find((o) => o.key === groupBy);
      const rawVal = opt?.getValue ? opt.getValue(r) : r[groupBy];
      const label = rawVal || 'Unspecified';
      if (!map.has(label)) map.set(label, []);
      map.get(label).push(r);
    }
    return Array.from(map.entries()).map(([groupLabel, items]) => ({ groupLabel, items }));
  }, [rows, groupBy, groupByOptions]);

  return (
    <div className="fb-card overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-hairline bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          {onExport && (
            <button type="button" onClick={onExport} className="fb-btn-secondary py-1.5 px-3 text-xs">
              <Download className="h-3.5 w-3.5 text-navy-700" /> Export
            </button>
          )}
          {groupByOptions.length > 0 && onGroupByChange && (
            <div className="flex items-center gap-1.5 rounded-lg border border-hairline bg-canvas px-2.5 py-1 text-xs">
              <span className="text-ink-secondary font-medium">Group by</span>
              <select
                value={groupBy}
                onChange={(e) => onGroupByChange(e.target.value)}
                className="bg-transparent font-semibold text-navy-800 focus:outline-none"
              >
                <option value="">None</option>
                {groupByOptions.map((o) => (
                  <option key={o.key} value={o.key}>{o.label}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 ml-auto">
          {onSearchChange && (
            <div className="relative w-52 sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-lg border border-hairline bg-canvas pl-8 pr-3 py-1.5 text-xs text-ink-primary placeholder:text-slate-400 focus:bg-white focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-gold-500/20 transition"
              />
            </div>
          )}

          {filterContent && (
            <div className="relative" ref={filterRef}>
              <button
                type="button"
                onClick={() => setFilterOpen((v) => !v)}
                className={`relative inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  activeFilterCount > 0
                    ? 'border-gold-500 bg-gold-50 text-navy-900'
                    : 'border-hairline bg-white text-ink-secondary hover:bg-canvas hover:text-navy-800'
                }`}
                title="Filters"
              >
                <Filter className="h-3.5 w-3.5" />
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-navy-800 px-1.5 text-[10px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>
              <AnimatePresence>
                {filterOpen && (
                  <motion.div
                    initial={reduced ? false : { opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reduced ? undefined : { opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-1.5 w-64 rounded-xl border border-hairline bg-white p-3.5 shadow-xl z-40 space-y-3"
                  >
                    {filterContent}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Column Visibility */}
          <div className="relative" ref={colRef}>
            <button
              type="button"
              onClick={() => setColMenuOpen((v) => !v)}
              className="inline-flex items-center rounded-lg border border-hairline bg-white p-1.5 text-ink-secondary hover:bg-canvas hover:text-navy-800 transition"
              title="Toggle Columns"
            >
              <Columns3 className="h-4 w-4" />
            </button>
            <AnimatePresence>
              {colMenuOpen && (
                <motion.div
                  initial={reduced ? false : { opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduced ? undefined : { opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 mt-1.5 w-52 rounded-xl border border-hairline bg-white p-2.5 shadow-xl z-40 space-y-1.5"
                >
                  <div className="text-[11px] font-bold uppercase text-ink-secondary px-1">Visible Columns</div>
                  {columns.map((c) => (
                    <label key={c.key} className="flex items-center gap-2 rounded px-1.5 py-1 text-xs text-ink-primary hover:bg-canvas cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!hiddenCols.has(c.key)}
                        onChange={() => toggleCol(c.key)}
                        className="rounded border-slate-300 text-navy-800 focus:ring-gold-500"
                      />
                      {c.label}
                    </label>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {renderGridCard && (
            <div className="flex rounded-lg border border-hairline bg-canvas p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`rounded-md p-1 transition ${
                  viewMode === 'grid' ? 'bg-navy-800 text-white shadow-xs' : 'text-ink-secondary hover:text-navy-800'
                }`}
                title="Grid View"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`rounded-md p-1 transition ${
                  viewMode === 'list' ? 'bg-navy-800 text-white shadow-xs' : 'text-ink-secondary hover:text-navy-800'
                }`}
                title="List View"
              >
                <ListIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <TableSkeleton rows={6} />
      ) : rows.length === 0 ? (
        <EmptyState title={emptyTitle} subtitle={emptySubtitle} />
      ) : viewMode === 'grid' && renderGridCard ? (
        <div className="p-4 space-y-5 bg-canvas/60">
          {groupedRows.map((grp) => (
            <div key={grp.groupLabel || 'all'} className="space-y-3">
              {grp.groupLabel && (
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-navy-800">
                  <span>{grp.groupLabel}</span>
                  <span className="rounded-full bg-navy-100 px-2 py-0.5 text-[10px]">{grp.items.length}</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {grp.items.map((row, idx) => (
                  <React.Fragment key={row._id || idx}>{renderGridCard(row)}</React.Fragment>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[68vh]">
          <table className="min-w-full divide-y divide-hairline text-sm">
            <thead className="bg-canvas sticky top-0 z-10 shadow-2xs border-b border-hairline">
              <tr>
                {visibleColumns.map((col) => (
                  <th
                    key={col.key}
                    onClick={() => col.sortable && onSort && onSort(col.key)}
                    className={`px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-ink-secondary whitespace-nowrap ${
                      col.sortable ? 'cursor-pointer hover:text-navy-900 select-none' : ''
                    } ${col.align === 'right' ? 'text-right' : ''}`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {col.label}
                      {col.sortable && (
                        <ArrowUpDown className={`h-3 w-3 ${sortBy === col.key ? 'text-gold-600' : 'text-slate-400'}`} />
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline bg-white">
              {groupedRows.map((grp) => (
                <React.Fragment key={grp.groupLabel || 'all'}>
                  {grp.groupLabel && (
                    <tr className="bg-navy-50/70">
                      <td colSpan={visibleColumns.length} className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-navy-800">
                        {grp.groupLabel} ({grp.items.length})
                      </td>
                    </tr>
                  )}
                  {grp.items.map((row, idx) => (
                    <tr
                      key={row._id || idx}
                      onClick={() => onRowClick && onRowClick(row)}
                      className={`${onRowClick ? 'cursor-pointer hover:bg-navy-50/45' : 'hover:bg-canvas/70'} transition-colors duration-150`}
                    >
                      {visibleColumns.map((col) => (
                        <td
                          key={col.key}
                          className={`px-4 py-3 text-ink-primary whitespace-nowrap ${col.align === 'right' ? 'text-right' : ''}`}
                        >
                          {col.render ? col.render(row) : row[col.key] ?? '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer Pagination */}
      {(pagination || onPerPageChange) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline bg-white px-4 py-2.5 text-xs text-ink-secondary">
          <span>
            {pagination
              ? `Showing ${(pagination.page - 1) * pagination.limit + (rows.length ? 1 : 0)} to ${(pagination.page - 1) * pagination.limit + rows.length} of ${pagination.total} results`
              : `${rows.length} results`}
          </span>

          {onPerPageChange && (
            <div className="flex items-center gap-2">
              <span>Per page</span>
              <select
                value={perPage}
                onChange={(e) => onPerPageChange(Number(e.target.value))}
                className="rounded-md border border-hairline bg-white px-2 py-1 text-xs font-semibold text-navy-800"
              >
                {[10, 25, 50, 100].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
          )}

          {pagination && pagination.pages > 1 && onPageChange && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => onPageChange(pagination.page - 1)}
                className="rounded-md border border-hairline p-1 text-ink-secondary hover:bg-canvas disabled:opacity-40 transition"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 font-semibold text-navy-800 tabular-nums">
                {pagination.page} / {pagination.pages}
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.pages}
                onClick={() => onPageChange(pagination.page + 1)}
                className="rounded-md border border-hairline p-1 text-ink-secondary hover:bg-canvas disabled:opacity-40 transition"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
