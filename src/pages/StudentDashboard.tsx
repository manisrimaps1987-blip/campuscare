import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  Wrench,
} from 'lucide-react';
import { WorkspaceLayout } from '../components/Layout';
import { PriorityIndicator, StatusIndicator } from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatRelativeTime, Link } from '../lib/router';
import { ComplaintItem, DashboardStats } from '../types';

export function StudentDashboard() {
  const { user, notifications, socket } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentComplaints, setRecentComplaints] = useState<ComplaintItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      setError('');
      const [statsRes, listRes] = await Promise.all([
        apiRequest<{ stats: DashboardStats }>('/api/complaints/stats'),
        apiRequest<{ complaints: ComplaintItem[] }>('/api/complaints?limit=5'),
      ]);
      setStats(statsRes.stats);
      setRecentComplaints(listRes.complaints);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!socket) return;
    const onUpdate = () => {
      void loadDashboard();
    };
    socket.on('complaint:updated', onUpdate);
    return () => {
      socket.off('complaint:updated', onUpdate);
    };
  }, [socket, loadDashboard]);

  if (!user) return null;

  const total = stats?.total || 0;
  const resolvedPct = total > 0 ? Math.round(((stats?.resolved || 0) / total) * 100) : 0;
  const inProgressPct =
    total > 0
      ? Math.round((((stats?.inProgress || 0) + (stats?.assigned || 0)) / total) * 100)
      : 0;
  const pendingPct = total > 0 ? Math.max(0, 100 - resolvedPct - inProgressPct) : 0;

  return (
    <WorkspaceLayout
      title={`Welcome back, ${user.name.split(' ')[0]}`}
      breadcrumb="Student Portal / Overview"
      actions={
        <Link
          to="/student/submit"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="w-3.5 h-3.5" />
          <span>Submit Complaint</span>
        </Link>
      }
    >
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Complaints</span>
            <ClipboardList className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-display font-bold text-slate-950 font-mono tabular-nums mt-2">
            {loading ? '—' : stats?.total ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">All submitted requests</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Pending Triage</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-display font-bold text-slate-950 font-mono tabular-nums mt-2">
            {loading ? '—' : stats?.pending ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">Awaiting department assignment</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Assigned & In Progress</span>
            <Wrench className="w-4 h-4 text-blue-700" />
          </div>
          <p className="text-2xl font-display font-bold text-slate-950 font-mono tabular-nums mt-2">
            {loading ? '—' : (stats?.assigned ?? 0) + (stats?.inProgress ?? 0)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Active with campus staff</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Resolved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-display font-bold text-slate-950 font-mono tabular-nums mt-2">
            {loading ? '—' : stats?.resolved ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">Completed & closed</p>
        </div>
      </div>

      {/* Status Overview Progress Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Complaint Status Overview</h2>
            <p className="text-xs text-slate-500">
              Resolution progress across your submitted campus tickets
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span>Resolved: {resolvedPct}%</span>
            <span aria-hidden="true">·</span>
            <span>Active: {inProgressPct}%</span>
            <span aria-hidden="true">·</span>
            <span>Pending: {pendingPct}%</span>
          </div>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
          <div
            className="bg-emerald-600 transition-all duration-300"
            style={{ width: `${resolvedPct}%` }}
          />
          <div
            className="bg-blue-700 transition-all duration-300"
            style={{ width: `${inProgressPct}%` }}
          />
          <div
            className="bg-amber-500 transition-all duration-300"
            style={{ width: `${pendingPct}%` }}
          />
        </div>
      </div>

      {/* Main Split: Recent Complaints + Notifications + Profile Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Complaints</h2>
            <Link
              to="/student/complaints"
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 rounded-lg bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : recentComplaints.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-900">No complaints submitted yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Report your first campus maintenance, IT, or facility issue to track it here.
              </p>
              <Link
                to="/student/submit"
                className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>Submit First Complaint</span>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentComplaints.map((c) => (
                <Link
                  key={c._id}
                  to={`/complaints/${c._id}`}
                  className="block px-5 py-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{c.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        <span className="font-mono">{c.complaintCode}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{c.category}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{c.location}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <PriorityIndicator priority={c.priority} />
                      <StatusIndicator status={c.status} />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-6">
          {/* Recent Notifications */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Bell className="w-4 h-4 text-blue-700" />
                <span>Recent Notifications</span>
              </span>
              <Link to="/notifications" className="text-xs font-semibold text-blue-700">
                All
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {notifications.slice(0, 4).length === 0 ? (
                <p className="p-5 text-xs text-slate-500">No notifications yet.</p>
              ) : (
                notifications.slice(0, 4).map((n) => (
                  <Link
                    key={n._id}
                    to={n.complaintId ? `/complaints/${n.complaintId}` : '/notifications'}
                    className="block px-5 py-3.5 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900 truncate">{n.title}</p>
                      <span className="text-[11px] font-mono text-slate-400 shrink-0">
                        {formatRelativeTime(n.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{n.message}</p>
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Student Profile Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">Student Profile</h3>
              <Link to="/profile" className="text-xs font-semibold text-blue-700">
                Edit
              </Link>
            </div>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Student ID</dt>
                <dd className="font-mono font-medium text-slate-900">
                  {user.studentId || 'Not set'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Email</dt>
                <dd className="font-medium text-slate-900 truncate">{user.email}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Residence / Block</dt>
                <dd className="font-medium text-slate-900 truncate">
                  {user.hostelOrBlock || 'Not set'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
