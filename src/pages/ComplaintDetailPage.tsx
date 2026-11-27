import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  MessageSquare,
  Star,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { WorkspaceLayout } from '../components/Layout';
import { SecureAttachmentImage } from '../components/SecureAttachmentImage';
import { PriorityIndicator, StatusIndicator } from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatDateTime, Link, useRouter } from '../lib/router';
import {
  COMPLAINT_STATUSES,
  ComplaintStatus,
  DEPARTMENTS,
  Department,
} from '../shared/constants';
import { ComplaintItem } from '../types';

interface FeedbackRecord {
  _id: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface StaffSummary {
  id: string;
  name: string;
  email: string;
  department: string;
  isActive: boolean;
}

const TIMELINE_STEPS: Array<{
  status: ComplaintStatus;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { status: 'Pending', label: 'Pending', icon: Clock },
  { status: 'Assigned', label: 'Assigned', icon: UserCheck },
  { status: 'In Progress', label: 'In Progress', icon: Wrench },
  { status: 'Resolved', label: 'Resolved', icon: CheckCircle2 },
  { status: 'Closed', label: 'Closed', icon: Lock },
];

export function ComplaintDetailPage({ complaintId }: { complaintId: string }) {
  const { user, socket } = useAuth();
  const { navigate } = useRouter();
  const [complaint, setComplaint] = useState<ComplaintItem | null>(null);
  const [feedback, setFeedback] = useState<FeedbackRecord | null>(null);
  const [staffList, setStaffList] = useState<StaffSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Status update form (Staff/Admin)
  const [nextStatus, setNextStatus] = useState<ComplaintStatus>('In Progress');
  const [workNote, setWorkNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Admin assignment form
  const [assignDept, setAssignDept] = useState<Department>('IT Support');
  const [assignStaffId, setAssignStaffId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [assigning, setAssigning] = useState(false);

  // Student feedback form
  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const loadDetail = useCallback(async () => {
    try {
      setError('');
      const res = await apiRequest<{
        complaint: ComplaintItem;
        feedback: FeedbackRecord | null;
      }>(`/api/complaints/${complaintId}`);
      setComplaint(res.complaint);
      setFeedback(res.feedback);
      setNextStatus(res.complaint.status);
      setAssignDept(
        (res.complaint.assignedDepartment ||
          res.complaint.suggestedDepartment ||
          'IT Support') as Department
      );
      setAssignStaffId(res.complaint.assignedStaff?._id || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load complaint details.');
    } finally {
      setLoading(false);
    }
  }, [complaintId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    if (user?.role === 'admin') {
      apiRequest<{ staff: StaffSummary[] }>('/api/admin/staff')
        .then((res) => setStaffList(res.staff.filter((s) => s.isActive)))
        .catch(() => {});
    }
  }, [user?.role]);

  useEffect(() => {
    if (!socket) return;
    socket.emit('join:complaint', complaintId);
    const onUpdated = (updated: ComplaintItem) => {
      if (updated._id === complaintId) {
        setComplaint(updated);
        setNextStatus(updated.status);
      }
    };
    socket.on('complaint:updated', onUpdated);
    return () => {
      socket.emit('leave:complaint', complaintId);
      socket.off('complaint:updated', onUpdated);
    };
  }, [socket, complaintId]);

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdatingStatus(true);
    setError('');
    try {
      const res = await apiRequest<{ complaint: ComplaintItem }>(
        `/api/complaints/${complaintId}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: nextStatus, workNote: workNote.trim() }),
        }
      );
      setComplaint(res.complaint);
      setWorkNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignStaffId) {
      setError('Please select a staff specialist to assign.');
      return;
    }
    setAssigning(true);
    setError('');
    try {
      const res = await apiRequest<{ complaint: ComplaintItem }>(
        `/api/complaints/${complaintId}/assign`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            department: assignDept,
            staffId: assignStaffId,
            note: assignNote.trim(),
          }),
        }
      );
      setComplaint(res.complaint);
      setAssignNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign complaint.');
    } finally {
      setAssigning(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingFeedback(true);
    setFeedbackMsg('');
    setError('');
    try {
      const res = await apiRequest<{ feedback: FeedbackRecord }>('/api/feedback', {
        method: 'POST',
        body: JSON.stringify({
          complaintId,
          rating,
          comment: feedbackComment.trim(),
        }),
      });
      setFeedback(res.feedback);
      setFeedbackMsg('Thank you! Your feedback has been recorded.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit feedback.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const backRoute =
    user?.role === 'admin'
      ? '/admin/complaints'
      : user?.role === 'staff'
      ? '/staff/complaints'
      : '/student/complaints';

  const currentStepIdx = complaint
    ? TIMELINE_STEPS.findIndex((s) => s.status === complaint.status)
    : 0;

  const filteredStaffForDept = staffList.filter((s) => s.department === assignDept);

  return (
    <WorkspaceLayout
      title={complaint ? `${complaint.complaintCode} · Tracking` : 'Complaint Tracking'}
      breadcrumb={`Complaints / ${complaint?.complaintCode || 'Details'}`}
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(backRoute)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          {complaint && (
            <Link
              to={`/complaints/${complaint._id}/chat`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Open Live Chat</span>
            </Link>
          )}
        </div>
      }
    >
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="h-32 rounded-xl bg-white border border-slate-200 animate-pulse" />
          <div className="h-64 rounded-xl bg-white border border-slate-200 animate-pulse" />
        </div>
      ) : !complaint ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-semibold text-slate-900">Complaint unavailable</p>
          <Link to={backRoute} className="text-xs font-semibold text-blue-700 mt-2 inline-block">
            Return to complaints list
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 5-Stage Visual Status Timeline */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <p className="text-xs text-slate-500">
                  <span className="font-mono font-semibold text-blue-700">
                    {complaint.complaintCode}
                  </span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>Submitted {formatDateTime(complaint.createdAt)}</span>
                  {complaint.isDemo && (
                    <>
                      <span className="mx-2" aria-hidden="true">·</span>
                      <span className="text-slate-500">Sample Data</span>
                    </>
                  )}
                </p>
                <h2 className="text-xl font-display font-bold text-slate-950 mt-1">
                  {complaint.title}
                </h2>
              </div>
              <div className="flex items-center gap-4">
                <PriorityIndicator priority={complaint.priority} />
                <StatusIndicator status={complaint.status} />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {TIMELINE_STEPS.map((step, idx) => {
                const Icon = step.icon;
                const completed = idx < currentStepIdx;
                const current = idx === currentStepIdx;
                return (
                  <div
                    key={step.status}
                    className={`p-3.5 rounded-xl border transition-colors ${
                      current
                        ? 'border-blue-700 bg-blue-50/60'
                        : completed
                        ? 'border-emerald-200 bg-emerald-50/40'
                        : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                          current
                            ? 'bg-blue-700 text-white'
                            : completed
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        0{idx + 1}
                      </span>
                    </div>
                    <p
                      className={`text-xs font-semibold mt-2.5 ${
                        current
                          ? 'text-blue-900'
                          : completed
                          ? 'text-emerald-900'
                          : 'text-slate-500'
                      }`}
                    >
                      {step.label}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Description, Attachment, Work Notes & Status History */}
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <h3 className="text-sm font-semibold text-slate-900 mb-3">
                  Complaint Description
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {complaint.description}
                </p>

                {complaint.attachments && complaint.attachments.length > 0 && (
                  <div className="mt-5 pt-5 border-t border-slate-100">
                    <h4 className="text-xs font-semibold text-slate-700 mb-3">
                      Attached Photo Evidence
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {complaint.attachments.map((att) => (
                        <SecureAttachmentImage
                          key={att.url}
                          url={att.url}
                          filename={att.filename}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Status History Log */}
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <h3 className="text-sm font-semibold text-slate-900 mb-4">
                  Progress Timeline & Audit Log
                </h3>
                <div className="space-y-4">
                  {[...complaint.statusHistory].reverse().map((entry, idx) => (
                    <div
                      key={`${entry.timestamp}-${idx}`}
                      className="flex items-start gap-3 pb-4 border-b border-slate-100 last:border-b-0 last:pb-0"
                    >
                      <div className="w-2.5 h-2.5 rounded-full bg-blue-700 mt-1.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900">
                            {entry.status} · {entry.updatedByName} ({entry.updatedByRole})
                          </span>
                          <span className="text-[11px] font-mono text-slate-500">
                            {formatDateTime(entry.timestamp)}
                          </span>
                        </div>
                        {entry.note && (
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                            {entry.note}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Staff Work Progress Notes */}
              {complaint.workNotes && complaint.workNotes.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <h3 className="text-sm font-semibold text-slate-900 mb-4">
                    Technician Work Notes
                  </h3>
                  <div className="space-y-3">
                    {complaint.workNotes.map((wn, idx) => (
                      <div
                        key={wn._id || idx}
                        className="p-3.5 rounded-lg bg-slate-50 border border-slate-200"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-900">
                            {wn.authorName}
                          </span>
                          <span className="font-mono text-slate-500">
                            {formatDateTime(wn.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 mt-1.5">{wn.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Student Feedback Section when Resolved/Closed */}
              {['Resolved', 'Closed'].includes(complaint.status) && (
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Resolution Feedback
                  </h3>
                  {feedback ? (
                    <div className="mt-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-4 h-4 ${
                              star <= feedback.rating
                                ? 'text-amber-500 fill-amber-500'
                                : 'text-slate-300'
                            }`}
                          />
                        ))}
                        <span className="ml-2 text-xs font-mono font-semibold text-slate-900">
                          {feedback.rating}/5
                        </span>
                      </div>
                      {feedback.comment && (
                        <p className="text-sm text-slate-700 mt-2">{feedback.comment}</p>
                      )}
                      {feedbackMsg && (
                        <p className="text-xs font-medium text-emerald-700 mt-2">
                          {feedbackMsg}
                        </p>
                      )}
                    </div>
                  ) : user?.role === 'student' &&
                    String(complaint.student._id) === user.id ? (
                    <form onSubmit={handleSubmitFeedback} className="mt-4 space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-2">
                          Rate resolution quality (1 to 5 stars)
                        </label>
                        <div className="flex items-center gap-2">
                          {[1, 2, 3, 4, 5].map((val) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => setRating(val)}
                              className={`p-2 rounded-lg border transition-colors ${
                                rating >= val
                                  ? 'border-amber-300 bg-amber-50 text-amber-600'
                                  : 'border-slate-200 bg-white text-slate-400'
                              }`}
                              aria-label={`Rate ${val} stars`}
                            >
                              <Star
                                className={`w-4 h-4 ${rating >= val ? 'fill-amber-500' : ''}`}
                              />
                            </button>
                          ))}
                          <span className="ml-2 text-xs font-mono text-slate-700">
                            {rating} / 5
                          </span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Feedback Comment
                        </label>
                        <textarea
                          rows={3}
                          value={feedbackComment}
                          onChange={(e) => setFeedbackComment(e.target.value)}
                          placeholder="Share how quickly and effectively your issue was resolved..."
                          className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={submittingFeedback}
                        className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                      >
                        {submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
                      </button>
                    </form>
                  ) : (
                    <p className="text-xs text-slate-500 mt-2">
                      Awaiting student feedback for this resolved complaint.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Right Column: Metadata + Admin/Staff Controls */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h3 className="text-sm font-semibold text-slate-900 mb-4">
                  Ticket Metadata
                </h3>
                <dl className="space-y-3 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Category</dt>
                    <dd className="font-semibold text-slate-900">{complaint.category}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Campus Building</dt>
                    <dd className="font-semibold text-slate-900 text-right">
                      {complaint.location}
                    </dd>
                  </div>
                  {complaint.locationDetails && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Specific Area</dt>
                      <dd className="font-medium text-slate-900 text-right">
                        {complaint.locationDetails}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Suggested Dept</dt>
                    <dd className="font-medium text-slate-700">
                      {complaint.suggestedDepartment}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Assigned Dept</dt>
                    <dd className="font-semibold text-blue-700">
                      {complaint.assignedDepartment || 'Pending assignment'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Assigned Staff</dt>
                    <dd className="font-semibold text-slate-900">
                      {complaint.assignedStaff ? complaint.assignedStaff.name : 'Unassigned'}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 pt-4 border-t border-slate-100">
                  <p className="text-xs font-semibold text-slate-700 mb-2">
                    Reporting Student
                  </p>
                  <p className="text-xs font-semibold text-slate-900">
                    {complaint.student.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{complaint.student.email}</p>
                  {(complaint.student.studentId || complaint.student.hostelOrBlock) && (
                    <p className="text-xs text-slate-500 mt-0.5">
                      {[complaint.student.studentId, complaint.student.hostelOrBlock]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                </div>
              </div>

              {/* Staff / Admin Status Update Control */}
              {(user?.role === 'staff' || user?.role === 'admin') && (
                <form
                  onSubmit={handleStatusUpdate}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
                >
                  <h3 className="text-sm font-semibold text-slate-900">
                    Update Complaint Status
                  </h3>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Status
                    </label>
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as ComplaintStatus)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {COMPLAINT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Work Progress Note (optional)
                    </label>
                    <textarea
                      rows={3}
                      value={workNote}
                      onChange={(e) => setWorkNote(e.target.value)}
                      placeholder="Describe inspection findings or actions taken..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={updatingStatus}
                    className="w-full py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold"
                  >
                    {updatingStatus ? 'Saving Update...' : 'Save Status & Notify Student'}
                  </button>
                </form>
              )}

              {/* Admin Department & Staff Assignment Control */}
              {user?.role === 'admin' && (
                <form
                  onSubmit={handleAssign}
                  className="bg-slate-950 text-white border border-slate-800 rounded-xl p-5 space-y-4"
                >
                  <div>
                    <h3 className="text-sm font-semibold">Department & Staff Assignment</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Suggested: {complaint.suggestedDepartment}
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Department
                    </label>
                    <select
                      value={assignDept}
                      onChange={(e) => {
                        const dept = e.target.value as Department;
                        setAssignDept(dept);
                        const firstInDept = staffList.find((s) => s.department === dept);
                        setAssignStaffId(firstInDept?.id || '');
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Assigned Specialist
                    </label>
                    <select
                      value={assignStaffId}
                      onChange={(e) => setAssignStaffId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select staff member...</option>
                      {(filteredStaffForDept.length > 0 ? filteredStaffForDept : staffList).map(
                        (s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.department})
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Assignment Note (optional)
                    </label>
                    <input
                      type="text"
                      value={assignNote}
                      onChange={(e) => setAssignNote(e.target.value)}
                      placeholder="Priority dispatch instructions..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={assigning}
                    className="w-full py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-600 disabled:opacity-60 text-white text-xs font-semibold"
                  >
                    {assigning ? 'Assigning...' : 'Assign & Notify'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </WorkspaceLayout>
  );
}
