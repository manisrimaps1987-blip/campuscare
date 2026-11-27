import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, UserPlus, X } from 'lucide-react';
import { WorkspaceLayout } from '../components/Layout';
import { PriorityIndicator, StatusIndicator } from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatDateTime, Link } from '../lib/router';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  DEPARTMENTS,
  Department,
} from '../shared/constants';
import { ComplaintItem } from '../types';

interface StaffOption {
  id: string;
  name: string;
  email: string;
  department: string;
  isActive: boolean;
}

export function AdminComplaintsPage() {
  const { socket } = useAuth();
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [staffList, setStaffList] = useState<StaffOption[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [dataScope, setDataScope] = useState<'all' | 'live' | 'demo'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Assignment modal state
  const [assignModalItem, setAssignModalItem] = useState<ComplaintItem | null>(null);
  const [assignDept, setAssignDept] = useState<Department>('IT Support');
  const [assignStaffId, setAssignStaffId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [assignSaving, setAssignSaving] = useState(false);

  const loadComplaints = useCallback(async () => {
    try {
      setError('');
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        dataScope,
      });
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (categoryFilter) params.set('category', categoryFilter);
      if (priorityFilter) params.set('priority', priorityFilter);

      const res = await apiRequest<{
        complaints: ComplaintItem[];
        pagination: { page: number; totalPages: number; total: number };
      }>(`/api/complaints?${params.toString()}`);

      setComplaints(res.complaints);
      setTotalPages(res.pagination.totalPages);
      setTotalCount(res.pagination.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load complaints.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, categoryFilter, priorityFilter, dataScope]);

  useEffect(() => {
    void loadComplaints();
  }, [loadComplaints]);

  useEffect(() => {
    apiRequest<{ staff: StaffOption[] }>('/api/admin/staff')
      .then((res) => setStaffList(res.staff.filter((s) => s.isActive)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onLiveChange = () => void loadComplaints();
    socket.on('complaint:created', onLiveChange);
    socket.on('complaint:updated', onLiveChange);
    return () => {
      socket.off('complaint:created', onLiveChange);
      socket.off('complaint:updated', onLiveChange);
    };
  }, [socket, loadComplaints]);

  const openAssignModal = (item: ComplaintItem) => {
    const initialDept = (item.assignedDepartment ||
      item.suggestedDepartment ||
      'IT Support') as Department;
    const defaultStaff =
      item.assignedStaff?._id ||
      staffList.find((s) => s.department === initialDept)?.id ||
      '';
    setAssignModalItem(item);
    setAssignDept(initialDept);
    setAssignStaffId(defaultStaff);
    setAssignNote('');
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalItem || !assignStaffId) return;
    setAssignSaving(true);
    setError('');
    try {
      await apiRequest(`/api/complaints/${assignModalItem._id}/assign`, {
        method: 'PATCH',
        body: JSON.stringify({
          department: assignDept,
          staffId: assignStaffId,
          note: assignNote.trim(),
        }),
      });
      setAssignModalItem(null);
      await loadComplaints();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign complaint.');
    } finally {
      setAssignSaving(false);
    }
  };

  const deptStaffOptions = staffList.filter((s) => s.department === assignDept);

  return (
    <WorkspaceLayout
      title="Complaint Management"
      breadcrumb="Admin Portal / Complaints"
    >
      {/* Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, title, or campus building..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="">All Categories</option>
            {COMPLAINT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="">All Priorities</option>
            {COMPLAINT_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={dataScope}
            onChange={(e) => {
              setDataScope(e.target.value as 'all' | 'live' | 'demo');
              setPage(1);
            }}
            className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="all">All Records</option>
            <option value="live">Live Only</option>
            <option value="demo">Sample Data Only</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : complaints.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-900">No complaints match your filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Complaint</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Department & Staff</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {complaints.map((c) => (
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
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-medium text-slate-900">
                        {c.assignedDepartment || `Suggested: ${c.suggestedDepartment}`}
                      </p>
                      <p className="text-slate-500">
                        {c.assignedStaff ? c.assignedStaff.name : 'Unassigned'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <PriorityIndicator priority={c.priority} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusIndicator status={c.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openAssignModal(c)}
                          className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-800"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>{c.assignedStaff ? 'Reassign' : 'Assign'}</span>
                        </button>
                        <Link
                          to={`/complaints/${c._id}`}
                          className="font-medium text-slate-600 hover:text-slate-900"
                        >
                          Details
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
          <span className="font-mono tabular-nums">
            Page {page} of {totalPages} · {totalCount} records
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-50 hover:bg-slate-50 font-medium"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-50 hover:bg-slate-50 font-medium"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Assign Department & Staff Modal */}
      {assignModalItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <p className="text-xs font-mono font-semibold text-blue-700">
                  {assignModalItem.complaintCode}
                </p>
                <h3 className="text-base font-display font-bold text-slate-950 mt-0.5">
                  Assign Department & Staff
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAssignModalItem(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAssignSubmit} className="mt-4 space-y-4">
              <p className="text-xs text-slate-600">
                Auto-suggested department for <strong>{assignModalItem.category}</strong>:{' '}
                <strong className="text-blue-700">
                  {assignModalItem.suggestedDepartment}
                </strong>
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Department
                </label>
                <select
                  value={assignDept}
                  onChange={(e) => {
                    const dept = e.target.value as Department;
                    setAssignDept(dept);
                    const match = staffList.find((s) => s.department === dept);
                    setAssignStaffId(match?.id || '');
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Staff Member
                </label>
                <select
                  required
                  value={assignStaffId}
                  onChange={(e) => setAssignStaffId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="">Select specialist...</option>
                  {(deptStaffOptions.length > 0 ? deptStaffOptions : staffList).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.department})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Assignment Note (optional)
                </label>
                <input
                  type="text"
                  value={assignNote}
                  onChange={(e) => setAssignNote(e.target.value)}
                  placeholder="Instructions for assigned specialist..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAssignModalItem(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assignSaving}
                  className="px-5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                >
                  {assignSaving ? 'Assigning...' : 'Confirm Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </WorkspaceLayout>
  );
}
