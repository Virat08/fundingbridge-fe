import React from 'react';
import { ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { TableSkeleton } from './Skeleton';
import EmptyState from './EmptyState';

export default function DataTable({
  columns,
  rows,
  loading = false,
  emptyText = 'No records found.',
  sortBy,
  sortOrder,
  onSort,
  pagination,
  onPageChange,
  onRowClick,
}) {
  return (
    <div className="fb-card overflow-hidden">
      <div className="overflow-x-auto max-h-[68vh]">
        <table className="min-w-full divide-y divide-hairline text-sm">
          <thead className="bg-canvas sticky top-0 z-10 border-b border-hairline">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => col.sortable && onSort && onSort(col.key)}
                  className={`px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-ink-secondary whitespace-nowrap ${
                    col.sortable ? 'cursor-pointer hover:text-navy-800 select-none' : ''
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.label}
                    {col.sortable && (
                      <ArrowUpDown
                        className={`h-3.5 w-3.5 ${sortBy === col.key ? 'text-gold-600' : 'text-slate-400'}`}
                      />
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          {!loading && rows.length > 0 && (
            <tbody className="divide-y divide-hairline bg-white">
              {rows.map((row, idx) => (
                <tr
                  key={row._id || idx}
                  onClick={() => onRowClick && onRowClick(row)}
                  className={`${
                    onRowClick ? 'cursor-pointer hover:bg-navy-50/50' : 'hover:bg-canvas/70'
                  } transition-colors duration-150`}
                >
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3 text-ink-primary whitespace-nowrap">
                      {col.render ? col.render(row) : row[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          )}
        </table>
      </div>

      {loading && <TableSkeleton rows={5} />}
      {!loading && rows.length === 0 && <EmptyState title={emptyText} />}

      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-between border-t border-hairline bg-canvas/80 px-4 py-2.5 text-xs text-ink-secondary">
          <span>
            Showing page <strong className="text-navy-800">{pagination.page}</strong> of{' '}
            <strong className="text-navy-800">{pagination.pages}</strong> ({pagination.total} records)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
              className="fb-btn-secondary px-2.5 py-1 text-xs"
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.pages}
              onClick={() => onPageChange(pagination.page + 1)}
              className="fb-btn-secondary px-2.5 py-1 text-xs"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
