import { useCallback, useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { WorkspaceLayout } from '../components/Layout';
import { apiRequest } from '../lib/api';
import { formatDateTime, Link } from '../lib/router';
import { FeedbackItem } from '../types';

export function AdminFeedbackPage() {
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [summary, setSummary] = useState({ total: 0, averageRating: 0 });
  const [ratingFilter, setRatingFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadFeedback = useCallback(async () => {
    try {
      setError('');
      const params = ratingFilter ? `?rating=${ratingFilter}` : '';
      const res = await apiRequest<{
        feedback: FeedbackItem[];
        summary: { total: number; averageRating: number };
      }>(`/api/feedback${params}`);
      setFeedback(res.feedback);
      setSummary(res.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load feedback.');
    } finally {
      setLoading(false);
    }
  }, [ratingFilter]);

  useEffect(() => {
    void loadFeedback();
  }, [loadFeedback]);

  return (
    <WorkspaceLayout title="Student Feedback & Ratings" breadcrumb="Admin Portal / Feedback">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Average Satisfaction</p>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-2xl font-display font-bold text-slate-950 font-mono tabular-nums">
              {summary.averageRating}
            </span>
            <span className="text-xs text-slate-500">/ 5.0</span>
            <Star className="w-4 h-4 text-amber-500 fill-amber-500 ml-1" />
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Total Ratings Collected</p>
          <p className="text-2xl font-display font-bold text-slate-950 font-mono tabular-nums mt-1.5">
            {summary.total}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-700 mb-1.5">Filter by Stars</p>
            <select
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="">All Ratings</option>
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>
                  {r} {r === 1 ? 'Star' : 'Stars'}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : feedback.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
            No student feedback records match this filter.
          </div>
        ) : (
          feedback.map((item) => (
            <div
              key={item._id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <Link
                    to={`/complaints/${item.complaint?._id}`}
                    className="font-mono font-semibold text-blue-700 hover:text-blue-800"
                  >
                    {item.complaint?.complaintCode}
                  </Link>
                  <span aria-hidden="true">·</span>
                  <span>{item.complaint?.assignedDepartment || item.complaint?.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDateTime(item.createdAt)}</span>
                  {item.isDemo && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Sample Data</span>
                    </>
                  )}
                </div>

                <h3 className="text-sm font-semibold text-slate-900 mt-1">
                  {item.complaint?.title}
                </h3>

                {item.comment && (
                  <p className="text-sm text-slate-700 mt-1.5">“{item.comment}”</p>
                )}

                <p className="text-xs text-slate-500 mt-2">
                  Submitted by <strong className="text-slate-700">{item.student?.name}</strong>
                  {item.complaint?.assignedStaff
                    ? ` · Resolved by ${item.complaint.assignedStaff.name}`
                    : ''}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      star <= item.rating
                        ? 'text-amber-500 fill-amber-500'
                        : 'text-slate-300'
                    }`}
                  />
                ))}
                <span className="ml-2 text-xs font-mono font-bold text-slate-900">
                  {item.rating}/5
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </WorkspaceLayout>
  );
}
