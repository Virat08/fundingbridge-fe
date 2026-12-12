import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, BellRing, Clock, ArrowRight } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatISTDate } from '../../utils/formatters';
import Modal from './Modal';

export default function ReminderPopup() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    const sessionKey = `fb_rem_shown_${user._id}`;
    if (sessionStorage.getItem(sessionKey)) return;

    api
      .get('/follow-ups/reminders')
      .then((res) => {
        const d = res.data.data;
        if (d && d.totalAlerts > 0) {
          setData(d);
          setOpen(true);
          sessionStorage.setItem(sessionKey, '1');
        }
      })
      .catch(() => {});
  }, [user]);

  if (!data) return null;

  return (
    <Modal open={open} onClose={() => setOpen(false)} title="Follow-up & Callback Reminders" maxWidth="max-w-xl">
      <div className="space-y-4">
        {data.overdue.length > 0 && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3.5">
            <div className="flex items-center gap-2 text-rose-800 font-semibold text-sm mb-2">
              <AlertTriangle className="h-4 w-4" />
              Overdue Follow-ups ({data.overdue.length})
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {data.overdue.map((f) => (
                <div key={f._id} className="flex items-center justify-between bg-white rounded-md p-2.5 border border-rose-100 text-xs">
                  <div>
                    <div className="font-semibold text-navy-900">{f.title}</div>
                    <div className="text-slate-500">
                      {f.lead?.clientName || f.lead?.businessName || f.client?.clientName || 'General'} · Due:{' '}
                      {formatISTDate(f.scheduledAt)} {f.followUpTime ? `${f.followUpTime} IST` : ''}
                    </div>
                  </div>
                  {f.lead?._id ? (
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        navigate(`/leads/${f.lead._id}`);
                      }}
                      className="text-xs font-semibold text-rose-700 hover:underline shrink-0 ml-2"
                    >
                      Open Lead
                    </button>
                  ) : (
                    <span className="font-semibold text-rose-700 shrink-0 ml-2">{f.type}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {data.upcoming.length > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5">
            <div className="flex items-center gap-2 text-amber-800 font-semibold text-sm mb-2">
              <Clock className="h-4 w-4" />
              Upcoming Callbacks & Meetings ({data.upcoming.length})
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {data.upcoming.map((f) => (
                <div key={f._id} className="flex items-center justify-between bg-white rounded-md p-2.5 border border-amber-100 text-xs">
                  <div>
                    <div className="font-semibold text-navy-900">{f.title}</div>
                    <div className="text-slate-500">
                      {f.lead?.businessName || f.client?.clientName || 'General'} · {formatISTDate(f.scheduledAt, true)}
                    </div>
                  </div>
                  <span className="font-semibold text-amber-700 shrink-0 ml-2">{f.type}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button type="button" onClick={() => setOpen(false)} className="fb-btn-secondary">
            Dismiss
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              navigate('/follow-ups');
            }}
            className="fb-btn-primary"
          >
            <BellRing className="h-4 w-4" /> Go to Follow-ups <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </Modal>
  );
}
