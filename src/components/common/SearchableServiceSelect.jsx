import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, ChevronDown, X, Check } from 'lucide-react';
import { formatINR } from '../../utils/formatters';

export default function SearchableServiceSelect({
  services = [],
  value = '',
  onChange,
  placeholder = 'Search & select service...',
  allowClear = true,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (open && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const selected = useMemo(
    () => services.find((s) => String(s._id) === String(value)) || null,
    [services, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return services;
    return services.filter(
      (s) =>
        (s.name || '').toLowerCase().includes(q) ||
        (s.category || '').toLowerCase().includes(q) ||
        (s.code || '').toLowerCase().includes(q)
    );
  }, [services, query]);

  return (
    <div className={`relative ${className}`} ref={wrapperRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fb-input flex w-full items-center justify-between gap-2 text-left text-xs"
      >
        <span className={`truncate ${selected ? 'font-semibold text-navy-900' : 'text-slate-400'}`}>
          {selected
            ? `${selected.name}${selected.sellingPrice || selected.basePrice ? ` — ${formatINR(selected.sellingPrice ?? selected.basePrice)}` : ''}`
            : placeholder}
        </span>
        <span className="flex items-center gap-1 shrink-0">
          {allowClear && selected && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation();
                  onChange('');
                }
              }}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              title="Clear selection"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 min-w-[260px] rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search service name, code, category..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-7 py-1.5 text-xs focus:bg-white focus:border-navy-700 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-slate-50 p-1">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-slate-400">
                No matching services found for &ldquo;{query}&rdquo;
              </div>
            ) : (
              filtered.map((s) => {
                const isSelected = String(s._id) === String(value);
                const price = s.sellingPrice ?? s.basePrice;
                return (
                  <button
                    key={s._id}
                    type="button"
                    onClick={() => {
                      onChange(s._id, s);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                      isSelected ? 'bg-navy-50 text-navy-900 font-semibold' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: s.color || '#0F2547' }}
                        />
                        <span className="truncate font-medium">{s.name}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate pl-3.5">
                        {s.category}
                        {price !== null && price !== undefined ? ` · ${formatINR(price)}` : ''}
                        {s.serviceDeduction ? ` · Ded: ${formatINR(s.serviceDeduction)}` : ''}
                      </div>
                    </div>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-navy-800" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
