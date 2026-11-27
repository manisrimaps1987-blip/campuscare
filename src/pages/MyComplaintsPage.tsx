import { useCallback, useEffect, useState } from 'react';
import { FilePlus2, MessageSquare, Search } from 'lucide-react';
import { WorkspaceLayout } from '../components/Layout';
import { PriorityIndicator, StatusIndicator } from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatDateTime, Link } from '../lib/router';
import { COMPLAINT_STATUSES } from '../shared/constants';
import { ComplaintItem } from '../types';

export function MyComplaintsPage() {
  const { socket } = useAuth();
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchComplaints = useCallback(async () => {
    try {
      setError('');
      const params = new URLSearchParams({ limit: '40' });
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await apiRequest<{ complaints: ComplaintItem[] }>(
        `/api/complaints?${params.toString()}`
      );
      setComplaints(res.complaints);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load complaints.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    void fetchComplaints();
  }, [fetchComplaints]);

  useEffect(() => {
    if (!socket) return;
    const onUpdated = () => void fetchComplaints();
    socket.on('complaint:updated', onUpdated);
    return () => {
      socket.off('complaint:updated', onUpdated);
    };
  }, [socket, fetchComplaints]);

  return (
    <WorkspaceLayout
      title="My Complaints"
      breadcrumb="Student Portal / My Complaints"
      actions={
        <Link
          to="/student/submit"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="w-3.5 h-3.5" />
          <span>New Complaint</span>
        </Link>
      }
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
            placeholder="Search ID, title, or building..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 rounded-lg bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : complaints.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-900">No matching complaints found</p>
            <p className="text-xs text-slate-500 mt-1">
              Try clearing your filter or submit a new complaint.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Complaint ID</th>
                  <th className="py-3 px-4">Issue & Location</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Assigned Staff</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {complaints.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70 transition-colors">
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
                        {c.location} · {formatDateTime(c.createdAt)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">{c.category}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <PriorityIndicator priority={c.priority} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusIndicator status={c.status} />
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      {c.assignedStaff ? c.assignedStaff.name : 'Awaiting triage'}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <Link
                          to={`/complaints/${c._id}`}
                          className="font-semibold text-blue-700 hover:text-blue-800"
                        >
                          Track
                        </Link>
                        <Link
                          to={`/complaints/${c._id}/chat`}
                          className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Chat</span>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </WorkspaceLayout>
  );
}
