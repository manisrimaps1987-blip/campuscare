import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  UserCheck,
  Wrench,
  ArrowDown,
  Minus,
  ArrowUp,
} from 'lucide-react';
import { ComplaintPriority, ComplaintStatus } from '../shared/constants';

export function StatusIndicator({ status }: { status: ComplaintStatus }) {
  switch (status) {
    case 'Pending':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>Pending</span>
        </span>
      );
    case 'Assigned':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 whitespace-nowrap">
          <UserCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          <span>Assigned</span>
        </span>
      );
    case 'In Progress':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 whitespace-nowrap">
          <Wrench className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
          <span>In Progress</span>
        </span>
      );
    case 'Resolved':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>Resolved</span>
        </span>
      );
    case 'Closed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 whitespace-nowrap">
          <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>Closed</span>
        </span>
      );
    default:
      return <span className="text-xs font-medium text-slate-600">{status}</span>;
  }
}

export function PriorityIndicator({ priority }: { priority: ComplaintPriority }) {
  if (priority === 'High') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
        <span>High</span>
      </span>
    );
  }
  if (priority === 'Medium') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <ArrowUp className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span>Medium</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 whitespace-nowrap">
      <ArrowDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      <span>Low</span>
    </span>
  );
}

export function RoleLabel({ role }: { role: string }) {
  if (role === 'admin') {
    return <span className="text-xs font-semibold text-slate-900">Administrator</span>;
  }
  if (role === 'staff') {
    return <span className="text-xs font-semibold text-blue-700">Support Staff</span>;
  }
  return <span className="text-xs font-medium text-slate-600">Student</span>;
}

export function MetricTrendDash() {
  return <Minus className="w-3.5 h-3.5 text-slate-400" />;
}
