import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  MessageSquare,
  Search,
  Wrench,
} from 'lucide-react';
import { WorkspaceLayout } from '../components/Layout';
import { PriorityIndicator, StatusIndicator } from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatDateTime, Link } from '../lib/router';
import { COMPLAINT_STATUSES, ComplaintStatus } from '../shared/constants';
import { ComplaintItem, DashboardStats } from '../types';

export function StaffDashboard() {
  const { user, socket } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [tasks, setTasks] = useState<ComplaintItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStaffWorkspace = useCallback(async () => {
    try {
      setError('');
      const [statsRes, listRes] = await Promise.all([
        apiRequest<{ stats: DashboardStats }>('/api/complaints/stats'),
        apiRequest<{ complaints: ComplaintItem[] }>('/api/complaints?limit=8'),
      ]);
      setStats(statsRes.stats);
      setTasks(listRes.complaints);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load staff dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStaffWorkspace();
  }, [loadStaffWorkspace]);

  useEffect(() => {
    if (!socket) return;
    const onUpdated = () => void loadStaffWorkspace();
    socket.on('complaint:updated', onUpdated);
    return () => {
      socket.off('complaint:updated', onUpdated);
    };
  }, [socket, loadStaffWorkspace]);

  if (!user) return null;

  return (
    <WorkspaceLayout
      title={`${user.department || 'Support'} Workbench`}
      breadcrumb="Staff Portal / Dashboard"
      actions={
        <Link
          to="/staff/complaints"
          className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap"
        >
          Manage Assigned Tasks
        </Link>
      }
    >
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Assigned Complaints</span>
            <ClipboardList className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-display font-bold text-slate-950 font-mono tabular-nums mt-2">
            {loading ? '—' : stats?.total ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">Total allocated to you</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Pending Assigned Tasks</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-display font-bold text-slate-950 font-mono tabular-nums mt-2">
            {loading ? '—' : stats?.assigned ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">Ready for inspection</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">In Progress</span>
            <Wrench className="w-4 h-4 text-blue-700" />
          </div>
          <p className="text-2xl font-display font-bold text-slate-950 font-mono tabular-nums mt-2">
            {loading ? '—' : stats?.inProgress ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">Active repairs underway</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Resolved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-display font-bold text-slate-950 font-mono tabular-nums mt-2">
            {loading ? '—' : stats?.resolved ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">Completed tickets</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Your Assigned Queue</h2>
          <Link to="/staff/complaints" className="text-xs font-semibold text-blue-700">
            Open full queue
          </Link>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-lg bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No complaints are currently assigned to you.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {tasks.map((c) => (
              <div
                key={c._id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70"
              >
                <div className="min-w-0">
                  <Link
                    to={`/complaints/${c._id}`}
                    className="text-sm font-semibold text-slate-900 hover:text-blue-700 block truncate"
                  >
                    {c.title}
                  </Link>
                  <p className="text-xs text-slate-500 mt-0.5">
                    <span className="font-mono">{c.complaintCode}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{c.location}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>Student: {c.student.name}</span>
                  </p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <PriorityIndicator priority={c.priority} />
                  <StatusIndicator status={c.status} />
                  <Link
                    to={`/complaints/${c._id}`}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                  >
                    Manage
                  </Link>
                  <Link
                    to={`/complaints/${c._id}/chat`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Chat</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </WorkspaceLayout>
  );
}

export function StaffComplaintsPage() {
  const { socket } = useAuth();
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quickUpdatingId, setQuickUpdatingId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const fetchAssigned = useCallback(async () => {
    try {
      setError('');
      const params = new URLSearchParams({ limit: '50' });
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await apiRequest<{ complaints: ComplaintItem[] }>(
        `/api/complaints?${params.toString()}`
      );
      setComplaints(res.complaints);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load assigned complaints.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    void fetchAssigned();
  }, [fetchAssigned]);

  useEffect(() => {
    if (!socket) return;
    const onUpdated = () => void fetchAssigned();
    socket.on('complaint:updated', onUpdated);
    return () => {
      socket.off('complaint:updated', onUpdated);
    };
  }, [socket, fetchAssigned]);

  const handleQuickStatus = async (id: string, status: ComplaintStatus) => {
    setQuickUpdatingId(id);
    setError('');
    try {
      const workNote = (noteDrafts[id] || '').trim();
      await apiRequest(`/api/complaints/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, workNote }),
      });
      setNoteDrafts((prev) => ({ ...prev, [id]: '' }));
      await fetchAssigned();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setQuickUpdatingId(null);
    }
  };

  return (
    <WorkspaceLayout
      title="Assigned Complaints"
      breadcrumb="Staff Portal / Assigned Tasks"
    >
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {['All', ...COMPLAINT_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, title, location..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 rounded-xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : complaints.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-semibold text-slate-900">No assigned complaints found</p>
          <p className="text-xs text-slate-500 mt-1">
            Only complaints assigned to your account appear in this authorized workspace.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {complaints.map((c) => (
            <div
              key={c._id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-blue-700">
                    {c.complaintCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{c.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{c.location}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDateTime(c.createdAt)}</span>
                </div>
                <Link
                  to={`/complaints/${c._id}`}
                  className="text-base font-display font-semibold text-slate-950 hover:text-blue-700 mt-1 block"
                >
                  {c.title}
                </Link>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">{c.description}</p>
                <p className="text-xs text-slate-500 mt-2">
                  Student: <strong className="text-slate-800">{c.student.name}</strong> ({c.student.email})
                  {c.student.hostelOrBlock ? ` · ${c.student.hostelOrBlock}` : ''}
                </p>
              </div>

              <div className="lg:w-80 shrink-0 space-y-2.5 border-t lg:border-t-0 lg:border-l border-slate-100 pt-4 lg:pt-0 lg:pl-5">
                <div className="flex items-center justify-between">
                  <PriorityIndicator priority={c.priority} />
                  <StatusIndicator status={c.status} />
                </div>

                <input
                  type="text"
                  value={noteDrafts[c._id] || ''}
                  onChange={(e) =>
                    setNoteDrafts((prev) => ({ ...prev, [c._id]: e.target.value }))
                  }
                  placeholder="Optional work progress note..."
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
                />

                <div className="flex flex-wrap items-center gap-2">
                  {c.status !== 'In Progress' && c.status !== 'Resolved' && c.status !== 'Closed' && (
                    <button
                      type="button"
                      disabled={quickUpdatingId === c._id}
                      onClick={() => void handleQuickStatus(c._id, 'In Progress')}
                      className="px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold"
                    >
                      Start Work
                    </button>
                  )}
                  {c.status !== 'Resolved' && c.status !== 'Closed' && (
                    <button
                      type="button"
                      disabled={quickUpdatingId === c._id}
                      onClick={() => void handleQuickStatus(c._id, 'Resolved')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                    >
                      Mark Resolved
                    </button>
                  )}
                  <Link
                    to={`/complaints/${c._id}/chat`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Chat</span>
                  </Link>
                  <Link
                    to={`/complaints/${c._id}`}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800 ml-auto"
                  >
                    Details
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </WorkspaceLayout>
  );
}
