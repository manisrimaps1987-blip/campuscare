import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  UserCog,
  Users,
  Wrench,
} from 'lucide-react';
import { WorkspaceLayout } from '../components/Layout';
import { PriorityIndicator, StatusIndicator } from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatDateTime, Link } from '../lib/router';
import { AnalyticsData, ComplaintItem, DashboardStats } from '../types';

export function AdminDashboard() {
  const { socket } = useAuth();
  const [dataScope, setDataScope] = useState<'all' | 'live' | 'demo'>('all');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [recent, setRecent] = useState<ComplaintItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdminOverview = useCallback(async () => {
    try {
      setError('');
      const scopeQuery = `dataScope=${dataScope}`;
      const [statsRes, analyticsRes, listRes] = await Promise.all([
        apiRequest<{ stats: DashboardStats }>(`/api/complaints/stats?${scopeQuery}`),
        apiRequest<{ analytics: AnalyticsData }>(`/api/admin/analytics?${scopeQuery}`),
        apiRequest<{ complaints: ComplaintItem[] }>(`/api/complaints?limit=6&${scopeQuery}`),
      ]);
      setStats(statsRes.stats);
      setAnalytics(analyticsRes.analytics);
      setRecent(listRes.complaints);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin overview.');
    } finally {
      setLoading(false);
    }
  }, [dataScope]);

  useEffect(() => {
    void loadAdminOverview();
  }, [loadAdminOverview]);

  useEffect(() => {
    if (!socket) return;
    const onLiveChange = () => void loadAdminOverview();
    socket.on('complaint:created', onLiveChange);
    socket.on('complaint:updated', onLiveChange);
    return () => {
      socket.off('complaint:created', onLiveChange);
      socket.off('complaint:updated', onLiveChange);
    };
  }, [socket, loadAdminOverview]);

  const maxCategoryCount = Math.max(
    1,
    ...(analytics?.categoryCounts.map((c) => c.count) || [1])
  );

  return (
    <WorkspaceLayout
      title="Administration Command Center"
      breadcrumb="Admin Portal / Overview"
      actions={
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['all', 'live', 'demo'] as const).map((scope) => (
              <button
                key={scope}
                type="button"
                onClick={() => setDataScope(scope)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors ${
                  dataScope === scope
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {scope === 'all' ? 'All Data' : scope === 'live' ? 'Live Only' : 'Sample'}
              </button>
            ))}
          </div>
          <Link
            to="/admin/complaints"
            className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap"
          >
            Manage Complaints
          </Link>
        </div>
      }
    >
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* 6 KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Complaints</span>
            <ClipboardList className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-display font-bold text-slate-950 font-mono tabular-nums mt-2">
            {loading ? '—' : stats?.total ?? 0}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Pending</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-display font-bold text-amber-700 font-mono tabular-nums mt-2">
            {loading ? '—' : stats?.pending ?? 0}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>In Progress</span>
            <Wrench className="w-4 h-4 text-blue-700" />
          </div>
          <p className="text-2xl font-display font-bold text-blue-700 font-mono tabular-nums mt-2">
            {loading ? '—' : (stats?.inProgress ?? 0) + (stats?.assigned ?? 0)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Resolved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-display font-bold text-emerald-700 font-mono tabular-nums mt-2">
            {loading ? '—' : stats?.resolved ?? 0}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Students</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-display font-bold text-slate-950 font-mono tabular-nums mt-2">
            {loading ? '—' : stats?.totalStudents ?? 0}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Support Staff</span>
            <UserCog className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-display font-bold text-slate-950 font-mono tabular-nums mt-2">
            {loading ? '—' : stats?.totalStaff ?? 0}
          </p>
        </div>
      </div>

      {/* Category & Priority Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Category-Wise Complaint Volume
            </h2>
            <Link
              to="/admin/analytics"
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1"
            >
              <span>Full analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {(analytics?.categoryCounts || []).map((cat) => (
              <div key={cat.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{cat.category}</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {cat.count}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-blue-700 rounded-full"
                    style={{ width: `${(cat.count / maxCategoryCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 mb-4">
              Priority-Wise Distribution
            </h2>
            <div className="space-y-4">
              {(analytics?.priorityCounts || []).map((p) => {
                const total = Math.max(1, analytics?.totalComplaints || 1);
                const pct = Math.round((p.count / total) * 100);
                const barColor =
                  p.priority === 'High'
                    ? 'bg-red-600'
                    : p.priority === 'Medium'
                    ? 'bg-amber-500'
                    : 'bg-slate-600';
                return (
                  <div key={p.priority} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-semibold text-slate-900">
                        {p.priority} Priority
                      </span>
                      <span className="font-mono tabular-nums text-slate-700">
                        {p.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Average Resolution Time</span>
            <span className="font-mono tabular-nums font-bold text-slate-950">
              {analytics?.avgResolutionHours ?? 0} hrs
            </span>
          </div>
        </div>
      </div>

      {/* Recent Complaints Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Recent Campus Complaints</h2>
          <Link to="/admin/complaints" className="text-xs font-semibold text-blue-700">
            Manage all
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Complaint & Student</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {recent.map((c) => (
                <tr key={c._id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-mono font-semibold text-blue-700 whitespace-nowrap">
                    {c.complaintCode}
                  </td>
                  <td className="py-3.5 px-4 max-w-xs">
                    <Link
                      to={`/complaints/${c._id}`}
                      className="font-semibold text-slate-900 hover:text-blue-700 block truncate"
                    >
                      {c.title}
                    </Link>
                    <span className="text-slate-500 block truncate mt-0.5">
                      {c.student?.name} · {c.location} · {formatDateTime(c.createdAt)}
                      {c.isDemo ? ' · Sample' : ''}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">{c.category}</td>
                  <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                    {c.assignedDepartment || `Suggested: ${c.suggestedDepartment}`}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <PriorityIndicator priority={c.priority} />
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <StatusIndicator status={c.status} />
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <Link
                      to={`/complaints/${c._id}`}
                      className="font-semibold text-blue-700 hover:text-blue-800"
                    >
                      Inspect
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
