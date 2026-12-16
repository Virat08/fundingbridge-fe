import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, Plus, X, Check, ChevronDown } from 'lucide-react';

export const DEFAULT_SCHEMES = [
  'CGTMSE',
  'SIDBI',
  'PMEGP',
  'MUDRA Loan',
  'Startup India Seed Fund (SISFS)',
  'DPIIT Startup India Recognition',
  'Stand-Up India',
  'PMFME Scheme',
  'NSIC Certification',
  'Project Finance',
  'Working Capital',
  'Machinery Finance',
  'Loan Against Property',
  'MSME / Udyam Registration',
  '80-IAC Tax Exemption',
  'NIDHI Prayas (DST)',
  'TIDE 2.0 (MeitY)',
  'SAMRIDH Scheme',
  'Agri Infra Fund (AIF)',
  'State Industrial Subsidy',
  'DPR & CMA Preparation',
  'ISO / FSSAI / IEC Compliance',
];

export default function MultiSchemeSelect({
  value = [],
  onChange,
  services = [],
  placeholder = 'Search & select one or more schemes...',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const selectedList = useMemo(
    () => (Array.isArray(value) ? value.filter(Boolean) : String(value || '').split(',').map((s) => s.trim()).filter(Boolean)),
    [value]
  );

  const allOptions = useMemo(() => {
    const set = new Set(DEFAULT_SCHEMES);
    for (const s of services) {
      if (s?.name) set.add(s.name);
    }
    for (const item of selectedList) {
      set.add(item);
    }
    return Array.from(set);
  }, [services, selectedList]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allOptions;
    return allOptions.filter((opt) => opt.toLowerCase().includes(q));
  }, [allOptions, query]);

  const toggleScheme = (scheme) => {
    const exists = selectedList.includes(scheme);
    const next = exists
      ? selectedList.filter((s) => s !== scheme)
      : [...selectedList, scheme];
    onChange(next);
  };

  const addCustomScheme = () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    if (!selectedList.includes(trimmed)) {
      onChange([...selectedList, trimmed]);
    }
    setQuery('');
  };

  return (
    <div className="relative space-y-1.5" ref={containerRef}>
      <div
        onClick={() => setOpen((v) => !v)}
        className="fb-input min-h-[38px] flex flex-wrap items-center justify-between gap-1.5 cursor-pointer py-1.5"
      >
        <div className="flex flex-wrap items-center gap-1.5 flex-1">
          {selectedList.length === 0 ? (
            <span className="text-xs text-slate-400">{placeholder}</span>
          ) : (
            selectedList.map((scheme) => (
              <span
                key={scheme}
                className="inline-flex items-center gap-1 rounded-full bg-navy-800 px-2.5 py-0.5 text-[11px] font-semibold text-white"
              >
                {scheme}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleScheme(scheme);
                  }}
                  className="rounded-full hover:text-gold-300"
                  title="Remove scheme"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))
          )}
        </div>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center gap-1.5 border-b border-slate-100 p-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (filtered.length === 0) addCustomScheme();
                  }
                }}
                placeholder="Search schemes or type custom scheme..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 py-1.5 text-xs focus:bg-white focus:border-navy-700 focus:outline-none"
                autoFocus
              />
            </div>
            {query.trim() && !allOptions.some((o) => o.toLowerCase() === query.trim().toLowerCase()) && (
              <button
                type="button"
                onClick={addCustomScheme}
                className="inline-flex items-center gap-1 rounded-lg bg-gold-500 px-2.5 py-1.5 text-xs font-bold text-navy-950 hover:bg-gold-400 shrink-0"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            )}
          </div>

          <div className="max-h-56 overflow-y-auto p-1.5 grid grid-cols-1 sm:grid-cols-2 gap-1">
            {filtered.map((opt) => {
              const checked = selectedList.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleScheme(opt)}
                  className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                    checked ? 'bg-navy-50 text-navy-900 font-semibold border border-navy-200' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span className="truncate">{opt}</span>
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      checked ? 'bg-navy-800 border-navy-800 text-white' : 'border-slate-300 bg-white'
                    }`}
                  >
                    {checked && <Check className="h-3 w-3" />}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-3 py-1.5 text-[11px] text-slate-500">
            <span>{selectedList.length} scheme{selectedList.length === 1 ? '' : 's'} selected</span>
            <button type="button" onClick={() => setOpen(false)} className="font-bold text-navy-800 hover:underline">
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
