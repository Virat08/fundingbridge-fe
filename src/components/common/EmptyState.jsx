import React from 'react';
import { FolderOpen } from 'lucide-react';

export default function EmptyState({
  icon: Icon = FolderOpen,
  title = 'No records found',
  subtitle = 'Try adjusting your search or filter criteria.',
  action = null,
}) {
  return (
    <div className="py-14 px-6 text-center fb-animate-enter">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-hairline bg-canvas text-navy-500 shadow-2xs">
        <Icon className="h-5 w-5 text-gold-600" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-navy-900">{title}</h3>
      <p className="mt-1 text-xs text-ink-secondary max-w-sm mx-auto">{subtitle}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
