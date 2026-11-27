import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CampusHeatmap } from '../components/CampusHeatmap';
import { WorkspaceLayout } from '../components/Layout';
import { apiRequest } from '../lib/api';
import { AnalyticsData } from '../types';

const STATUS_COLORS = ['#16A34A', '#1D4ED8', '#D97706'];
const PRIORITY_COLORS = ['#64748B', '#D97706', '#DC2626'];

export function AdminAnalyticsPage() {
  const [dataScope, setDataScope] = useState<'all' | 'live' | 'demo'>('all');
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    try {
      setError('');
      const res = await apiRequest<{ analytics: AnalyticsData }>(
        `/api/admin/analytics?dataScope=${dataScope}`
      );
      setAnalytics(res.analytics);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [dataScope]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  return (
    <WorkspaceLayout
      title="Campus Issue Analytics & Heatmap"
      breadcrumb="Admin Portal / Analytics"
      actions={
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['all', 'live', 'demo'] as const).map((scope) => (
            <button
              key={scope}
              type="button"
              onClick={() => setDataScope(scope)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                dataScope === scope
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              {scope === 'all' ? 'All Data' : scope === 'live' ? 'Live Only' : 'Sample'}
            </button>
          ))}
        </div>
      }
    >
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading || !analytics ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-72 rounded-xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Total Reports Analyzed</p>
              <p className="text-2xl font-display font-bold text-slate-950 font-mono tabular-nums mt-1.5">
                {analytics.totalComplaints}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Resolution Rate</p>
              <p className="text-2xl font-display font-bold text-emerald-700 font-mono tabular-nums mt-1.5">
                {analytics.totalComplaints > 0
                  ? Math.round((analytics.resolvedCount / analytics.totalComplaints) * 100)
                  : 0}
                %
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Average Resolution Time</p>
              <p className="text-2xl font-display font-bold text-blue-700 font-mono tabular-nums mt-1.5">
                {analytics.avgResolutionHours} hrs
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Top Hotspot Building</p>
              <p className="text-base font-display font-bold text-slate-950 mt-2 truncate">
                {analytics.locations[0]?.location || '—'}
              </p>
            </div>
          </div>

          {/* Interactive Campus Issue Heatmap */}
          <CampusHeatmap locations={analytics.locations} />

          {/* Complaint Trends Over Time & Resolution vs Pending */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-1">
                14-Day Complaint Volume & Resolution Trend
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Daily complaints submitted compared against resolved tickets
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.trends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area
                      type="monotone"
                      dataKey="submitted"
                      name="Submitted"
                      stroke="#1D4ED8"
                      fill="#DBEAFE"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="resolved"
                      name="Resolved"
                      stroke="#16A34A"
                      fill="#DCFCE7"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-1">
                Resolved vs Active & Pending
              </h2>
              <p className="text-xs text-slate-500 mb-4">Current lifecycle distribution</p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.resolutionBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={55}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {analytics.resolutionBreakdown.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={STATUS_COLORS[idx % STATUS_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Category Counts & Department Workload */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-1">
                Category-Wise Complaint Counts
              </h2>
              <p className="text-xs text-slate-500 mb-4">Volume by campus issue type</p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.categoryCounts}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="category"
                      tick={{ fontSize: 10.5, fill: '#475569' }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                      height={54}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Complaints" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-1">
                Department-Wise Workload
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Resolved vs open tickets across all 7 campus departments
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.departmentCounts}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="department"
                      tick={{ fontSize: 10, fill: '#475569' }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                      height={54}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#16A34A" />
                    <Bar
                      dataKey="open"
                      name="Open"
                      stackId="a"
                      fill="#1E3A8A"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Priority Distribution & Frequently Reported Campus Locations */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-1">
                Priority Distribution
              </h2>
              <p className="text-xs text-slate-500 mb-4">Low, Medium, and High urgency share</p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.priorityCounts}
                      dataKey="count"
                      nameKey="priority"
                      cx="50%"
                      cy="45%"
                      outerRadius={80}
                    >
                      {analytics.priorityCounts.map((entry, idx) => (
                        <Cell
                          key={entry.priority}
                          fill={PRIORITY_COLORS[idx % PRIORITY_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-1">
                Frequently Reported Campus Locations
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Ranked by total reported complaints and active high-priority tickets
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 pr-4">Location</th>
                      <th className="py-2.5 px-3 text-right">Total</th>
                      <th className="py-2.5 px-3 text-right">Open</th>
                      <th className="py-2.5 pl-3 text-right">High Priority</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {analytics.locations.map((loc) => (
                      <tr key={loc.location}>
                        <td className="py-2.5 pr-4 font-semibold text-slate-900">
                          {loc.location}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                          {loc.count}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-blue-700">
                          {loc.openCount}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-red-700">
                          {loc.highPriority}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </WorkspaceLayout>
  );
}
