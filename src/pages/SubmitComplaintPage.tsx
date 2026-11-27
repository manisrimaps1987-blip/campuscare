import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Paperclip, Send } from 'lucide-react';
import { WorkspaceLayout } from '../components/Layout';
import { apiRequest } from '../lib/api';
import { useRouter } from '../lib/router';
import {
  CAMPUS_LOCATIONS,
  CATEGORY_TO_DEPARTMENT,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  ComplaintCategory,
  ComplaintPriority,
} from '../shared/constants';
import { ComplaintItem } from '../types';

export function SubmitComplaintPage() {
  const { navigate } = useRouter();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>('IT Support');
  const [location, setLocation] = useState<string>(CAMPUS_LOCATIONS[0].name);
  const [locationDetails, setLocationDetails] = useState('');
  const [priority, setPriority] = useState<ComplaintPriority>('Medium');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdComplaint, setCreatedComplaint] = useState<ComplaintItem | null>(null);

  const suggestedDept = CATEGORY_TO_DEPARTMENT[category];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (title.trim().length < 4) {
      setError('Please enter a descriptive complaint title (at least 4 characters).');
      return;
    }
    if (description.trim().length < 10) {
      setError('Please describe the problem in at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('category', category);
      formData.append('location', location);
      formData.append('locationDetails', locationDetails.trim());
      formData.append('priority', priority);
      formData.append('description', description.trim());
      if (file) {
        formData.append('attachment', file);
      }

      const res = await apiRequest<{ complaint: ComplaintItem }>('/api/complaints', {
        method: 'POST',
        body: formData,
      });

      setCreatedComplaint(res.complaint);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdComplaint) {
    return (
      <WorkspaceLayout
        title="Complaint Submitted"
        breadcrumb="Student Portal / Submit Complaint"
      >
        <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-display font-bold text-slate-950 mt-4">
            Complaint Registered Successfully
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Your complaint has been logged with status <strong className="text-slate-900">Pending</strong> and campus administrators have been notified in real time.
          </p>

          <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200 text-left space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Complaint ID</span>
              <span className="font-mono font-bold text-blue-700">
                {createdComplaint.complaintCode}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Suggested Department</span>
              <span className="font-semibold text-slate-900">
                {createdComplaint.suggestedDepartment}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Location</span>
              <span className="font-medium text-slate-900">{createdComplaint.location}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/complaints/${createdComplaint._id}`)}
              className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors"
            >
              Track Complaint Live
            </button>
            <button
              type="button"
              onClick={() => {
                setCreatedComplaint(null);
                setTitle('');
                setDescription('');
                setLocationDetails('');
                setFile(null);
              }}
              className="px-5 py-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              Submit Another
            </button>
          </div>
        </div>
      </WorkspaceLayout>
    );
  }

  return (
    <WorkspaceLayout
      title="Submit a Campus Complaint"
      breadcrumb="Student Portal / Submit Complaint"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="cmp-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Complaint Title
            </label>
            <input
              id="cmp-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Wi-Fi dropouts in Engineering Block Room 304"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cmp-category" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Category
              </label>
              <select
                id="cmp-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {COMPLAINT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cmp-priority" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Priority Level
              </label>
              <div className="grid grid-cols-3 gap-2">
                {COMPLAINT_PRIORITIES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                      priority === p
                        ? p === 'High'
                          ? 'bg-red-700 text-white border-red-700'
                          : p === 'Medium'
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cmp-location" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Campus Building / Zone
              </label>
              <select
                id="cmp-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.name}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cmp-room" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Floor / Room / Wing Details
              </label>
              <input
                id="cmp-room"
                type="text"
                value={locationDetails}
                onChange={(e) => setLocationDetails(e.target.value)}
                placeholder="e.g., 3rd Floor, Lab 304"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cmp-desc" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Detailed Description
            </label>
            <textarea
              id="cmp-desc"
              rows={5}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what happened, when it started, and any relevant equipment or room numbers..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Optional Photo Attachment (JPG, PNG, WebP · max 5MB)
            </label>
            <label className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-dashed border-slate-300 hover:border-blue-500 bg-slate-50 cursor-pointer transition-colors">
              <span className="flex items-center gap-2 text-xs text-slate-600 truncate">
                <Paperclip className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="truncate">
                  {file ? `${file.name} (${Math.round(file.size / 1024)} KB)` : 'Choose an image file to attach'}
                </span>
              </span>
              {file && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setFile(null);
                  }}
                  className="text-xs font-semibold text-red-700 hover:text-red-800 shrink-0"
                >
                  Remove
                </button>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const chosen = e.target.files?.[0] || null;
                  setFile(chosen);
                }}
              />
            </label>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Submitting...' : 'Submit Complaint'}</span>
            </button>
          </div>
        </form>

        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-semibold text-blue-700">Automatic Routing Preview</p>
            <h3 className="text-base font-display font-semibold text-slate-900 mt-1">
              {suggestedDept}
            </h3>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Based on your <strong className="text-slate-800">{category}</strong> category selection, CampusCare will suggest routing this ticket to <strong className="text-slate-800">{suggestedDept}</strong>.
            </p>
          </div>

          <div className="bg-slate-950 text-white rounded-xl p-5">
            <h3 className="text-sm font-semibold">What happens next?</h3>
            <ol className="mt-3 space-y-2.5 text-xs text-slate-300">
              <li>1. A unique complaint ID is issued immediately.</li>
              <li>2. Campus admins receive a live notification.</li>
              <li>3. You receive updates as staff are assigned and resolve the issue.</li>
            </ol>
          </div>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
