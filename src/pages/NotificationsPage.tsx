import { useState } from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { WorkspaceLayout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { formatDateTime, useRouter } from '../lib/router';

export function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAuth();
  const { navigate } = useRouter();
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');

  const filtered = notifications.filter((n) => {
    if (filter === 'unread') return !n.isRead;
    if (filter === 'read') return n.isRead;
    return true;
  });

  return (
    <WorkspaceLayout
      title="Notifications"
      breadcrumb="Workspace / Notifications"
      actions={
        unreadCount > 0 ? (
          <button
            type="button"
            onClick={() => void markAllNotificationsRead()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark All Read</span>
          </button>
        ) : undefined
      }
    >
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['all', 'unread', 'read'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                filter === tab
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500 font-mono tabular-nums">
          {unreadCount} unread · {notifications.length} total
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-900">No notifications here</p>
            <p className="text-xs text-slate-500 mt-1">
              Real-time alerts appear immediately whenever complaint activity occurs.
            </p>
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n._id}
              className={`px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                n.isRead ? 'bg-white' : 'bg-blue-50/40'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">{n.title}</span>
                  {!n.isRead && (
                    <span className="text-[11px] font-semibold text-blue-700">Unread</span>
                  )}
                  <span className="text-xs font-mono text-slate-400">
                    {formatDateTime(n.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{n.message}</p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => void markNotificationRead(n._id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Mark read</span>
                  </button>
                )}
                {n.complaintId && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!n.isRead) await markNotificationRead(n._id);
                      navigate(`/complaints/${n.complaintId}`);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                  >
                    View Complaint
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </WorkspaceLayout>
  );
}
