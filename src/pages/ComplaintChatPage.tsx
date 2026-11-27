import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Send, ShieldCheck } from 'lucide-react';
import { WorkspaceLayout } from '../components/Layout';
import { StatusIndicator } from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatDateTime, Link } from '../lib/router';
import { ChatMessage, ComplaintItem } from '../types';

export function ComplaintChatPage({ complaintId }: { complaintId: string }) {
  const { user, socket, isSocketConnected } = useAuth();
  const [complaint, setComplaint] = useState<ComplaintItem | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadChat = useCallback(async () => {
    try {
      setError('');
      const [detailRes, msgRes] = await Promise.all([
        apiRequest<{ complaint: ComplaintItem }>(`/api/complaints/${complaintId}`),
        apiRequest<{ messages: ChatMessage[] }>(`/api/complaints/${complaintId}/messages`),
      ]);
      setComplaint(detailRes.complaint);
      setMessages(msgRes.messages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to access complaint chat.');
    } finally {
      setLoading(false);
    }
  }, [complaintId]);

  useEffect(() => {
    void loadChat();
  }, [loadChat]);

  useEffect(() => {
    if (!socket) return;
    socket.emit('join:complaint', complaintId);

    const onMessage = (incoming: ChatMessage) => {
      if (incoming.complaint !== complaintId) return;
      setMessages((prev) => {
        if (prev.some((m) => m._id === incoming._id)) return prev;
        return [...prev, incoming];
      });
    };

    const onUpdated = (updated: ComplaintItem) => {
      if (updated._id === complaintId) {
        setComplaint(updated);
      }
    };

    socket.on('chat:message', onMessage);
    socket.on('complaint:updated', onUpdated);

    return () => {
      socket.emit('leave:complaint', complaintId);
      socket.off('chat:message', onMessage);
      socket.off('complaint:updated', onUpdated);
    };
  }, [socket, complaintId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;

    setSending(true);
    setError('');
    try {
      const res = await apiRequest<{ message: ChatMessage }>(
        `/api/complaints/${complaintId}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({ content }),
        }
      );
      setMessages((prev) => {
        if (prev.some((m) => m._id === res.message._id)) return prev;
        return [...prev, res.message];
      });
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <WorkspaceLayout
      title={complaint ? `${complaint.complaintCode} · Complaint Chat` : 'Complaint Chat'}
      breadcrumb={`Complaints / ${complaint?.complaintCode || 'Chat'} / Real-Time Discussion`}
      actions={
        <Link
          to={`/complaints/${complaintId}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Tracking</span>
        </Link>
      }
    >
      {error && (
        <div className="mb-4 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-[calc(100vh-200px)] min-h-[500px]">
        {/* Thread Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 truncate">
              {complaint?.title || 'Loading complaint thread...'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-700" />
                <span>Restricted to authorized complaint participants</span>
              </span>
              {complaint?.assignedStaff && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Staff: {complaint.assignedStaff.name} ({complaint.assignedDepartment})
                  </span>
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <span className="text-xs text-slate-500">
              {isSocketConnected ? 'Socket.IO Live' : 'Reconnecting'}
            </span>
            {complaint && <StatusIndicator status={complaint.status} />}
          </div>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-white">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 w-2/3 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6">
              <p className="text-sm font-semibold text-slate-900">
                No messages in this thread yet
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-md">
                Start a conversation regarding updates, access times, or diagnostic questions. Messages are stored securely and delivered in real time.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = user && msg.sender === user.id;
              return (
                <div
                  key={msg._id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-1 px-1">
                    <span className="font-semibold text-slate-700">{msg.senderName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{msg.senderRole}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{formatDateTime(msg.createdAt)}</span>
                  </div>
                  <div
                    className={`max-w-xl px-4 py-3 rounded-xl text-sm leading-relaxed ${
                      isMine
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-100 text-slate-900 border border-slate-200'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Message Composer */}
        <form
          onSubmit={handleSend}
          className="p-4 border-t border-slate-200 bg-slate-50 flex items-center gap-3"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write a real-time message to update the thread..."
            className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{sending ? 'Sending...' : 'Send'}</span>
          </button>
        </form>
      </div>
    </WorkspaceLayout>
  );
}
