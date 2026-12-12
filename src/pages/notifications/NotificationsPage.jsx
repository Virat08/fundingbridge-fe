import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useSocket } from '../../context/SocketContext';
import { formatISTDate } from '../../utils/formatters';

export default function NotificationsPage() {
  const { notifications, unreadCount, markRead, markAllRead } = useSocket();
  const navigate = useNavigate();

  return (
    <div className="space-y-4 max-w-4xl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Notifications Center</h1>
          <p className="text-sm text-slate-500">{unreadCount} unread notifications</p>
        </div>
        {unreadCount > 0 && (
          <button type="button" onClick={markAllRead} className="fb-btn-secondary">
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        {notifications.length === 0 ? (
          <div className="fb-card p-10 text-center text-slate-500 text-sm">You are all caught up!</div>
        ) : (
          notifications.map((n) => (
            <div
              key={n._id}
              onClick={async () => {
                if (!n.isRead) await markRead(n._id);
                if (n.actionUrl) navigate(n.actionUrl);
              }}
              className={`fb-card p-4 flex items-start justify-between gap-3 cursor-pointer transition ${
                n.isRead ? 'bg-white' : 'bg-navy-50/70 border-gold-400'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 rounded-lg p-2 ${n.isRead ? 'bg-slate-100 text-slate-500' : 'bg-gold-100 text-gold-700'}`}>
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-semibold text-sm text-navy-900">{n.title}</div>
                  <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                  <div className="text-[11px] text-slate-400 mt-1">{formatISTDate(n.createdAt, true)}</div>
                </div>
              </div>
              {!n.isRead && <span className="h-2.5 w-2.5 rounded-full bg-gold-500 shrink-0 mt-1.5" />}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
